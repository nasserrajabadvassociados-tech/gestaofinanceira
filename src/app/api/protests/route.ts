import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: Listar todos os protestos com dados completos de negociação
export async function GET() {
  try {
    const protests = await prisma.protest.findMany({
      include: {
        liability: {
          include: { unit: true, category: true }
        },
        attachments: true,
      },
      where: { deletedAt: null },
      orderBy: { liability: { dueDate: 'asc' } }
    });

    const enriched = protests.map(p => {
      const haircut =
        p.valorPago != null
          ? p.liability.updatedValue - ((p.valorPago || 0) + (p.valorTaxasCartorio || 0))
          : null;
      return { ...p, haircutEconomia: haircut };
    });

    const totalEconomia = enriched.reduce((s, p) => s + (p.haircutEconomia || 0), 0);

    return NextResponse.json({ protests: enriched, totalEconomia });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { liabilityId, registry, titleNumber } = body;

    if (!liabilityId || !registry || !titleNumber) {
      return NextResponse.json({ error: 'Campos obrigatórios: liabilityId, registry, titleNumber' }, { status: 400 });
    }

    const protest = await prisma.protest.create({
      data: {
        liabilityId,
        registry,
        titleNumber,
        statusBaixa: 'Aberto',
      },
      include: {
        liability: { include: { unit: true, category: true } },
        attachments: true,
      }
    });

    return NextResponse.json(protest, { status: 201 });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Este passivo já possui um protesto associado.' }, { status: 400 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
