import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PATCH: Atualizar dados de negociação de um protesto
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const {
      valorPago, valorTaxasCartorio, statusBaixa,
      dataNegociacao, dataAnuencia, dataCustasPagas, dataBaixado,
      observacoes, cnpjCredor, nomeCredor,
    } = body;

    const updateData: any = {};
    if (valorPago !== undefined) updateData.valorPago = Number(valorPago);
    if (valorTaxasCartorio !== undefined) updateData.valorTaxasCartorio = Number(valorTaxasCartorio);
    if (statusBaixa !== undefined) updateData.statusBaixa = statusBaixa;
    if (dataNegociacao !== undefined) updateData.dataNegociacao = dataNegociacao ? new Date(dataNegociacao) : null;
    if (dataAnuencia !== undefined) updateData.dataAnuencia = dataAnuencia ? new Date(dataAnuencia) : null;
    if (dataCustasPagas !== undefined) updateData.dataCustasPagas = dataCustasPagas ? new Date(dataCustasPagas) : null;
    if (dataBaixado !== undefined) updateData.dataBaixado = dataBaixado ? new Date(dataBaixado) : null;
    if (observacoes !== undefined) updateData.observacoes = observacoes;
    if (cnpjCredor !== undefined) updateData.cnpjCredor = cnpjCredor;
    if (nomeCredor !== undefined) updateData.nomeCredor = nomeCredor;
    if (body.restore !== undefined) updateData.deletedAt = body.restore ? null : undefined;

    const updated = await prisma.protest.update({
      where: { id },
      data: updateData,
      include: { attachments: true, liability: { include: { unit: true } } }
    });

    // Se baixado, atualizar status do Passivo pai para 'Pago'
    if (statusBaixa === 'Baixado') {
      await prisma.liability.update({
        where: { id: updated.liabilityId },
        data: { status: 'Pago' }
      });
    }

    const haircut = updated.valorPago != null
      ? updated.liability.updatedValue - ((updated.valorPago || 0) + (updated.valorTaxasCartorio || 0))
      : null;

    return NextResponse.json({ ...updated, haircutEconomia: haircut });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Remover um registro de protesto
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Opcional: Se quiser limpar o status no Passivo pai, pode fazer aqui.
    // Mas por padrão, a exclusão física do Protesto resolve o vínculo.
    const deleted = await prisma.protest.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return NextResponse.json({ success: true, deleted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
