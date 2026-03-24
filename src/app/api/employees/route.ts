import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const employees = await prisma.employee.findMany({ include: { unit: true }, orderBy: { name: 'asc' } });
  const summary = employees.map(e => ({
    ...e,
    totalCost: e.baseSalary + e.benefits + e.bonus + e.charges,
  }));
  const totalPayroll = summary.reduce((s, e) => s + e.totalCost, 0);
  return NextResponse.json({ employees: summary, totalPayroll });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, role, baseSalary, benefits, bonus, charges, unitId } = body;
  const emp = await prisma.employee.create({
    data: { name, role, baseSalary: Number(baseSalary), benefits: Number(benefits || 0), bonus: Number(bonus || 0), charges: Number(charges || 0), unitId },
    include: { unit: true }
  });
  return NextResponse.json(emp, { status: 201 });
}
