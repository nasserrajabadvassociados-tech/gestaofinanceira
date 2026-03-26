import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function getCriticality(legalType: string | null, daysOverdue: number, impactRisk: number, hasProtest: boolean) {
  if (hasProtest || legalType === 'Protestos_Cartorio' || impactRisk === 5) return { level: 'CRÍTICO', color: '#ef4444', order: 1 };
  if ((legalType === 'Operacional_Escritorio' && daysOverdue > 5) || legalType === 'OAB' || impactRisk === 4) return { level: 'ALTO', color: '#f97316', order: 2 };
  if (legalType === 'Assinaturas_Tokens' || impactRisk === 3) return { level: 'MÉDIO', color: '#eab308', order: 3 };
  return { level: 'BAIXO', color: '#3b82f6', order: 4 };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const payerUnitFilter = searchParams.get('payerUnit');

    const where: Record<string, unknown> = { status: { not: 'Pago' } };
    if (payerUnitFilter) where.payerUnit = payerUnitFilter;

    const units = await prisma.unit.findMany();

    const allActive = await prisma.liability.findMany({
      where,
      include: { category: true, unit: true, protest: true, trafficTicket: { include: { vehicle: true } } }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const in7Days = new Date(today);
    in7Days.setDate(in7Days.getDate() + 7);

    const toDays = (date: Date) => {
      const d = new Date(date); d.setHours(0, 0, 0, 0);
      return Math.ceil((today.getTime() - d.getTime()) / 86400000);
    };

    // === CARDS DE ALERTA ===
    const protests = allActive.filter(l => l.protest);
    const totalProtests = protests.reduce((s, l) => s + l.updatedValue, 0);
    const protestRisk = protests.length >= 1; // Any protesto = red alert

    const overdueToday = allActive.filter(l => toDays(l.dueDate) > 0);
    const totalOverdueToday = overdueToday.reduce((s, l) => s + l.updatedValue, 0);

    const dueIn7 = allActive.filter(l => {
      const d = new Date(l.dueDate); d.setHours(0,0,0,0);
      return d >= today && d <= in7Days;
    });
    const totalDueIn7 = dueIn7.reduce((s, l) => s + l.updatedValue, 0);

    // === CONFUSÃO PATRIMONIAL ===
    // Pagamentos Pessoais com payerUnit = Pessoal_Socio, mas vinculados a unidade de Escritório
    const patrimonialConfusion = allActive.filter(l => 
      l.payerUnit !== 'Pessoal_Socio' && 
      (l.category?.group === 'PESSOAL' || l.category?.subcategory === 'Lazer' || l.category?.subcategory === 'Fazendas' || l.category?.subcategory === 'Viagens')
    );
    const totalPatrimonialConfusion = patrimonialConfusion.reduce((s, l) => s + l.updatedValue, 0);

    // === TOP 5 CREDORES ===
    const creditorMap: Record<string, number> = {};
    allActive.forEach(l => {
      const creditor = l.protest?.registry || l.category?.name || 'Outros';
      creditorMap[creditor] = (creditorMap[creditor] || 0) + l.updatedValue;
    });
    const top5Creditors = Object.entries(creditorMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));

    // === INDICADOR DE FROTA ===
    const finesByPlate: Record<string, { plate: string; count: number; total: number }> = {};
    allActive.filter(l => (l as any).trafficTicket).forEach(l => {
      const plate = (l as any).trafficTicket.vehicle?.plate || 'Desconhecida';
      if (!finesByPlate[plate]) finesByPlate[plate] = { plate, count: 0, total: 0 };
      finesByPlate[plate].count++;
      finesByPlate[plate].total += l.updatedValue;
    });
    const topOffender = Object.values(finesByPlate).sort((a, b) => b.count - a.count)[0] || null;

    // === UNIDADES (Para toggle) ===
    const unitBalances = units.map(unit => {
      const unitLiabilities = allActive.filter(l => l.unitId === unit.id);
      return {
        unitId: unit.id,
        unitName: unit.name,
        unitType: unit.type,
        balance: unitLiabilities.reduce((s, l) => s + l.updatedValue, 0),
        overdueCount: unitLiabilities.filter(l => toDays(l.dueDate) > 0).length,
        protestCount: unitLiabilities.filter(l => l.protest).length,
      };
    });

    // === PAYLOAD PARA CENÁRIO DE PAGAMENTO (ordem de criticidade) ===
    const paymentOrder = allActive
      .map(l => {
        const daysOverdue = toDays(l.dueDate);
        const crit = getCriticality(l.legalType, daysOverdue, l.impactRisk, !!l.protest);
        return {
          id: l.id,
          description: l.description,
          updatedValue: l.updatedValue,
          dueDate: l.dueDate,
          daysOverdue,
          criticality: crit,
          impactRisk: l.impactRisk,
          isProtest: !!l.protest,
          categoryName: l.category?.name || '',
          unitName: l.unit?.name || '',
          payerUnit: l.payerUnit,
          isFine: !!(l as any).trafficTicket,
        };
      })
      .sort((a, b) => a.criticality.order - b.criticality.order || b.impactRisk - a.impactRisk || b.daysOverdue - a.daysOverdue);

    // === CONTAS FIXAS MENSAIS ===
    const recurringMonthly = allActive.filter(l => l.isRecurring && l.recurrenceType === 'Mensal');
    const totalRecurringMonthly = recurringMonthly.reduce((s, l) => s + l.updatedValue, 0);

    // === CONTAS FIXAS ANUAIS (convertidas para valor mensal) ===
    const recurringAnnual = allActive.filter(l => l.isRecurring && l.recurrenceType === 'Anual');
    const totalRecurringAnnual = recurringAnnual.reduce((s, l) => s + l.updatedValue, 0) / 12;

    const totalFixedMonthly = totalRecurringMonthly + totalRecurringAnnual;

    // Totais por Categoria (gráfico)
    const categoryTotals: Record<string, number> = {};
    allActive.forEach(l => {
      const catName = l.category?.name || 'Sem Categoria';
      categoryTotals[catName] = (categoryTotals[catName] || 0) + l.updatedValue;
    });

    return NextResponse.json({
      totalConsolidated: allActive.reduce((s, l) => s + l.updatedValue, 0),
      // Alert Cards
      totalProtests,
      protestCount: protests.length,
      protestRisk,
      totalOverdueToday,
      overdueCount: overdueToday.length,
      totalDueIn7,
      dueIn7Count: dueIn7.length,
      // Confusão Patrimonial
      totalPatrimonialConfusion,
      patrimonialConfusionCount: patrimonialConfusion.length,
      // Frota
      topOffender,
      fleetFineCount: Object.values(finesByPlate).reduce((s, v) => s + v.count, 0),
      // Top credores
      top5Creditors,
      // Unidades
      units: unitBalances,
      // Pagamentos (para cenário)
      paymentOrder,
      // Gráfico
      categoryBreakdown: Object.entries(categoryTotals).map(([name, value]) => ({ name, value })),
      // Contas Fixas Recorrentes
      totalFixedMonthly,
      totalRecurringMonthly,
      recurringMonthlyCount: recurringMonthly.length,
    });
  } catch (error) {
    console.error('Dashboard Error:', error);
    return NextResponse.json({ error: 'Erro no dashboard' }, { status: 500 });
  }
}
