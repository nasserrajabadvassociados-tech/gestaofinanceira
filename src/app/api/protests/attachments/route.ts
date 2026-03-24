import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const protestId = formData.get('protestId') as string;
    const label = formData.get('label') as string || 'Outro';

    if (!file || !protestId) {
      return NextResponse.json({ error: 'Arquivo e protestId são obrigatórios' }, { status: 400 });
    }

    // Garantir diretório
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'protests');
    await fs.mkdir(uploadDir, { recursive: true });

    // Salvar arquivo
    const ext = file.name.split('.').pop();
    const filename = `${protestId}_${Date.now()}.${ext}`;
    const filepath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filepath, buffer);

    const relPath = `/uploads/protests/${filename}`;

    // Salvar no DB
    const attachment = await prisma.protestAttachment.create({
      data: {
        filename: file.name,
        filepath: relPath,
        label,
        protestId,
      }
    });

    return NextResponse.json(attachment, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });

    const att = await prisma.protestAttachment.delete({ where: { id } });

    // Tentar remover o arquivo físico
    try {
      const fullPath = path.join(process.cwd(), 'public', att.filepath);
      await fs.unlink(fullPath);
    } catch {}

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
