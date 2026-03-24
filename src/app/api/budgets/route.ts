import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const budgets = await prisma.budget.findMany({ include: { unit: true, category: true } });
  return NextResponse.json(budgets);
}

export async function POST(request: Request) {
  const body = await request.json();
  const b = await prisma.budget.create({
    data: { unitId: body.unitId, categoryId: body.categoryId, month: Number(body.month), year: Number(body.year), planned: Number(body.planned) },
    include: { unit: true, category: true }
  });
  return NextResponse.json(b, { status: 201 });
}
