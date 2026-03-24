import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: { category: true },
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(suppliers);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, categoryId } = body;

    const supplier = await prisma.supplier.create({
      data: {
        name,
        categoryId: categoryId || null,
      },
      include: { category: true }
    });

    return NextResponse.json(supplier, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
