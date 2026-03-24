import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const items = await prisma.purchaseItem.findMany({
    include: {
      quotes: {
        select: { id: true, itemId: true, supplier: true, unitPrice: true, shipping: true, url: true, status: true },
        orderBy: { unitPrice: 'asc' }
      }
    },
    orderBy: [{ urgency: 'asc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, quantity, urgency, destUnit, notes } = body;
    if (!name || !destUnit) return NextResponse.json({ error: 'Campos obrigatórios.' }, { status: 400 });

    const item = await prisma.purchaseItem.create({
      data: { name, quantity: quantity || 1, urgency: urgency || 'Media', destUnit, notes },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
