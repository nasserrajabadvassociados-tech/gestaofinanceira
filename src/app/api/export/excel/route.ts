import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

function getCriticalityLevel(legalType: string | null, daysOverdue: number, impactRisk: number, hasProtest: boolean): string {
  if (hasProtest || legalType === 'Protestos_Cartorio' || impactRisk === 5) return 'CRÍTICO';
  if ((legalType === 'Operacional_Escritorio' && daysOverdue > 5) || legalType === 'OAB' || impactRisk === 4) return 'ALTO';
  if (legalType === 'Assinaturas_Tokens' || impactRisk === 3) return 'MÉDIO';
  return 'BAIXO';
}

export async function GET() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const toDays = (d: Date) => { const dd = new Date(d); dd.setHours(0,0,0,0); return Math.max(0, Math.ceil((today.getTime() - dd.getTime()) / 86400000)); };

  const all = await prisma.liability.findMany({
    include: { unit: true, category: true, trafficTicket: { include: { vehicle: true } }, protest: true },
    orderBy: { dueDate: 'asc' }
  });


  const enrich = (l: typeof all[0]) => {
    const daysOverdue = l.status !== 'Pago' ? toDays(l.dueDate) : 0;
    const criticality = getCriticalityLevel(l.legalType, daysOverdue, l.impactRisk, !!l.protest);
    return {
      'Descrição': l.description,
      'Unidade': l.unit?.name ?? '',
      'Unid. Pagadora': l.payerUnit,
      'Categoria': l.category?.name ?? '',
      'Subcategoria': l.category?.subcategory ?? '',
      'Valor Original': l.originalValue,
      'Valor Atualizado': l.updatedValue,
      'Vencimento': new Date(l.dueDate).toLocaleDateString('pt-BR'),
      'Dias Atraso': daysOverdue,
      'Status': l.status,
      'Criticidade': criticality,
      'Risco (1-5)': l.impactRisk,
      'Tipo Jurídico': l.legalType ?? '',
      'Origem Recurso': l.fundSource ?? '',
      'Compartilhado': l.isShared ? `Sim (${l.sharePercent}%)` : 'Não',
      'Placa (Multa)': l.trafficTicket?.vehicle?.plate ?? '',
      'Cartório (Protesto)': l.protest?.registry ?? '',

      'Nº Título': l.protest?.titleNumber ?? '',
      'Histórico Negociação': l.contactHistory ?? '',
    };
  };

  const allRows = all.map(enrich);
  const protesters = all.filter(l => l.protest && l.status !== 'Pago').map(enrich);
  const unitA = all.filter(l => l.payerUnit === 'Escritorio_A').map(enrich);
  const unitB = all.filter(l => l.payerUnit === 'Escritorio_B').map(enrich);
  const pessoal = all.filter(l => l.payerUnit === 'Pessoal_Socio').map(enrich);

  // Resumo geral
  const activeAll = all.filter(l => l.status !== 'Pago');
  const resumo = [
    { 'Indicador': 'Total Passivos Ativos', 'Valor': activeAll.reduce((s, l) => s + l.updatedValue, 0) },
    { 'Indicador': 'Qtd Passivos Ativos', 'Valor': activeAll.length },
    { 'Indicador': 'Total Protestos', 'Valor': all.filter(l => l.protest && l.status !== 'Pago').reduce((s, l) => s + l.updatedValue, 0) },
    { 'Indicador': 'Qtd Protestos Ativos', 'Valor': all.filter(l => l.protest && l.status !== 'Pago').length },
    { 'Indicador': 'Total Escritório A', 'Valor': activeAll.filter(l => l.payerUnit === 'Escritorio_A').reduce((s, l) => s + l.updatedValue, 0) },
    { 'Indicador': 'Total Escritório B', 'Valor': activeAll.filter(l => l.payerUnit === 'Escritorio_B').reduce((s, l) => s + l.updatedValue, 0) },
    { 'Indicador': 'Total Pessoal Sócio', 'Valor': activeAll.filter(l => l.payerUnit === 'Pessoal_Socio').reduce((s, l) => s + l.updatedValue, 0) },
    { 'Indicador': 'Passivos Críticos', 'Valor': activeAll.filter(l => getCriticalityLevel(l.legalType, toDays(l.dueDate), l.impactRisk, !!l.protest) === 'CRÍTICO').length },
    { 'Indicador': 'Gerado em', 'Valor': new Date().toLocaleString('pt-BR') },
  ];

  const wb = XLSX.utils.book_new();

  const addSheet = (data: Record<string, unknown>[], name: string) => {
    const ws = XLSX.utils.json_to_sheet(data.length > 0 ? data : [{ '(sem dados)': '' }]);
    // Column widths
    ws['!cols'] = Object.keys(data[0] ?? {}).map(() => ({ wch: 22 }));
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  addSheet(resumo, 'Resumo_Geral');
  addSheet(protesters, 'Protestos_Ativos');
  addSheet(unitA, 'Contas_Escritório_A');
  addSheet(unitB, 'Contas_Escritório_B');
  addSheet(pessoal, 'Pessoal_Sócio');
  addSheet(allRows, 'Todos_Passivos');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  return new Response(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="levantamento-financeiro-${new Date().toISOString().slice(0,10)}.xlsx"`,
    }
  });
}
