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

      // HEADER
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, 297, 40, 'F');
      
      doc.setTextColor(26, 26, 27); // #1A1A1B
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('CENÁRIO CRÍTICO DE PASSIVOS', 14, 20);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text(`Gerado em: ${new Date(critData.generatedAt).toLocaleString('pt-BR')} | Sistema Financeiro de Alta Performance`, 14, 28);

      // DIVIDER
      doc.setDrawColor(241, 245, 249); // slate-100
      doc.line(14, 34, 283, 34);

      // SUMMARY BAR
      doc.setFillColor(248, 250, 252); // slate-50
      doc.rect(14, 40, 269, 15, 'F');
      doc.setTextColor(26, 26, 27);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      const s = critData.summary;
      doc.text(`PASSIVOS TOTAIS: R$ ${s.totalActive.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}    |    PROTESTOS: R$ ${s.protestTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}    |    DÉBITOS CRÍTICOS: ${s.criticalCount}`, 20, 50);

      // TABLE
      autoTable(doc, {
        startY: 65,
        head: [['#', 'DESCRIÇÃO', 'UNIDADE', 'VALOR ATUAL', 'ATRASO', 'CRITICIDADE', 'RISCO', 'TIPO JURÍDICO']],
        body: critData.top10.map((item, i) => [
          i + 1,
          item.description.toUpperCase(),
          (item.unit || item.payerUnit).toUpperCase(),
          item.updatedValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          `${item.daysOverdue} DIAS`,
          item.critLevel,
          `${item.impactRisk}/5`,
          (item.legalType || '').replaceAll('_', ' ').toUpperCase(),
        ]),
        styles: { fillColor: [255, 255, 255], textColor: [51, 65, 85], fontSize: 8, cellPadding: 5, font: 'helvetica' },
        headStyles: { fillColor: [26, 26, 27], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
        alternateRowStyles: { fillColor: [252, 253, 254] },
        columnStyles: {
          3: { fontStyle: 'bold', textColor: [26, 26, 27] },
          4: { fontStyle: 'bold' }
        },
        didDrawCell: (data) => {
          if (data.section === 'body' && data.column.index === 5) {
            const val = String(data.cell.raw);
            const color = val === 'CRÍTICO' ? [220, 38, 38] : val === 'ALTO' ? [234, 88, 12] : val === 'MÉDIO' ? [202, 138, 4] : [37, 99, 235];
            doc.setTextColor(color[0], color[1], color[2]);
            doc.setFont('helvetica', 'bold');
          }
        },
      });

      doc.save(`relatorio-critico-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('PDF error:', err);
    }
    setGeneratingPdf(false);
  };

  const handleOcrResult = (result: OcrResult) => {
    setOcrResult(result);
  };

  return (
    <div className="fade-in max-w-[1200px] mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
          <h2 className="text-4xl font-black text-[#1A1A1B] tracking-tight">📊 Relatórios de Gestão</h2>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-4">Auditoria, Exportação e Inteligência de Dados</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={exportExcel} 
            disabled={exporting} 
            className="group relative flex items-center gap-3 bg-white border-2 border-emerald-600 px-8 py-4 rounded-3xl text-emerald-600 font-black uppercase tracking-widest text-[10px] hover:bg-emerald-600 hover:text-white transition-all shadow-lg hover:shadow-emerald-600/20 active:scale-95 disabled:opacity-50"
          >
            <span>{exporting ? '⏳ Processando...' : '📈 Exportar Excel Global'}</span>
            <div className="absolute -top-2 -right-2 bg-emerald-600 text-white w-6 h-6 rounded-full flex items-center justify-center scale-0 group-hover:scale-100 transition-transform">✓</div>
          </button>
          
          <button 
            onClick={exportPdf} 
            disabled={generatingPdf || !critData} 
            className="group relative flex items-center gap-3 bg-[#1A1A1B] px-8 py-4 rounded-3xl text-white font-black uppercase tracking-widest text-[10px] hover:bg-red-600 transition-all shadow-xl hover:shadow-red-600/20 active:scale-95 disabled:opacity-50"
          >
            <span>{generatingPdf ? '⏳ Gerando PDF...' : '🔴 PDF Cenário Crítico'}</span>
            <span className="text-lg">📄</span>
          </button>
        </div>
      </div>

      {/* SUMÁRIO DO CENÁRIO */}
      {critData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {[
            { label: 'Total Passivo Ativo', value: `R$ ${critData.summary.totalActive.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: 'text-blue-600', borderColor: 'border-blue-100', bg: 'bg-blue-50' },
            { label: 'Total em Protestos', value: `R$ ${critData.summary.protestTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: 'text-red-600', borderColor: 'border-red-100', bg: 'bg-red-50' },
            { label: 'Débitos em Aberto', value: critData.summary.totalCount, color: 'text-orange-600', borderColor: 'border-orange-100', bg: 'bg-orange-50' },
            { label: 'Nível Crítico', value: critData.summary.criticalCount, color: 'text-red-700', borderColor: 'border-red-200', bg: 'bg-red-100' },
          ].map(card => (
            <div key={card.label} className={`bg-white p-8 rounded-[32px] border ${card.borderColor} shadow-sm relative overflow-hidden group`}>
              <div className={`absolute top-0 right-0 w-20 h-20 ${card.bg} rounded-bl-[60px] opacity-30 -mr-4 -mt-4 transition-transform group-hover:scale-110`}></div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">{card.label}</p>
              <p className={`text-3xl font-black ${card.color} tracking-tighter`}>{card.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* OCR WIDGET */}
      <div className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-xl mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full -mr-32 -mt-32 opacity-50"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg shadow-emerald-600/20">🔍</div>
            <div>
              <h3 className="text-xl font-black text-[#1A1A1B]">OCR — Inteligência Documental</h3>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-1">Extração automática de valores e vencimentos</p>
            </div>
          </div>
          
          <OcrUpload onResult={handleOcrResult} />
          
          {ocrResult?.rawText && (
            <div className="mt-10 p-8 rounded-[32px] bg-emerald-50/50 border border-emerald-100 animate-in zoom-in-95">
              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-8 flex items-center gap-2">
                 <span className="text-lg">✅</span> Dados Identificados com Sucesso
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
                {ocrResult?.value && <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Valor</label><p className="text-xl font-black text-[#1A1A1B]">R$ {ocrResult.value}</p></div>}
                {ocrResult?.dueDate && <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Vencimento</label><p className="text-xl font-black text-[#1A1A1B]">{new Date(ocrResult.dueDate).toLocaleDateString('pt-BR')}</p></div>}
                {ocrResult?.registry && <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Cartório</label><p className="text-sm font-bold text-[#1A1A1B] uppercase">{ocrResult.registry}</p></div>}
                {ocrResult?.creditor && <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Credor</label><p className="text-sm font-bold text-[#1A1A1B] uppercase">{ocrResult.creditor}</p></div>}
                {ocrResult?.titleNumber && <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Nº Título</label><p className="text-sm font-bold text-[#1A1A1B] uppercase">{ocrResult.titleNumber}</p></div>}
              </div>
              
              <div className="mt-10 pt-8 border-t border-emerald-100 flex flex-col md:flex-row justify-between items-center gap-6">
                <details className="w-full md:w-auto">
                  <summary className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest cursor-pointer hover:text-emerald-600 transition-colors">Visualizar Log Estrutural (Raw Text)</summary>
                  <pre className="mt-6 p-6 bg-white border border-emerald-100 rounded-2xl text-[10px] text-slate-500 overflow-auto max-h-40 shadow-inner">{ocrResult?.rawText}</pre>
                </details>
                <div className="flex items-center gap-4 bg-white px-6 py-3 rounded-2xl border border-emerald-100 shadow-sm">
                   <p className="text-[10px] font-black text-[#1A1A1B] uppercase tracking-tighter">🚀 Pronto para lançamento?</p>
                   <a href="/passivos" className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline">Sincronizar em Passivos ➡</a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOP 10 CRÍTICOS */}
      <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden">
        <div className="p-10 border-b border-slate-50 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-black text-[#1A1A1B]">📑 Radar de Critics - Top 10 Débitos</h3>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-1">Atenção Prioritária por Risco e Tempo de Atraso</p>
          </div>
          <span className="bg-slate-50 px-6 py-2 rounded-full text-[9px] font-black text-slate-400 uppercase tracking-widest border border-slate-100">Filtro Ativo: Alta Criticidade</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                {['#', 'Identificação', 'Valor Ativo', 'Atraso', 'Status', 'Jurídico', 'Juros', 'Ações'].map(h => (
                  <th key={h} className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {!critData && (
                <tr>
                  <td colSpan={8} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                      <p className="font-black text-[10px] text-slate-400 uppercase tracking-widest">Sincronizando Base de Dados...</p>
                    </div>
                  </td>
                </tr>
              )}
              {critData?.top10.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-8 py-20 text-center font-black text-[11px] text-emerald-600 uppercase tracking-widest">
                    ✨ Excelente! Nenhum passivo crítico identificado.
                  </td>
                </tr>
              )}
              {critData?.top10.map((item, i) => {
                const color = CRIT_COLORS[item.critLevel] || '#94a3b8';
                return (
                  <tr key={item.id} className="hover:bg-slate-50/30 transition-all group">
                    <td className="px-8 py-6">
                      <span className="font-black text-lg" style={{ color }}>{i + 1}</span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-[13px] font-black text-[#1A1A1B] uppercase tracking-tighter mb-1">{item.description}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-black text-slate-400 tracking-widest uppercase">{item.unit || item.payerUnit}</span>
                        {item.protest && <span className="bg-red-50 text-red-600 text-[8px] font-black px-2 py-0.5 rounded uppercase border border-red-100">⚖ Protestado</span>}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-[#1A1A1B] text-md">R$ {item.updatedValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`font-black text-[11px] ${item.daysOverdue > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {item.daysOverdue}D
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest" style={{ background: `${color}15`, color }}>
                        {item.critLevel}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">{(item.legalType || '').replaceAll('_', ' ')}</span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-[11px] font-black text-orange-600">R$ {item.accruedInterest.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </td>
                    <td className="px-8 py-6">
                      <button className="px-4 py-2 bg-white border border-slate-100 rounded-xl text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:bg-[#1A1A1B] group-hover:text-white group-hover:border-[#1A1A1B] transition-all">
                        Detalhar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
