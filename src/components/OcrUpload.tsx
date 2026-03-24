'use client';
import { useState, useRef } from 'react';

interface OcrResult {
  value?: string;
  dueDate?: string;
  registry?: string;
  creditor?: string;
  titleNumber?: string;
  rawText?: string;
}

interface OcrUploadProps {
  onResult: (result: OcrResult) => void;
}

export default function OcrUpload({ onResult }: OcrUploadProps) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const parseOcrText = (text: string): OcrResult => {
    const result: OcrResult = { rawText: text };

    // Valor monetário (R$ 1.234,56 ou 1234.56)
    const valueMatch = text.match(/R\$\s*([\d.,]+)/i) || text.match(/valor[:\s]+([\d.,]+)/i);
    if (valueMatch) {
      result.value = valueMatch[1].replace(/\./g, '').replace(',', '.');
    }

    // Data de vencimento (dd/mm/yyyy)
    const datePatterns = [
      /vencimento[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
      /vcto[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
      /(\d{2}\/\d{2}\/\d{4})/,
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

    // Cartório / Ofício
    const registryMatch = text.match(/(cartório|ofício|tabelionato)[:\s]+([^\n,]+)/i);
    if (registryMatch) result.registry = registryMatch[2].trim();

    // Sacado / Credor
    const creditorMatch = text.match(/(sacado|credor|devedor)[:\s]+([^\n,]+)/i);
    if (creditorMatch) result.creditor = creditorMatch[2].trim();

    // Número do título
    const titleMatch = text.match(/(título|nosso número|n[°º\.]\s*título)[:\s]+([A-Z0-9\-\/]+)/i);
    if (titleMatch) result.titleNumber = titleMatch[2].trim();

    return result;
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setProgress(0);

    // Preview
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    const isPdf = file.type === 'application/pdf';

    try {
      if (isPdf) {
        // PDF: Envia para o backend para extrair texto nativo com pdf-parse
        const fd = new FormData();
        fd.append('file', file);

        const res = await fetch('/api/ocr/protest', {
          method: 'POST',
          body: fd,
        });

        if (!res.ok) throw new Error('Falha ao processar PDF');
        
        const data = await res.json();
        onResult(data);
      } else {
        // Imagem: Usa Tesseract.js no cliente
        const { createWorker } = await import('tesseract.js');
        const worker = await createWorker('por', 1, {
          logger: (m: { status: string; progress: number }) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(m.progress * 100));
            }
          }
        });

        const { data } = await worker.recognize(file);
        await worker.terminate();

        const parsed = parseOcrText(data.text);
        onResult(parsed);
      }
    } catch (err) {
      console.error('OCR error:', err);
      onResult({ rawText: 'Erro ao processar documento. Tente novamente.' });
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  return (
    <div style={{ border: '1px dashed rgba(59,130,246,0.4)', borderRadius: 10, padding: 16, background: 'rgba(59,130,246,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div>
          <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--accent-color)' }}>
            🔍 Leitura Inteligente (OCR)
          </p>
          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            Faça upload de uma imagem ou PDF do protesto para preencher os campos automaticamente
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => fileRef.current?.click()}
          style={{ flexShrink: 0, padding: '10px 18px', borderRadius: 8, border: '1px solid rgba(59,130,246,0.5)', background: 'rgba(59,130,246,0.15)', color: 'var(--accent-color)', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600 }}
        >
          {loading ? `Lendo... ${progress}%` : '📄 Upload Documento'}
        </button>
        <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={handleFile} />
      </div>

      {loading && (
        <div style={{ marginTop: 12 }}>
          <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <div style={{ height: '100%', borderRadius: 2, background: 'var(--accent-color)', width: `${progress}%`, transition: 'width 0.3s' }} />
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>Analisando documento com OCR... {progress}%</p>
        </div>
      )}

      {preview && !loading && (
        <details style={{ marginTop: 12 }}>
          <summary style={{ fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}>Ver pré-visualização do documento</summary>
          <img src={preview} alt="Preview" style={{ marginTop: 8, maxWidth: '100%', maxHeight: 200, borderRadius: 6, border: '1px solid var(--card-border)' }} />
        </details>
      )}
    </div>
  );
}
