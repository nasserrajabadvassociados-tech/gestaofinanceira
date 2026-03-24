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
    const { quoteIds } = await req.json();

    if (!quoteIds || !Array.isArray(quoteIds) || quoteIds.length === 0) {
      return NextResponse.json({ error: 'Nenhum ID de cotação fornecido.' }, { status: 400 });
    }

    // 1. Fetch all quotes and related items
    const quotes = await prisma.purchaseQuote.findMany({
      where: { id: { in: quoteIds } },
      include: { item: true },
    });

    if (quotes.length === 0) {
      return NextResponse.json({ error: 'Nenhuma cotação encontrada.' }, { status: 404 });
    }

    // 2. Obtain Category "Compras / Aquisições"
    let cat = await prisma.category.findFirst({ where: { name: 'Compras / Aquisições' } });
    if (!cat) {
      cat = await prisma.category.create({
        data: { name: 'Compras / Aquisições', group: 'COMPARTILHADO', type: 'Variavel_Fixa', subcategory: 'Compras' },
      });
    }

    // 3. Group by supplier
    const groupedBySupplier: Record<string, {
      supplier: string;
      totalValue: number;
      destUnit: string;
      itemsDesc: string[];
      urls: string[];
      itemIds: string[];
      quoteIds: string[];
    }> = {};

    for (const q of quotes) {
      const { item, supplier, unitPrice, shipping, url } = q;
      const totalItemValue = (unitPrice * item.quantity) + shipping;
      
      const supplierKey = supplier.trim();

      if (!groupedBySupplier[supplierKey]) {
        groupedBySupplier[supplierKey] = {
          supplier: supplierKey,
          totalValue: 0,
          destUnit: item.destUnit, // uses first item's unit as primary
          itemsDesc: [],
          urls: [],
          itemIds: [],
          quoteIds: [],
        };
      }

      groupedBySupplier[supplierKey].totalValue += totalItemValue;
      groupedBySupplier[supplierKey].itemsDesc.push(`${item.name} (${item.quantity}x)`);
      if (url) groupedBySupplier[supplierKey].urls.push(url);
      groupedBySupplier[supplierKey].itemIds.push(item.id);
      groupedBySupplier[supplierKey].quoteIds.push(q.id);
    }

    const liabilitiesCreated = [];

    // 4. Create one liability per supplier
    for (const group of Object.values(groupedBySupplier)) {
      const unitInfo = UNIT_MAP[group.destUnit] ?? UNIT_MAP['Pessoal'];
      let unit = await prisma.unit.findFirst({ where: { name: unitInfo.name } });
      if (!unit) {
        unit = await prisma.unit.create({ data: { name: unitInfo.name, type: unitInfo.type } });
      }

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);

      const description = `Lote Compras: ${group.supplier} (${group.itemsDesc.join(', ')})`;
      
      const liability = await prisma.liability.create({
        data: {
          description: description.substring(0, 190), // prevent too long descriptions
          originalValue: group.totalValue,
          updatedValue: group.totalValue,
          dueDate,
          status: 'Aberto',
          payerUnit: unitInfo.payerEnum,
          legalType: 'Operacional',
          impactRisk: 1,
          unitId: unit.id,
          categoryId: cat.id,
          isShared: false,
          contactHistory: `[LOTE COMPRAS] Fornecedor: ${group.supplier}. URLs Originais: ${group.urls.join(' | ')} [QUOTE_IDS:${group.quoteIds.join(',')}]`,
        },
      });

      liabilitiesCreated.push(liability);

      // 5. Update quotes and items
      await prisma.purchaseQuote.updateMany({
        where: { id: { in: group.quoteIds } },
        data: { status: 'Comprado' }
      });

      await prisma.purchaseItem.updateMany({
        where: { id: { in: group.itemIds } },
        data: { status: 'Comprado' }
      });
    }

    return NextResponse.json({ 
      success: true, 
      created: liabilitiesCreated.length, 
      liabilities: liabilitiesCreated 
    }, { status: 201 });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
