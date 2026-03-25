import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const { groupId } = await params;
    const { groupName } = await req.json();

    if (!groupName) {
      return NextResponse.json({ error: 'Nome do grupo é obrigatório.' }, { status: 400 });
    }

    await prisma.purchaseItem.updateMany({
      where: { groupId },
      data: { groupName }
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const { groupId } = await params;

    await prisma.purchaseItem.updateMany({
      where: { groupId },
      data: { deletedAt: new Date() }
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
