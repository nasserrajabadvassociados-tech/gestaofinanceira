import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      include: {
        tickets: {
          where: { deletedAt: null },
          orderBy: { infractionDate: 'desc' }
        }
      },
      where: { deletedAt: null },
      orderBy: { plate: 'asc' }
    });
    return NextResponse.json(vehicles);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { plate, brandModel, year, ownerUnit, renavam } = body;

    const vehicle = await prisma.vehicle.create({
      data: {
        plate: plate.toUpperCase(),
        brandModel,
        year,
        ownerUnit,
        renavam,
      }
    });

    return NextResponse.json(vehicle, { status: 201 });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Já existe um veículo cadastrado com esta placa.' }, { status: 400 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
