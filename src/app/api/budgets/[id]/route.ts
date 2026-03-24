import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const b = await prisma.budget.update({ where: { id }, data: { planned: Number(body.planned) } });
  return NextResponse.json(b);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.budget.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
