import { NextResponse, NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Tenta extrair nome e preço de uma URL via leitura de Open Graph / meta tags.
 * Funciona parcialmente para Amazon e Mercado Livre.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url');
  if (!url) return NextResponse.json({ error: 'URL não informada.' }, { status: 400 });

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return NextResponse.json({ name: '', price: '' });

    const html = await res.text();

    // Helper: extrai conteúdo de meta tag
    const meta = (attr: string, val: string): string => {
      const rx = new RegExp(`<meta[^>]+${attr}=["']${val}["'][^>]*content=["']([^"']+)["']`, 'i');
      const rx2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*${attr}=["']${val}["']`, 'i');
      return (html.match(rx) ?? html.match(rx2))?.[1]?.trim() ?? '';
    };

    // Nome: og:title ou title
    let name = meta('property', 'og:title') || meta('name', 'title');
    if (!name) {
      const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '';
      name = t.split('|')[0].split('-')[0].trim();
    }

    // Preço: og:price:amount ou product:price:amount ou data-price
    let price = meta('property', 'og:price:amount')
      || meta('property', 'product:price:amount')
      || html.match(/["']price["']\s*:\s*["']?([\d.,]+)/)?.[1]
      || html.match(/class="[^"]*price[^"]*"[^>]*>([\s\S]*?R\$\s*[\d.,]+)/i)?.[1]?.replace(/[^\d.,]/g, '')
      || '';

    // Limpar possíveis sufixos de título (Amazon tem "| Amazon.com.br" etc.)
    name = name.replace(/\s*[\|‐–—]\s*(Amazon|Mercado Livre|Americanas|Magazine Luiza|ML).*$/i, '').trim();

    return NextResponse.json({ name: name.slice(0, 200), price });
  } catch {
    return NextResponse.json({ name: '', price: '' });
  }
}
