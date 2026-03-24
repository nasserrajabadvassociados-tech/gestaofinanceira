import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src', 'lib', 'cascadeItems.json');

// GET: Retorna a lista de itens
export async function GET() {
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    return NextResponse.json(JSON.parse(data));
  } catch (error) {
    return NextResponse.json([], { status: 200 }); // Retorna vazio se não existir
  }
}

// POST: Adiciona um novo item
export async function POST(request: Request) {
  try {
    const item = await request.json();
    const data = await fs.readFile(filePath, 'utf-8');
    const items = JSON.parse(data);

    // Gerar ID se não existir
    if (!item.id) {
      item.id = Math.random().toString(36).substring(2, 11);
    }

    items.push(item);

    await fs.writeFile(filePath, JSON.stringify(items, null, 2));
    return NextResponse.json(item, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: 'Erro ao salvar item: ' + error.message }, { status: 500 });
  }
}
