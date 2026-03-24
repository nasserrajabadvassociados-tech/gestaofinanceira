'use client';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

const OcrUpload = dynamic(() => import('@/components/OcrUpload'), { ssr: false });

const CRIT_COLORS: Record<string, string> = { CRÍTICO: '#ef4444', ALTO: '#f97316', MÉDIO: '#eab308', BAIXO: '#3b82f6' };

interface OcrResult {
  value?: string;
  dueDate?: string;
  registry?: string;
  creditor?: string;
  titleNumber?: string;
  rawText?: string;
}

interface CriticalData {
  top10: Array<{
    id: string;
    description: string;
    unit: string;
    payerUnit: string;
    updatedValue: number;
    originalValue: number;
    dueDate: string;
    daysOverdue: number;
    critLevel: string;
    impactRisk: number;
    legalType: string | null;
    protest: Record<string, string> | null;
    fine: Record<string, string> | null;
    accruedInterest: number;
    contactHistory: string | null;
  }>;
  summary: { totalActive: number; protestTotal: number; totalCount: number; criticalCount: number };
  generatedAt: string;
}

export default function RelatoriosPage() {
  const [critData, setCritData] = useState<CriticalData | null>(null);
  const [exporting, setExporting] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);

  useEffect(() => {
    fetch('/api/export/critical').then(r => r.json()).then(setCritData);
  }, []);

  const exportExcel = async () => {
    setExporting(true);
    const resp = await fetch('/api/export/excel');
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `levantamento-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  const exportPdf = async () => {
    if (!critData) return;
    setGeneratingPdf(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

      // Cabeçalho
      doc.setFillColor(15, 17, 21);
      doc.rect(0, 0, 297, 297, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('CENÁRIO CRÍTICO — GESTÃO DE PASSIVOS', 14, 18);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(156, 163, 175);
      doc.text(`Gerado em: ${new Date(critData.generatedAt).toLocaleString('pt-BR')} | Sistema de Gestão Financeira — Advocacia`, 14, 26);

      // Sumário
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      const s = critData.summary;
      doc.text(`Total Passivos: R$ ${s.totalActive.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}   |   Protestos: R$ ${s.protestTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}   |   Qtd Críticos: ${s.criticalCount}`, 14, 35);

      // Tabela
      autoTable(doc, {
        startY: 42,
        head: [['#', 'Descrição', 'Unidade', 'Valor (R$)', 'Dias Atraso', 'Criticidade', 'Risco', 'Tipo Jurídico', 'Juros Acum.']],
        body: critData.top10.map((item, i) => [
          i + 1,
          item.description.slice(0, 40),
          item.unit || item.payerUnit,
          item.updatedValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          item.daysOverdue,
          item.critLevel,
          `${item.impactRisk}/5`,
          (item.legalType || '').replaceAll('_', ' '),
          item.accruedInterest.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
        ]),
        styles: { fillColor: [22, 25, 32], textColor: [255, 255, 255], fontSize: 8, cellPadding: 4 },
        headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
        alternateRowStyles: { fillColor: [30, 33, 42] },
        didDrawCell: (data) => {
          if (data.section === 'body' && data.column.index === 5) {
            const val = String(data.cell.raw);
            const color = val === 'CRÍTICO' ? [239, 68, 68] : val === 'ALTO' ? [249, 115, 22] : val === 'MÉDIO' ? [234, 179, 8] : [59, 130, 246];
            doc.setTextColor(color[0], color[1], color[2]);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.text(val, data.cell.x + 2, data.cell.y + 5);
          }
        },
      });

      doc.save(`cenario-critico-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('PDF error:', err);
    }
    setGeneratingPdf(false);
  };

  const handleOcrResult = (result: OcrResult) => {
    setOcrResult(result);
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 700 }}>Relatórios & Exportação</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Gere levantamentos completos para apresentação ao sócio</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={exportExcel} disabled={exporting} className="btn-primary" style={{ width: 'auto', padding: '12px 20px', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)', color: '#10b981' }}>
            {exporting ? '⏳ Gerando...' : '📊 Exportar Excel (6 abas)'}
          </button>
          <button onClick={exportPdf} disabled={generatingPdf || !critData} className="btn-primary" style={{ width: 'auto', padding: '12px 20px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444' }}>
            {generatingPdf ? '⏳ Gerando PDF...' : '🔴 PDF Cenário Crítico'}
          </button>
        </div>
      </div>

      {/* SUMÁRIO DO CENÁRIO */}
      {critData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total Passivos Ativos', value: `R$ ${critData.summary.totalActive.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: '#3b82f6' },
            { label: 'Total em Protestos', value: `R$ ${critData.summary.protestTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: '#ef4444' },
            { label: 'Passivos em Aberto', value: critData.summary.totalCount, color: '#f59e0b' },
            { label: 'Nível CRÍTICO', value: critData.summary.criticalCount, color: '#ef4444' },
          ].map(card => (
            <div key={card.label} className="glass-panel" style={{ borderTop: `3px solid ${card.color}` }}>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8 }}>{card.label}</p>
              <p style={{ fontSize: 22, fontWeight: 700, color: card.color }}>{card.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* OCR WIDGET */}
      <div className="glass-panel" style={{ marginBottom: 28 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>🔍 Leitura Inteligente de Documentos (OCR)</h3>
        <OcrUpload onResult={handleOcrResult} />
        {ocrResult?.rawText && (
          <div className="fade-in" style={{ marginTop: 16, padding: 16, borderRadius: 8, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
            <p style={{ fontWeight: 600, fontSize: 13, color: '#10b981', marginBottom: 12 }}>✅ Campos extraídos automaticamente:</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {ocrResult?.value && <div><label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Valor</label><p style={{ fontWeight: 600 }}>R$ {ocrResult.value}</p></div>}
              {ocrResult?.dueDate && <div><label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Vencimento</label><p style={{ fontWeight: 600 }}>{new Date(ocrResult.dueDate).toLocaleDateString('pt-BR')}</p></div>}
              {ocrResult?.registry && <div><label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Cartório</label><p style={{ fontWeight: 600 }}>{ocrResult.registry}</p></div>}
              {ocrResult?.creditor && <div><label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Sacado/Credor</label><p style={{ fontWeight: 600 }}>{ocrResult.creditor}</p></div>}
              {ocrResult?.titleNumber && <div><label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Nº Título</label><p style={{ fontWeight: 600 }}>{ocrResult.titleNumber}</p></div>}
            </div>
            <details style={{ marginTop: 12 }}>
              <summary style={{ fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}>Ver texto bruto extraído pelo OCR</summary>
              <pre style={{ marginTop: 8, fontSize: 10, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', maxHeight: 120, overflow: 'auto' }}>{ocrResult?.rawText}</pre>
            </details>
            <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 12 }}>
              💡 <strong>Dica:</strong> Copie esses dados e use o formulário em <a href="/passivos" style={{ color: 'var(--accent-color)' }}>Passivos / Despesas</a> para criar o lançamento rapidamente.
            </p>
          </div>
        )}
      </div>

      {/* TOP 10 CRÍTICOS */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontWeight: 600, fontSize: 16 }}>🔴 Top 10 Débitos — Atenção Imediata</h3>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Ordenado por criticidade e valor</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'rgba(0,0,0,0.3)' }}>
              {['#', 'Descrição', 'Valor', 'Dias Atraso', 'Criticidade', 'Tipo', 'Juros Acum.', 'Negociação'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!critData && <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>Carregando...</td></tr>}
            {critData?.top10.length === 0 && <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: '#10b981' }}>✅ Nenhum passivo crítico em aberto!</td></tr>}
            {critData?.top10.map((item, i) => (
              <tr key={item.id} style={{ borderTop: '1px solid var(--card-border)', transition: 'background 0.2s' }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: CRIT_COLORS[item.critLevel] }}>{i + 1}</td>
                <td style={{ padding: '12px 16px' }}>
                  <p style={{ fontSize: 13, fontWeight: 500 }}>{item.description}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{item.unit || item.payerUnit}</p>
                  {item.protest && <span style={{ fontSize: 10, color: '#ef4444' }}>⚖ Protestado</span>}
                </td>
                <td style={{ padding: '12px 16px', fontWeight: 700 }}>R$ {item.updatedValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '12px 16px', color: item.daysOverdue > 0 ? '#ef4444' : '#10b981', fontWeight: 600 }}>{item.daysOverdue}d</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '4px 10px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: `${CRIT_COLORS[item.critLevel]}20`, color: CRIT_COLORS[item.critLevel] }}>
                    {item.critLevel}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--text-secondary)' }}>{(item.legalType || '').replaceAll('_', ' ')}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#f59e0b' }}>R$ {item.accruedInterest.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--text-secondary)', maxWidth: 180 }}>
                  {item.contactHistory ? (
                    <span title={item.contactHistory} style={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      💬 {item.contactHistory}
                    </span>
                  ) : <span style={{ opacity: 0.4 }}>—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
