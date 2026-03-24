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
