import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const pdfParse = require('pdf-parse');
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'Arquivo não enviado' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Extrai texto do PDF
    const data = await pdfParse(buffer);
    const text = data.text;

    const result: any = { rawText: text };

    // --- PARSING REGEX ---
    
    // 1. Valor Protestado (R$ 1.234,56 ou 1234.56)
    const valueMatch = text.match(/R\$\s*([\d.,]+)/i) || text.match(/valor[:\s]+([\d.,]+)/i) || text.match(/valor protestado[:\s]+([\d.,]+)/i) || text.match(/R\$\s*([\d.]+,\d{2})/);
    if (valueMatch) {
      // Limpeza de R$ para Decimal
      result.value = valueMatch[1].replace(/\./g, '').replace(',', '.');
    }

    // 2. Número do Título / Protocolo
    const titleMatch = text.match(/título[:\s]+([A-Z0-9\-\/]+)/i) || text.match(/número[:\s]+([0-9\-\/]+)/i) || text.match(/protocolo[:\s]+([0-9\-\/]+)/i);
    if (titleMatch) {
      result.titleNumber = titleMatch[1].trim();
    }

    // 3. Nome do Credor
    const creditorMatch = text.match(/(sacado|credor|devedor)[:\s]+([^\n,]+)/i) || text.match(/credor[:\s]+([A-Za-z0-9\s]+)/i);
    if (creditorMatch) {
      result.creditor = creditorMatch[2].trim();
    }

    // 4. Cartório / Ofício
    const registryMatch = text.match(/(cartório|ofício|tabelionato|tabeli[ãa]o)[:\s]+([^\n,]+)/i) || text.match(/tabelião[:\s]+([A-Za-z0-9\s]+)/i);
    if (registryMatch) {
      result.registry = registryMatch[2].trim();
    }

    // 5. Data do Protesto / Lavratura
    const datePatterns = [
      /lavratura[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i,
      /inscrição[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i,
      /data[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i,
    ];
    for (const pat of datePatterns) {
      const m = text.match(pat);
      if (m) {
        const parts = m[1].split(/[\/\-]/);
        if (parts.length === 3) {
          const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
          result.dueDate = `${year}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        break;
      }
    }

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('PDF Parse Error:', err);
    return NextResponse.json({ error: 'Falha ao ler PDF: ' + err.message }, { status: 500 });
  }
}
