'use client';
import { useState, useEffect, useCallback } from 'react';
import { generatePurchasePDF } from '@/lib/pdfGenerator';

/* ─── tipos ─── */
interface Quote {
  id: string;
  itemId: string;
  supplier: string;
  unitPrice: number;
  shipping: number;
  url?: string;
  status: string;
}
interface Item {
  id: string;
  name: string;
  quantity: number;
  urgency: string;
  destUnit: string;
  notes?: string;
  status: string;
  quotes: Quote[];
}

/* ─── helpers ─── */
const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const total = (q: Quote) => q.unitPrice + q.shipping;

const URGENCY_COLOR: Record<string, string> = { Alta: '#ef4444', Media: '#f97316', Baixa: '#10b981' };
const URGENCY_EMOJI: Record<string, string> = { Alta: '🔴', Media: '🟠', Baixa: '🟢' };
const STATUS_EMOJI: Record<string, string> = { Pendente: '⏳', Comprado: '✅', Cancelado: '❌' };
const UNIT_LABELS: Record<string, string> = {
  Escritorio_A: '🏛 Escritório A', Escritorio_B: '🏢 Escritório B',
  Fazenda: '🌿 Fazenda', Pessoal: '👤 Pessoal',
};

/* ─── formulário de novo item ─── */
const BLANK_ITEM = { name: '', quantity: 1, urgency: 'Media', destUnit: 'Escritorio_A', notes: '' };

/* ─── extração de meta-tags via API de proxy ─── */
async function extractFromUrl(url: string): Promise<{ name?: string; price?: string }> {
  try {
    const res = await fetch(`/api/purchases/extract?url=${encodeURIComponent(url)}`);
    if (res.ok) return await res.json();
  } catch { /* silencioso */ }
  return {};
}

export default function CentralCompras() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showNewItem, setShowNewItem] = useState(false);
  const [newItem, setNewItem] = useState(BLANK_ITEM);
  const [savingItem, setSavingItem] = useState(false);

  const [quoteForm, setQuoteForm] = useState<Record<string, { supplier: string; unitPrice: string; shipping: string; url: string; extracting: boolean }>>({});
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [batchConverting, setBatchConverting] = useState(false);
  const [toast, setToast] = useState('');
  
  // Modos de Edição (Lápis)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemForm, setEditItemForm] = useState<Partial<Item>>({});
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [editQuoteForm, setEditQuoteForm] = useState<Partial<Quote>>({});
  
  // Seleção múltipla para PDF
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/purchases');
    const data = await res.json();
    setItems(data);
    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const handleSaveItem = async () => {
    if (!newItem.name.trim()) return;
    setSavingItem(true);
    await fetch('/api/purchases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newItem) });
    setNewItem(BLANK_ITEM);
    setShowNewItem(false);
    setSavingItem(false);
    reload();
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Remover item e todas as cotações?')) return;
    await fetch(`/api/purchases/${id}`, { method: 'DELETE' });
    reload();
  };

  const handleMarkStatus = async (id: string, status: string) => {
    await fetch(`/api/purchases/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    reload();
  };

  // cotações
  const initQuoteForm = (itemId: string) => {
    if (!quoteForm[itemId]) setQuoteForm(f => ({ ...f, [itemId]: { supplier: '', unitPrice: '', shipping: '0', url: '', extracting: false } }));
  };
  const setQF = (itemId: string, key: string, val: string) => setQuoteForm(f => ({ ...f, [itemId]: { ...f[itemId], [key]: val } }));

  const handleExtractUrl = async (itemId: string) => {
    const url = quoteForm[itemId]?.url;
    if (!url) return;
    setQF(itemId, 'extracting', 'true');
    const data = await extractFromUrl(url);
    setQuoteForm(f => ({
      ...f,
      [itemId]: {
        ...f[itemId],
        extracting: false,
        supplier: data.name ? (f[itemId].supplier || new URL(url).hostname.replace('www.', '')) : f[itemId].supplier,
        unitPrice: data.price || f[itemId].unitPrice,
      }
    }));
  };

  const handleSaveQuote = async (itemId: string) => {
    const qf = quoteForm[itemId];
    if (!qf?.supplier || !qf?.unitPrice) return;
    await fetch(`/api/purchases/${itemId}/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplier: qf.supplier, unitPrice: parseFloat(qf.unitPrice), shipping: parseFloat(qf.shipping || '0'), url: qf.url }),
    });
    setQuoteForm(f => ({ ...f, [itemId]: { supplier: '', unitPrice: '', shipping: '0', url: '', extracting: false } }));
    reload();
  };

  const handleUpdateItem = async (id: string) => {
    if (!editItemForm.name?.trim()) return;
    const { quotes, ...safeData } = editItemForm as any;
    await fetch(`/api/purchases/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(safeData) });
    setEditingItemId(null);
    reload();
  };

  const handleUpdateQuote = async (id: string) => {
    if (!editQuoteForm.supplier?.trim()) return;
    const { itemId, ...safeQuote } = editQuoteForm as any;
    await fetch(`/api/purchases/quotes/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(safeQuote) });
    setEditingQuoteId(null);
    reload();
  };

  const handleDeleteQuote = async (quoteId: string) => {
    await fetch(`/api/purchases/quotes/${quoteId}`, { method: 'DELETE' });
    reload();
  };

  const handleConvert = async (quoteId: string) => {
    if (!confirm('Converter esta cotação em Passivo a Pagar?')) return;
    setConvertingId(quoteId);
    const res = await fetch(`/api/purchases/quotes/${quoteId}/convert`, { method: 'POST' });
    setConvertingId(null);
    if (res.ok) { showToast('✅ Passivo gerado com sucesso!'); reload(); }
    else { showToast('❌ Erro ao gerar passivo. Tente novamente.'); }
  };

  const handleQuoteStatusChange = async (quoteId: string, status: string) => {
    await fetch(`/api/purchases/quotes/${quoteId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    reload();
  };

  const toggleSelect = (id: string) => {
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleGenerateBatchPDF = () => {
    if (selectedItemIds.size === 0) return;
    const selectedItems = items.filter(i => selectedItemIds.has(i.id));
    if (selectedItems.length === 0) return;
    // O destino primário dos itens servirá de unidade principal pro doc
    const u = selectedItems[0]?.destUnit || 'Múltiplas Unidades';
    generatePurchasePDF(selectedItems, UNIT_LABELS[u] || u);
  };

  const handleSelectBestOptionForAll = async () => {
    if (selectedItemIds.size === 0) return;
    const selectedItems = items.filter(i => selectedItemIds.has(i.id));
    showToast('⚡ Auto-selecionando melhores preços...');
    
    const updates = [];
    for (const item of selectedItems) {
      if (item.quotes.length === 0 || item.status !== 'Pendente') continue;
      const sorted = [...item.quotes].sort((a, b) => total(a) - total(b));
      const bestId = sorted[0].id;
      if (sorted[0].status !== 'MelhorOpcao') {
        updates.push(fetch(`/api/purchases/quotes/${bestId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'MelhorOpcao' }) }));
      }
      for (const q of sorted.slice(1)) {
        if (q.status === 'MelhorOpcao') {
          updates.push(fetch(`/api/purchases/quotes/${q.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'EmPesquisa' }) }));
        }
      }
    }
    await Promise.all(updates);
    showToast('✅ Melhores preços marcados nas opções!');
    reload();
  };

  const handleBatchConvert = async () => {
    if (selectedItemIds.size === 0) return;
    const selectedItems = items.filter(i => selectedItemIds.has(i.id));
    
    const quoteIdsToConvert: string[] = [];
    for (const item of selectedItems) {
      if (item.status === 'Pendente') {
        quoteIdsToConvert.push(...item.quotes.filter(q => q.status === 'MelhorOpcao').map(q => q.id));
      }
    }

    if (quoteIdsToConvert.length === 0) {
      showToast('❌ Nenhuma "Melhor Opção" selecionada nos itens.');
      return;
    }

    if (!confirm(`Confirmar e aprovar a importação de ${quoteIdsToConvert.length} cotações para o Passivo?`)) return;
    setBatchConverting(true);
    const res = await fetch('/api/purchases/batch-convert', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ quoteIds: quoteIdsToConvert })
    });
    setBatchConverting(false);
    
    if (res.ok) {
      showToast('✅ Lote de Compras enviado ao Passivo!');
      setSelectedItemIds(new Set());
      reload();
    } else {
      showToast('❌ Falha ao processar o lote.');
    }
  };

  const handleGenerateSinglePDF = (e: React.MouseEvent, item: Item) => {
    e.stopPropagation();
    generatePurchasePDF([item], UNIT_LABELS[item.destUnit] || item.destUnit);
  };

  /* ─── render ─── */
  const pendente = items.filter(i => i.status === 'Pendente');
  const comprado = items.filter(i => i.status !== 'Pendente');

  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Toast */}
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 20, right: 20, zIndex: 999, padding: '14px 20px', borderRadius: 10, background: toast.startsWith('✅') ? 'rgba(16,185,129,0.95)' : 'rgba(239,68,68,0.95)', color: '#fff', fontWeight: 700, fontSize: 14, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 700 }}>🛒 Central de Compras</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Wishlist profissional · Compare preços · Converta em Passivo</p>
        </div>
        <button onClick={() => setShowNewItem(s => !s)} className="btn-primary" style={{ padding: '12px 20px', fontSize: 14 }}>
          {showNewItem ? '✕ Fechar' : '+ Nova Necessidade'}
        </button>
      </div>

      {/* Formulário novo item */}
      {showNewItem && (
        <div className="glass-panel fade-in" style={{ marginBottom: 24, padding: 20, border: '2px solid rgba(59,130,246,0.3)' }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-color)', marginBottom: 14, letterSpacing: 1 }}>📝 NOVO ITEM NECESSÁRIO</p>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Nome do Item *</label>
              <input autoFocus className="input-base" placeholder="Ex: Resma de papel A4" value={newItem.name} onChange={e => setNewItem(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Quantidade</label>
              <input type="number" min={1} className="input-base" value={newItem.quantity} onChange={e => setNewItem(p => ({ ...p, quantity: parseInt(e.target.value) || 1 }))} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Urgência</label>
              <select className="input-base select-base" value={newItem.urgency} onChange={e => setNewItem(p => ({ ...p, urgency: e.target.value }))}>
                <option value="Alta">🔴 Alta</option>
                <option value="Media">🟠 Média</option>
                <option value="Baixa">🟢 Baixa</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Unidade Destino</label>
              <select className="input-base select-base" value={newItem.destUnit} onChange={e => setNewItem(p => ({ ...p, destUnit: e.target.value }))}>
                <option value="Escritorio_A">🏛 Escritório A</option>
                <option value="Escritorio_B">🏢 Escritório B</option>
                <option value="Fazenda">🌿 Fazenda</option>
                <option value="Pessoal">👤 Pessoal</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Observações (opcional)</label>
              <input className="input-base" placeholder="Ex: Precisa ser 75g, não 90g" value={newItem.notes} onChange={e => setNewItem(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <button onClick={handleSaveItem} disabled={savingItem || !newItem.name.trim()} className="btn-primary" style={{ padding: '14px 24px' }}>
              {savingItem ? '⏳' : '✅ Adicionar à Lista'}
            </button>
          </div>
        </div>
      )}

      {/* Stats rápidas e Barra Lote */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'Itens Pendentes', val: pendente.length, color: '#f97316', emoji: '⏳' },
          { label: 'Cotações Mapeadas', val: items.reduce((s, i) => s + i.quotes.length, 0), color: 'var(--accent-color)', emoji: '💰' },
          { label: 'Já Comprados', val: comprado.length, color: '#10b981', emoji: '✅' },
        ].map(s => (
          <div key={s.label} className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 28 }}>{s.emoji}</span>
            <div>
              <p style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.val}</p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {selectedItemIds.size > 0 && (
        <div className="fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.4)', borderRadius: 10, padding: '12px 16px', marginBottom: 24 }}>
          <div>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-color)', display: 'block' }}>{selectedItemIds.size} item(ns) selecionado(s) no lote</span>
            {(() => {
              const selectedItems = items.filter(i => selectedItemIds.has(i.id));
              const bestQuotes = selectedItems.flatMap(i => i.quotes.filter(q => q.status === 'MelhorOpcao'));
              const val = bestQuotes.reduce((acc, q) => acc + total(q) * (selectedItems.find(i=>i.id===q.itemId)?.quantity||1), 0);
              return <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total das melhores opções aprovadas: <strong style={{color:'#fff'}}>{fmt(val)}</strong></span>;
            })()}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button onClick={() => setSelectedItemIds(new Set())} style={{ padding: '8px 14px', borderRadius: 8, background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Limpar</button>
            <button onClick={handleSelectBestOptionForAll} style={{ padding: '8px 16px', fontSize: 13, borderRadius: 8, border: '1px solid rgba(59,130,246,0.5)', background: 'transparent', color: 'var(--accent-color)', cursor: 'pointer', fontWeight: 700 }}>⚡ Auto-Selecionar Menor Preço</button>
            <button onClick={handleGenerateBatchPDF} className="btn-primary" style={{ padding: '8px 16px', fontSize: 13 }}>📄 Relatório PDF</button>
            <button onClick={handleBatchConvert} disabled={batchConverting} style={{ padding: '8px 16px', fontSize: 13, borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', cursor: 'pointer', fontWeight: 700 }}>{batchConverting ? '⏳ ...' : '✅ Confirmar Compra em Lote'}</button>
          </div>
        </div>
      )}

      {/* Lista de Itens */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>⏳ Carregando...</div>
      ) : items.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: 60 }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>🛒</p>
          <p style={{ color: 'var(--text-secondary)' }}>Lista vazia. Adicione o primeiro item necessário!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Pendentes primeiro */}
          {[...pendente, ...comprado].map(item => {
            const isExpanded = expandedId === item.id;
            const sorted = [...item.quotes].sort((a, b) => total(a) - total(b));
            const bestId = sorted[0]?.id;
            const qf = quoteForm[item.id] ?? { supplier: '', unitPrice: '', shipping: '0', url: '', extracting: false };

            return (
              <div key={item.id} className="glass-panel" style={{ overflow: 'hidden', border: item.status === 'Comprado' ? '1px solid rgba(16,185,129,0.3)' : '1px solid var(--card-border)', opacity: item.status === 'Cancelado' ? 0.5 : 1 }}>
                {/* Cabeçalho do item */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', padding: '4px 0' }}
                  onClick={() => { setExpandedId(isExpanded ? null : item.id); initQuoteForm(item.id); }}>
                  
                  {item.status === 'Pendente' && (
                    <input type="checkbox" style={{ width: 18, height: 18, cursor: 'pointer' }} 
                           checked={selectedItemIds.has(item.id)} 
                           onChange={(e) => { e.stopPropagation(); toggleSelect(item.id); }} 
                           onClick={e => e.stopPropagation()} />
                  )}

                  <span style={{ fontSize: 20 }}>{STATUS_EMOJI[item.status] ?? '📦'}</span>
                  <div style={{ flex: 1 }}>
                    {editingItemId === item.id ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                        <input className="input-base" style={{ padding: '4px 8px', fontSize: 13 }} value={editItemForm.name} onChange={e => setEditItemForm({...editItemForm, name: e.target.value})} onClick={e=>e.stopPropagation()} />
                        <input type="number" className="input-base" style={{ padding: '4px 8px', fontSize: 13, width: 60 }} value={editItemForm.quantity} onChange={e => setEditItemForm({...editItemForm, quantity: parseInt(e.target.value)||1})} onClick={e=>e.stopPropagation()} />
                        <select className="input-base select-base" style={{ padding: '4px 8px', fontSize: 13 }} value={editItemForm.urgency} onChange={e => setEditItemForm({...editItemForm, urgency: e.target.value})} onClick={e=>e.stopPropagation()}>
                          <option value="Alta">Alta</option>
                          <option value="Media">Media</option>
                          <option value="Baixa">Baixa</option>
                        </select>
                        <button onClick={e => { e.stopPropagation(); handleUpdateItem(item.id); }} style={{ padding: '4px 10px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Salvar</button>
                        <button onClick={e => { e.stopPropagation(); setEditingItemId(null); }} style={{ padding: '4px 10px', background: 'transparent', color: 'var(--text-secondary)', border: 'none', cursor: 'pointer' }}>Cancel</button>
                      </div>
                    ) : (
                      <>
                        <p style={{ fontWeight: 700, fontSize: 16 }}>{item.name}</p>
                        <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: 11, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                          <span>Qtd: <strong style={{ color: '#fff' }}>{item.quantity}</strong></span>
                          <span style={{ color: URGENCY_COLOR[item.urgency] }}>{URGENCY_EMOJI[item.urgency]} {item.urgency}</span>
                          <span>{UNIT_LABELS[item.destUnit]}</span>
                          <span>{item.quotes.length} cotação(ões)</span>
                          {item.notes && <span>📋 {item.notes}</span>}
                        </div>
                      </>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={(e) => handleGenerateSinglePDF(e, item)}
                      title="Exportar Comparativo para Aprovação"
                      style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                      📄 Gerar PDF
                    </button>
                    {item.status === 'Pendente' && !editingItemId && (
                      <button onClick={e => { e.stopPropagation(); setEditItemForm(item); setEditingItemId(item.id); }}
                        style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(59,130,246,0.4)', background: 'transparent', color: 'var(--accent-color)', cursor: 'pointer', fontSize: 11 }}>
                        ✏️
                      </button>
                    )}
                    {item.status === 'Pendente' && (
                      <button onClick={e => { e.stopPropagation(); handleMarkStatus(item.id, 'Cancelado'); }}
                        style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.4)', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: 11 }}>
                        Cancelar
                      </button>
                    )}
                    <button onClick={e => { e.stopPropagation(); handleDeleteItem(item.id); }}
                      style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 11 }}>
                      🗑
                    </button>
                    <span style={{ fontSize: 18, color: 'var(--text-secondary)', padding: '0 4px' }}>{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* Cotações expandidas */}
                {isExpanded && (
                  <div className="fade-in" style={{ borderTop: '1px solid var(--card-border)', paddingTop: 20, marginTop: 12 }}>
                    {/* Cards de cotação - comparação lado a lado */}
                    {sorted.length > 0 && (
                      <div style={{ overflowX: 'auto', marginBottom: 20 }}>
                        <div style={{ display: 'flex', gap: 12, minWidth: 'max-content' }}>
                          {sorted.map((q, idx) => {
                            const isBest = q.id === bestId;
                            const totalVal = total(q);
                            return (
                              <div key={q.id} style={{
                                minWidth: 260, padding: 16, borderRadius: 12,
                                border: `2px solid ${isBest ? 'rgba(16,185,129,0.7)' : 'var(--card-border)'}`,
                                background: isBest ? 'rgba(16,185,129,0.07)' : 'rgba(255,255,255,0.03)',
                                position: 'relative', flexShrink: 0,
                              }}>
                                {isBest && <span style={{ position: 'absolute', top: -10, left: 12, background: '#10b981', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 99, letterSpacing: 1 }}>✓ MELHOR PREÇO</span>}
                                {idx === 0 && !isBest && <span style={{ position: 'absolute', top: -10, left: 12, background: 'var(--accent-color)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 99, letterSpacing: 1 }}>⭐ TOP</span>}

                                {editingQuoteId === q.id ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                                    <input className="input-base" style={{ padding: '6px', fontSize: 12 }} value={editQuoteForm.supplier} onChange={e => setEditQuoteForm({...editQuoteForm, supplier: e.target.value})} placeholder="Fornecedor" />
                                    <div style={{ display: 'flex', gap: 8 }}>
                                      <input type="number" className="input-base" style={{ padding: '6px', fontSize: 12, flex: 1 }} value={editQuoteForm.unitPrice} onChange={e => setEditQuoteForm({...editQuoteForm, unitPrice: parseFloat(e.target.value)})} placeholder="Preço" />
                                      <input type="number" className="input-base" style={{ padding: '6px', fontSize: 12, flex: 1 }} value={editQuoteForm.shipping} onChange={e => setEditQuoteForm({...editQuoteForm, shipping: parseFloat(e.target.value)})} placeholder="Frete" />
                                    </div>
                                    <input className="input-base" style={{ padding: '6px', fontSize: 12 }} value={editQuoteForm.url||''} onChange={e => setEditQuoteForm({...editQuoteForm, url: e.target.value})} placeholder="URL do Link" />
                                    <div style={{ display: 'flex', gap: 6 }}>
                                      <button onClick={() => handleUpdateQuote(q.id)} style={{ flex: 1, padding: '6px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Salvar</button>
                                      <button onClick={() => setEditingQuoteId(null)} style={{ flex: 1, padding: '6px', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Cancelar</button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                                      <div>
                                        <p style={{ fontWeight: 700, fontSize: 15 }}>{q.supplier}</p>
                                        <select value={q.status}
                                          onChange={e => { e.stopPropagation(); handleQuoteStatusChange(q.id, e.target.value); }}
                                          style={{ marginTop: 4, fontSize: 10, padding: '2px 6px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)', color: q.status === 'Comprado' ? '#10b981' : q.status === 'MelhorOpcao' ? '#f97316' : 'var(--text-secondary)', cursor: 'pointer' }}>
                                          <option value="EmPesquisa">Em Pesquisa</option>
                                          <option value="MelhorOpcao">Melhor Opção</option>
                                          <option value="Comprado">Comprado</option>
                                        </select>
                                      </div>
                                      <div style={{ display: 'flex', gap: 4 }}>
                                        <button onClick={() => { setEditQuoteForm(q); setEditingQuoteId(q.id); }}
                                          title="Editar Preços e Fornecedor"
                                          style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: 'transparent', color: 'var(--accent-color)', cursor: 'pointer', fontSize: 14 }}>✏️</button>
                                        <button onClick={() => { if(confirm('Excluir cotação?')) handleDeleteQuote(q.id); }}
                                          title="Apagar Cotação"
                                          style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: 'transparent', color: 'rgba(239,68,68,0.8)', cursor: 'pointer', fontSize: 14 }}>🗑</button>
                                      </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                                      <div style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)' }}>
                                        <p style={{ fontSize: 10, color: 'var(--text-secondary)' }}>Preço Unit.</p>
                                        <p style={{ fontWeight: 700, fontSize: 14 }}>{fmt(q.unitPrice)}</p>
                                      </div>
                                      <div style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)' }}>
                                        <p style={{ fontSize: 10, color: 'var(--text-secondary)' }}>Frete</p>
                                        <p style={{ fontWeight: 700, fontSize: 14 }}>{q.shipping > 0 ? fmt(q.shipping) : <span style={{ color: '#10b981' }}>Grátis</span>}</p>
                                      </div>
                                    </div>

                                    <div style={{ padding: '10px 12px', borderRadius: 8, background: isBest ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)', marginBottom: 12 }}>
                                      <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total por unidade</p>
                                      <p style={{ fontWeight: 800, fontSize: 18, color: isBest ? '#10b981' : '#fff' }}>{fmt(totalVal)}</p>
                                      <p style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>× {item.quantity} = <strong style={{ color: '#fff' }}>{fmt(totalVal * item.quantity)}</strong></p>
                                    </div>

                                    {q.url && (
                                      <a href={q.url} target="_blank" rel="noopener noreferrer"
                                        style={{ display: 'block', textAlign: 'center', padding: '6px', borderRadius: 6, border: '1px solid var(--card-border)', color: 'var(--accent-color)', fontSize: 11, textDecoration: 'none', marginBottom: 8 }}>
                                        🔗 Ver Produto
                                      </a>
                                    )}
                                  </>
                                )}

                                {item.status === 'Pendente' && (
                                  <button onClick={() => handleConvert(q.id)} disabled={convertingId === q.id}
                                    style={{ width: '100%', padding: '10px 0', borderRadius: 8, border: 'none', background: isBest ? 'linear-gradient(135deg,#059669,#10b981)' : 'rgba(59,130,246,0.2)', color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: 12 }}>
                                    {convertingId === q.id ? '⏳ Convertendo...' : (isBest ? '✅ Aprovar e Converter' : '💸 Converter em Passivo')}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Formulário de nova cotação */}
                    {item.status === 'Pendente' && (
                      <div style={{ padding: 16, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.15)' }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12 }}>➕ ADICIONAR COTAÇÃO</p>

                        {/* Extrator de URL */}
                        <div style={{ marginBottom: 12 }}>
                          <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>🔗 Link do Produto (Amazon, Mercado Livre, etc.)</label>
                          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                            <input className="input-base" placeholder="Cole o link e extraia os dados automaticamente..." value={qf.url}
                              onChange={e => setQF(item.id, 'url', e.target.value)} style={{ flex: 1 }} />
                            <button onClick={() => handleExtractUrl(item.id)} disabled={!qf.url || qf.extracting}
                              title="Extrair nome e preço do link"
                              style={{ padding: '0 14px', borderRadius: 8, border: '1px solid rgba(59,130,246,0.4)', background: 'rgba(59,130,246,0.15)', color: 'var(--accent-color)', cursor: 'pointer', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                              {qf.extracting ? '⏳' : '🔍 Extrair'}
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
                          <div>
                            <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Fornecedor / Loja *</label>
                            <input className="input-base" placeholder="Amazon, ML, Loja X..." value={qf.supplier}
                              onChange={e => setQF(item.id, 'supplier', e.target.value)} />
                          </div>
                          <div>
                            <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Preço Unit. (R$) *</label>
                            <input type="number" step="0.01" min="0" className="input-base" placeholder="0,00" value={qf.unitPrice}
                              onChange={e => setQF(item.id, 'unitPrice', e.target.value)} />
                          </div>
                          <div>
                            <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Frete (R$)</label>
                            <input type="number" step="0.01" min="0" className="input-base" placeholder="0,00" value={qf.shipping}
                              onChange={e => setQF(item.id, 'shipping', e.target.value)} />
                          </div>
                        </div>

                        <button onClick={() => handleSaveQuote(item.id)} disabled={!qf.supplier || !qf.unitPrice}
                          className="btn-primary" style={{ padding: '10px 20px', fontSize: 13 }}>
                          ✅ Salvar Cotação
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
