import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

    // --- PARSING REGEX PARA MULTAS (DETRAN/PREFEITURA) ---
    
    // 1. Placa (Ex: ABC-1234 ou ABC1D23)
    const plateMatch = text.match(/placa[:\s]+([A-Z]{3}[-]?\w{4})/i) || text.match(/([A-Z]{3}[-]?\w{4})/i);
    if (plateMatch) {
      result.plate = plateMatch[1].replace('-', '').toUpperCase();
    }

    // 2. Auto de Infração (Ex: AIT, Auto de Infração, Número do Auto)
    const autoMatch = text.match(/(AIT|auto de infração|número do auto)[:\s]+([A-Z0-9\-\/]+)/i);
    if (autoMatch) {
      result.infractionCode = autoMatch[2].trim();
    }

    // 3. Valor da Multa
    const valueMatch = text.match(/valor[:\s]+R\$\s*([\d.,]+)/i) || text.match(/valor a pagar[:\s]+([\d.,]+)/i) || text.match(/R\$\s*([\d.]+,\d{2})/i);
    if (valueMatch) {
      result.amount = valueMatch[1].replace(/\./g, '').replace(',', '.');
    }

    // 4. Data da Infração (dd/mm/yyyy)
    const datePatterns = [
      /data[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i,
      /infração em[:\s]+(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i,
      /(\d{2}\/\d{2}\/20\d{2})/, // Fazer match em anos 20XX
    ];
    for (const pat of datePatterns) {
      const m = text.match(pat);
      if (m) {
        const parts = m[1].split(/[\/\-]/);
        if (parts.length === 3) {
          const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
          result.infractionDate = `${year}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        break;
      }
    }

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('PDF Ticket Parse Error:', err);
    return NextResponse.json({ error: 'Falha ao ler PDF da multa: ' + err.message }, { status: 500 });
  }
}
