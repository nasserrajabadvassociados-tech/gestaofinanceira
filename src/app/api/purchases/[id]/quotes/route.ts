import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { supplier, unitPrice, shipping, url } = body;

    const quote = await prisma.purchaseQuote.create({
      data: {
        supplier,
        unitPrice: Number(unitPrice),
        shipping: Number(shipping || 0),
        url: url || null,
        itemId: id,
        status: 'EmPesquisa',
      }
    });

    return NextResponse.json(quote, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.purchaseQuote.deleteMany({ where: { itemId: id } });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
