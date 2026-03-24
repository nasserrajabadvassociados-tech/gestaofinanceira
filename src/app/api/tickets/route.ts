import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { vehicleId, infractionCode, infractionDate, amount, points, status } = body;

    // 1. Validar veículo
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: 'Veículo não encontrado' }, { status: 404 });
    }

    // 2. Criar ou Encontrar Categoria de Multas
    let cat = await prisma.category.findFirst({
      where: { subcategory: 'Automóveis', name: 'Multas de Trânsito' }
    });

    if (!cat) {
      cat = await prisma.category.create({
        data: {
          name: 'Multas de Trânsito',
          group: 'COMPARTILHADO',   // ou específico se houver
          type: 'Variavel_Risco',
          subcategory: 'Automóveis'
        }
      });
    }

    // 3. Obter ou Criar Unidade Baseada no ownerUnit do veículo
    let unitName = 'Pessoal do Sócio';
    let unitType = 'PF';
    if (vehicle.ownerUnit === 'Escritorio_A') { unitName = 'Escritório A'; unitType = 'PJ'; }
    if (vehicle.ownerUnit === 'Escritorio_B') { unitName = 'Escritório B'; unitType = 'PJ'; }

    let unit = await prisma.unit.findFirst({ where: { name: unitName } });
    if (!unit) {
      unit = await prisma.unit.create({ data: { name: unitName, type: unitType } });
    }

    // 4. Iniciar Transação para criar a Multa e o Passivo (Liability) simultaneamente
    const result = await prisma.$transaction(async (tx: any) => {
      
      const liability = await tx.liability.create({
        data: {
          description: `Multa Placa ${vehicle.plate}: ${infractionCode || 'Infração de trânsito'}`,
          originalValue: Number(amount),
          updatedValue: Number(amount),
          dueDate: new Date(infractionDate), // Usando a data da infração como base (pode ser ajustado)
          status: status === 'Paga' ? 'Pago' : 'Aberto',
          payerUnit: vehicle.ownerUnit,
          legalType: 'Multas',
          impactRisk: 3,
          unitId: unit!.id,
          categoryId: cat!.id,
          isShared: false,
        }
      });

      const ticket = await tx.trafficTicket.create({
        data: {
          infractionCode: infractionCode || 'NI',
          infractionDate: new Date(infractionDate),
          amount: Number(amount),
          points: points ? Number(points) : null,
          status: status || 'Aberta',
          vehicleId: vehicle.id,
          liabilityId: liability.id
        }
      });

      return { ticket, liability };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
