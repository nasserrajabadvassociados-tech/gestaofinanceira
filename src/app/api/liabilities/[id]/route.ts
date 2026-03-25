import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const updated = await prisma.liability.update({
    where: { id },
    data: {
      description: body.description,
      originalValue: body.originalValue !== undefined ? Number(body.originalValue) : undefined,
      updatedValue: body.updatedValue !== undefined ? Number(body.updatedValue) : undefined,
      dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      status: body.status,
      payerUnit: body.payerUnit,
      fundSource: body.fundSource,
      legalType: body.legalType,
      impactRisk: body.impactRisk !== undefined ? Number(body.impactRisk) : undefined,
      contactHistory: body.contactHistory,
      isShared: body.isShared !== undefined ? Boolean(body.isShared) : undefined,
      sharePercent: body.sharePercent !== undefined ? Number(body.sharePercent) : undefined,
      deletedAt: body.restore ? null : undefined,
    },
    include: { category: true, unit: true, trafficTicket: { include: { vehicle: true } }, protest: true }
  });
  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const restore = searchParams.get('restoreCompras') === 'true';

  if (restore) {
    const liab = await prisma.liability.findUnique({ where: { id } });
    if (liab && liab.contactHistory) {
      const match = liab.contactHistory.match(/\[QUOTE_IDS:(.+?)\]/);
      if (match) {
        const quoteIds = match[1].split(',');
        await prisma.purchaseQuote.updateMany({
           where: { id: { in: quoteIds } },
           data: { status: 'EmPesquisa' }
        });
        const quotes = await prisma.purchaseQuote.findMany({ where: { id: { in: quoteIds } } });
        const itemIds = Array.from(new Set(quotes.map((q: any) => q.itemId)));
        await prisma.purchaseItem.updateMany({
           where: { id: { in: itemIds } },
           data: { status: 'Pendente' }
        });
      }
    }
  }

  
  await prisma.liability.update({ 
    where: { id },
    data: { deletedAt: new Date() }
  });
  return NextResponse.json({ success: true });
}
