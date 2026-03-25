import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const vehicle = await prisma.vehicle.update({ where: { id }, data: body });
    return NextResponse.json(vehicle);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    
    // Soft-delete o veículo
    const now = new Date();
    await prisma.vehicle.update({ 
      where: { id },
      data: { deletedAt: now }
    });

    // Soft-delete cascade manual para multas e seus passivos
    const tickets = await prisma.trafficTicket.findMany({ where: { vehicleId: id } });
    const ticketIds = tickets.map(t => t.id);
    const liabilityIds = tickets.map(t => t.liabilityId).filter(Boolean) as string[];

    if (ticketIds.length > 0) {
      await prisma.trafficTicket.updateMany({
        where: { id: { in: ticketIds } },
        data: { deletedAt: now }
      });
    }

    if (liabilityIds.length > 0) {
      await prisma.liability.updateMany({
        where: { id: { in: liabilityIds } },
        data: { deletedAt: now }
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
