import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// === Lógica de Criticidade Automatica ===
function getCriticality(liability: {
  legalType: string | null;
  dueDate: Date;
  status: string;
  daysOverdue?: number;
  impactRisk: number;
  protest?: { id: string } | null;
  trafficTicket?: { id: string } | null;
}) {
  if (liability.status === 'Pago') return { level: 'PAGO', color: '#6b7280', order: 5 };

  const daysOverdue = liability.daysOverdue ?? 0;

  if (
    liability.protest ||
    liability.trafficTicket ||
    liability.legalType === 'Protestos_Cartorio' ||
    ((liability.legalType === 'Multas' || liability.legalType === 'Multas_Veiculos') && daysOverdue > 30) ||
    (liability.legalType === 'Custas_Processuais' && daysOverdue > 15) ||
    liability.impactRisk === 5
  ) return { level: 'CRÍTICO', color: '#ef4444', order: 1 };

  // ALTO: Contas de consumo com >5 dias, OAB
  if (
    (liability.legalType === 'Operacional_Escritorio' && daysOverdue > 5) ||
    liability.legalType === 'OAB' ||
    liability.impactRisk === 4
  ) return { level: 'ALTO', color: '#f97316', order: 2 };

  // MÉDIO: Assinaturas, tokens
  if (
    liability.legalType === 'Assinaturas_Tokens' ||
    liability.impactRisk === 3
  ) return { level: 'MÉDIO', color: '#eab308', order: 3 };

  // BAIXO: demais
  return { level: 'BAIXO', color: '#3b82f6', order: 4 };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const unitId = searchParams.get('unitId');
    const payerUnit = searchParams.get('payerUnit');
    const status = searchParams.get('status');
    const group = searchParams.get('group');
    const subcategory = searchParams.get('subcategory');

    const where: Record<string, unknown> = {};
    if (unitId) where.unitId = unitId;
    if (payerUnit) where.payerUnit = payerUnit;
    if (status) where.status = status;
    if (subcategory || group) {
      where.category = {};
      if (subcategory) (where.category as Record<string, string>).subcategory = subcategory;
      if (group) (where.category as Record<string, string>).group = group;
    }
    where.deletedAt = null;

    const liabilities = await prisma.liability.findMany({
      where,
      include: { category: true, unit: true, trafficTicket: { include: { vehicle: true } }, protest: true },
      orderBy: { dueDate: 'asc' },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const enriched = liabilities.map(lib => {
      const due = new Date(lib.dueDate);
      due.setHours(0, 0, 0, 0);
      const diffDays = Math.max(0, Math.ceil((today.getTime() - due.getTime()) / 86400000));
      const daysOverdue = lib.status === 'Pago' ? 0 : diffDays;
      const criticality = getCriticality({ ...lib, daysOverdue });

      // Calcular juros simples (ex. 1% ao mês = 0.033% ao dia)
      const dailyInterestRate = 0.00033;
      const accruedInterest = lib.status !== 'Pago' ? lib.originalValue * dailyInterestRate * daysOverdue : 0;

      return { ...lib, daysOverdue, criticality, accruedInterest };
    });

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('GET liabilities error:', error);
    return NextResponse.json({ error: 'Erro ao buscar passivos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { description, originalValue, updatedValue, dueDate, status, unitId, categoryId,
      payerUnit, fundSource, legalType, impactRisk, contactHistory, isShared, sharePercent,
      isRecurring, recurrenceType, protest } = body;

    if (!unitId) return NextResponse.json({ error: 'Segregação Rígida: unitId é obrigatório.' }, { status: 400 });
    if (!payerUnit) return NextResponse.json({ error: 'unidade_pagadora é obrigatória.' }, { status: 400 });
    if (!categoryId) return NextResponse.json({ error: 'categoryId é obrigatório.' }, { status: 400 });

    const newLiability = await prisma.liability.create({
      data: {
        description,
        originalValue: Number(originalValue),
        updatedValue: Number(updatedValue || originalValue),
        dueDate: new Date(dueDate),
        status: status || 'Aberto',
        unitId,
        categoryId,
        payerUnit,
        fundSource,
        legalType,
        impactRisk: Number(impactRisk || 1),
        contactHistory,
        isShared: Boolean(isShared),
        sharePercent: sharePercent ? Number(sharePercent) : null,
        isRecurring: Boolean(isRecurring),
        recurrenceType: recurrenceType || null,
        ...(protest && { protest: { create: protest } }),
      },
      include: { trafficTicket: { include: { vehicle: true } }, protest: true, category: true, unit: true }
    });

    return NextResponse.json(newLiability, { status: 201 });
  } catch (error) {
    console.error('POST liability error:', error);
    return NextResponse.json({ error: 'Erro ao criar passivo' }, { status: 500 });
  }
}
