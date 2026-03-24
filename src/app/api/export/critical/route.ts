import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function getCritLevel(legalType: string | null, daysOverdue: number, impactRisk: number, hasProtest: boolean): string {
  if (hasProtest || legalType === 'Protestos_Cartorio' || impactRisk === 5) return 'CRÍTICO';
  if ((legalType === 'Operacional_Escritorio' && daysOverdue > 5) || legalType === 'OAB' || impactRisk === 4) return 'ALTO';
  if (legalType === 'Assinaturas_Tokens' || impactRisk === 3) return 'MÉDIO';
  return 'BAIXO';
}

export async function GET() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const toDays = (d: Date) => {
    const dd = new Date(d); dd.setHours(0,0,0,0);
    return Math.max(0, Math.ceil((today.getTime() - dd.getTime()) / 86400000));
  };

  const all = await prisma.liability.findMany({
    where: { status: { not: 'Pago' } },
    include: { unit: true, category: true, trafficTicket: true, protest: true },
    orderBy: [{ impactRisk: 'desc' }, { dueDate: 'asc' }]
  });


  const enriched = all.map(l => ({
    ...l,
    daysOverdue: toDays(l.dueDate),
    critLevel: getCritLevel(l.legalType, toDays(l.dueDate), l.impactRisk, !!l.protest),
    accruedInterest: l.originalValue * 0.00033 * toDays(l.dueDate),
  }));

  const critOrder = { 'CRÍTICO': 0, 'ALTO': 1, 'MÉDIO': 2, 'BAIXO': 3 } as Record<string, number>;
  const top10 = enriched
    .sort((a, b) => (critOrder[a.critLevel] ?? 4) - (critOrder[b.critLevel] ?? 4) || b.updatedValue - a.updatedValue)
    .slice(0, 10);

  const totalActive = enriched.reduce((s, l) => s + l.updatedValue, 0);
  const protestTotal = enriched.filter(l => l.protest).reduce((s, l) => s + l.updatedValue, 0);

  return NextResponse.json({
    top10: top10.map(l => ({
      id: l.id,
      description: l.description,
      unit: l.unit?.name,
      payerUnit: l.payerUnit,
      updatedValue: l.updatedValue,
      originalValue: l.originalValue,
      dueDate: l.dueDate,
      daysOverdue: l.daysOverdue,
      critLevel: l.critLevel,
      impactRisk: l.impactRisk,
      legalType: l.legalType,
      protest: l.protest,
      fine: l.trafficTicket,
      accruedInterest: l.accruedInterest,

      contactHistory: l.contactHistory,
    })),
    summary: { totalActive, protestTotal, totalCount: enriched.length, criticalCount: enriched.filter(l => l.critLevel === 'CRÍTICO').length },
    generatedAt: new Date().toISOString(),
  });
}
