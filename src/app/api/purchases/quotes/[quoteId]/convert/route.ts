import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Mapeia destUnit → nome da unidade e tipo
const UNIT_MAP: Record<string, { name: string; type: string; payerEnum: string }> = {
  Escritorio_A: { name: 'Escritório A', type: 'PJ', payerEnum: 'Escritorio_A' },
  Escritorio_B: { name: 'Escritório B', type: 'PJ', payerEnum: 'Escritorio_B' },
  Pessoal:      { name: 'Pessoal do Sócio', type: 'PF', payerEnum: 'Pessoal_Socio' },
  Fazenda:      { name: 'Pessoal do Sócio', type: 'PF', payerEnum: 'Pessoal_Socio' },
};

export async function POST(_req: Request, { params }: { params: Promise<{ quoteId: string }> }) {
  try {
    const { quoteId } = await params;

    // 1. Buscar cotação e item relacionado
    const quote = await prisma.purchaseQuote.findUnique({
      where: { id: quoteId },
      include: { item: true },
    });
    if (!quote) return NextResponse.json({ error: 'Cotação não encontrada.' }, { status: 404 });

    const { item } = quote;
    const totalValue = (quote.unitPrice * item.quantity) + quote.shipping;

    // 2. Obter ou criar categoria "Compras"
    let cat = await prisma.category.findFirst({ where: { name: 'Compras / Aquisições' } });
    if (!cat) {
      cat = await prisma.category.create({
        data: { name: 'Compras / Aquisições', group: 'COMPARTILHADO', type: 'Variavel_Fixa', subcategory: 'Compras' },
      });
    }

    // 3. Obter ou criar unidade
    const unitInfo = UNIT_MAP[item.destUnit] ?? UNIT_MAP['Pessoal'];
    let unit = await prisma.unit.findFirst({ where: { name: unitInfo.name } });
    if (!unit) {
      unit = await prisma.unit.create({ data: { name: unitInfo.name, type: unitInfo.type } });
    }

    // 4. Data de vencimento: hoje + 7 dias
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    // 5. Criar Passivo
    const liability = await prisma.liability.create({
      data: {
        description: `Compra: ${item.name} (${item.quantity}x) — ${quote.supplier}`,
        originalValue: totalValue,
        updatedValue: totalValue,
        dueDate,
        status: 'Aberto',
        payerUnit: unitInfo.payerEnum,
        legalType: 'Operacional',
        impactRisk: 1,
        unitId: unit.id,
        categoryId: cat.id,
        isShared: false,
        contactHistory: `Gerado da Central de Compras. Fornecedor: ${quote.supplier}. ${quote.url ? `URL: ${quote.url}` : ''} [QUOTE_IDS:${quote.id}]`,
      },
    });

    // 6. Marcar cotação e item como Comprados
    await prisma.purchaseQuote.update({ where: { id: quoteId }, data: { status: 'Comprado' } });
    await prisma.purchaseItem.update({ where: { id: item.id }, data: { status: 'Comprado' } });

    return NextResponse.json({ liability, ok: true }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
