import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const UNIT_MAP: Record<string, { name: string; type: string; payerEnum: string }> = {
  Escritorio_A: { name: 'Escritório A', type: 'PJ', payerEnum: 'Escritorio_A' },
  Escritorio_B: { name: 'Escritório B', type: 'PJ', payerEnum: 'Escritorio_B' },
  Pessoal:      { name: 'Pessoal do Sócio', type: 'PF', payerEnum: 'Pessoal_Socio' },
  Fazenda:      { name: 'Pessoal do Sócio', type: 'PF', payerEnum: 'Pessoal_Socio' },
};

export async function POST(req: Request) {
  try {
    const { itemIds, totalValue, unitKey } = await req.json();

    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
      return NextResponse.json({ error: 'Nenhum item selecionado.' }, { status: 400 });
    }

    const items = await prisma.purchaseItem.findMany({
      where: { id: { in: itemIds } }
    });

    if (items.length === 0) {
      return NextResponse.json({ error: 'Itens não encontrados.' }, { status: 404 });
    }

    // Unidade e Categoria
    const unitInfo = UNIT_MAP[unitKey] ?? UNIT_MAP['Escritorio_A'];
    let unit = await prisma.unit.findFirst({ where: { name: unitInfo.name } });
    if (!unit) {
      unit = await prisma.unit.create({ data: { name: unitInfo.name, type: unitInfo.type } });
    }

    let cat = await prisma.category.findFirst({ where: { name: 'Compras / Aquisições' } });
    if (!cat) {
      cat = await prisma.category.create({
        data: { name: 'Compras / Aquisições', group: 'COMPARTILHADO', type: 'Variavel_Fixa', subcategory: 'Compras' },
      });
    }

    const description = `Compra de Suprimentos - ${unitInfo.name}`;
    const itemsList = items.map(i => `${i.name} (${i.quantity}x)`).join(', ');

    // Criar um único passivo
    const liability = await prisma.liability.create({
      data: {
        description: description,
        originalValue: parseFloat(totalValue),
        updatedValue: parseFloat(totalValue),
        dueDate: new Date(),
        status: 'Aberto',
        payerUnit: unitInfo.payerEnum,
        legalType: 'Operacional',
        impactRisk: 1,
        unitId: unit.id,
        categoryId: cat.id,
        isShared: false,
        contactHistory: `[COMPRA DE ROTINA EM LOTE] Itens: ${itemsList}`,
      },
    });

    // Marcar itens como comprados
    await prisma.purchaseItem.updateMany({
      where: { id: { in: itemIds } },
      data: { status: 'Comprado' }
    });

    return NextResponse.json({ success: true, liability }, { status: 201 });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
