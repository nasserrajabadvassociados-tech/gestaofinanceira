import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const cats = await prisma.category.findMany({ orderBy: [{ group: 'asc' }, { subcategory: 'asc' }, { name: 'asc' }] });
  return NextResponse.json(cats);
}

export async function POST(request: Request) {
  const body = await request.json();
  const cat = await prisma.category.create({ data: body });
  return NextResponse.json(cat, { status: 201 });
}
