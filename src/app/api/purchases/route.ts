import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const items = await prisma.purchaseItem.findMany({
    include: {
      quotes: {
        where: { deletedAt: null },
        select: { id: true, itemId: true, supplier: true, unitPrice: true, shipping: true, url: true, status: true },
        orderBy: { unitPrice: 'asc' }
      }
    },
    where: { deletedAt: null },
    orderBy: [{ urgency: 'asc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Suporte a Array de itens (Novo fluxo de Rotina Dinâmica)
    if (Array.isArray(body)) {
      const gId = `BATCH-${Date.now()}`;
      // Tentar pegar o nome do grupo da primeira linha ou um default
      const gName = body[0]?.groupName || null;
      
      const items = await Promise.all(body.map((item: any) => 
        prisma.purchaseItem.create({
          data: { 
            name: item.name, 
            quantity: item.quantity || 1, 
            unit: item.unit || 'un',
            urgency: item.urgency || 'Media', 
            destUnit: item.destUnit || 'Escritorio_A', 
            notes: item.notes || null, 
            type: 'ROTINA',
            groupId: gId,
            groupName: gName
          },
        })
      ));
      return NextResponse.json(items, { status: 201 });
    }

    const { name, quantity, urgency, destUnit, notes, type, unit, groupName } = body;
    if (!name || !destUnit) return NextResponse.json({ error: 'Campos obrigatórios.' }, { status: 400 });

    const itemType = type || 'TECNICA';

    // Se for ROTINA e tiver vírgula (Legado), tratar como lote
    if (itemType === 'ROTINA' && name.includes(',')) {
      const names = name.split(',').map((s: string) => s.trim()).filter(Boolean);
      const gId = `CSV-${Date.now()}`;
      const items = await Promise.all(names.map((n: string) => 
        prisma.purchaseItem.create({
          data: { name: n, quantity: quantity || 1, urgency: urgency || 'Media', destUnit: destUnit || 'Escritorio_A', notes, type: 'ROTINA', groupId: gId, groupName: groupName || null },
        })
      ));
      return NextResponse.json(items, { status: 201 });
    }

    const item = await prisma.purchaseItem.create({
      data: { 
        name, 
        quantity: quantity || 1, 
        unit: unit || 'un',
        urgency: urgency || 'Media', 
        destUnit: destUnit || 'Escritorio_A', 
        notes: notes || null,
        type: itemType,
        groupName: groupName || null
      },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (err: any) {
    console.error('[API Purchases ERROR]:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
