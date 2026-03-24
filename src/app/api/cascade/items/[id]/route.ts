import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src', 'lib', 'cascadeItems.json');

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await fs.readFile(filePath, 'utf-8');
    const items = JSON.parse(data);
    
    const filtered = items.filter((item: any) => item.id !== id);
    
    await fs.writeFile(filePath, JSON.stringify(filtered, null, 2));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: 'Erro ao deletar: ' + error.message }, { status: 500 });
  }
}
