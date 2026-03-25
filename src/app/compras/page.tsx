'use client';
import { useState, useEffect, useCallback } from 'react';
import { generatePurchasePDF, generateRoutinePDF } from '@/lib/pdfGenerator';
import ConfirmationModal from '@/components/ConfirmationModal';
import { cn } from '@/lib/utils';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Search, 
  ShoppingCart, 
  CheckCircle2, 
  X, 
  ChevronDown, 
  ExternalLink, 
  Zap, 
  Package, 
  Clock, 
  ClipboardList,
  FileText,
  AlertCircle,
  Building2,
  User as UserIcon,
  TreePine,
  Ban
} from 'lucide-react';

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
  type: string; // 'TECNICA' | 'ROTINA'
  unit: string;
  groupId?: string;
  groupName?: string;
  quotes: Quote[];
}

/* ─── helpers ─── */
const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const total = (q: Quote) => q.unitPrice + q.shipping;

const URGENCY_COLOR: Record<string, string> = { Alta: 'text-red-400', Media: 'text-amber-400', Baixa: 'text-emerald-400' };
const URGENCY_ICON: Record<string, any> = { Alta: AlertCircle, Media: Clock, Baixa: CheckCircle2 };

const UNIT_LABELS: Record<string, { label: string; icon: any }> = {
  Escritorio_A: { label: 'Escritório A', icon: Building2 },
  Escritorio_B: { label: 'Escritório B', icon: Building2 },
  Fazenda: { label: 'Fazenda', icon: TreePine },
  Pessoal: { label: 'Pessoal', icon: UserIcon },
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
  const [activeTab, setActiveTab] = useState<'TECNICA' | 'ROTINA'>('TECNICA');
  const [purchaseType, setPurchaseType] = useState<'TECNICA' | 'ROTINA'>('TECNICA');
  const [routineBatchValue, setRoutineBatchValue] = useState('');
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [routineRows, setRoutineRows] = useState([{ name: '', quantity: 1, unit: 'un', notes: '' }]);
  const [routineListName, setRoutineListName] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void; isDanger?: boolean }>({ open: false, title: '', message: '', onConfirm: () => {} });
  
  // Modos de Edição (Lápis)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemForm, setEditItemForm] = useState<Partial<Item>>({});
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [editQuoteForm, setEditQuoteForm] = useState<Partial<Quote>>({});
  
  // Edição de Grupos
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  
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
    try {
      if (purchaseType === 'TECNICA') {
        if (!newItem.name.trim()) return;
        setSavingItem(true);
        const res = await fetch('/api/purchases', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify({ ...newItem, type: 'TECNICA' }) 
        });
        if (!res.ok) throw new Error();
      } else {
        const validRows = routineRows.filter(r => r.name.trim());
        if (validRows.length === 0) return;
        setSavingItem(true);
        const res = await fetch('/api/purchases', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(validRows.map(r => ({ 
            ...r, 
            destUnit: newItem.destUnit, 
            urgency: newItem.urgency,
            groupName: routineListName || null
          }))) 
        });
        if (!res.ok) throw new Error();
        setRoutineRows([{ name: '', quantity: 1, unit: 'un', notes: '' }]);
        setRoutineListName('');
      }
      
      setNewItem(BLANK_ITEM);
      setShowNewItem(false);
      showToast('✅ Itens salvos com sucesso!');
    } catch {
      showToast('❌ Erro ao salvar. Verifique os campos ou tente novamente.');
    } finally {
      setSavingItem(false);
      setActiveTab(purchaseType);
      reload();
    }
  };

  const addRoutineRow = () => setRoutineRows([...routineRows, { name: '', quantity: 1, unit: 'un', notes: '' }]);
  const removeRoutineRow = (idx: number) => {
    if (routineRows.length > 1) setRoutineRows(routineRows.filter((_, i) => i !== idx));
    else setRoutineRows([{ name: '', quantity: 1, unit: 'un', notes: '' }]);
  };
  const updateRoutineRow = (idx: number, field: string, val: any) => {
    const next = [...routineRows];
    (next[idx] as any)[field] = val;
    setRoutineRows(next);
  };

  const handleDeleteItem = (id: string) => {
    setModal({
      open: true,
      isDanger: true,
      title: 'Remover Item?',
      message: 'Tem certeza que deseja remover este item e todas as suas cotações?',
      onConfirm: async () => {
        await fetch(`/api/purchases/${id}`, { method: 'DELETE' });
        setModal({ ...modal, open: false });
        reload();
      }
    });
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

  const handleDeleteQuote = (quoteId: string) => {
    setModal({
      open: true,
      isDanger: true,
      title: 'Remover Cotação?',
      message: 'Tem certeza que deseja remover esta cotação permanentemente?',
      onConfirm: async () => {
        await fetch(`/api/purchases/quotes/${quoteId}`, { method: 'DELETE' });
        setModal({ ...modal, open: false });
        reload();
      }
    });
  };

  const handleUpdateGroupName = async (groupId: string) => {
    if (!editGroupName.trim()) return;
    await fetch(`/api/purchases/groups/${groupId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupName: editGroupName })
    });
    setEditingGroupId(null);
    reload();
  };

  const handleDeleteGroup = (groupId: string, groupName: string) => {
    setModal({
      open: true,
      isDanger: true,
      title: 'Excluir Lista Completa?',
      message: `Tem certeza que deseja apagar a lista "${groupName}" e todos os seus itens?`,
      onConfirm: async () => {
        await fetch(`/api/purchases/groups/${groupId}`, { method: 'DELETE' });
        setModal({ ...modal, open: false });
        reload();
      }
    });
  };

  const handleConvert = (quoteId: string) => {
    setModal({
      open: true,
      title: 'Converter em Passivo?',
      message: 'Deseja transformar esta cotação em um Passivo a Pagar oficial no sistema?',
      onConfirm: async () => {
        setConvertingId(quoteId);
        const res = await fetch(`/api/purchases/quotes/${quoteId}/convert`, { method: 'POST' });
        setConvertingId(null);
        setModal({ ...modal, open: false });
        if (res.ok) { showToast('✅ Passivo gerado com sucesso!'); reload(); }
        else { showToast('❌ Erro ao gerar passivo. Tente novamente.'); }
      }
    });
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
    const u = selectedItems[0]?.destUnit || 'Escritorio_A';
    generatePurchasePDF(selectedItems, UNIT_LABELS[u]?.label || u);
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

    if (!quoteIdsToConvert.length) {
      showToast('❌ Nenhuma "Melhor Opção" selecionada nos itens.');
      return;
    }

    setModal({
      open: true,
      title: 'Confirmar Lote de Compras?',
      message: `Deseja aprovar e importar ${quoteIdsToConvert.length} cotações como novos Passivos?`,
      onConfirm: async () => {
        setBatchConverting(true);
        const res = await fetch('/api/purchases/batch-convert', {
          method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ quoteIds: quoteIdsToConvert })
        });
        setBatchConverting(false);
        setModal({ ...modal, open: false });
        
        if (res.ok) {
          showToast('✅ Lote de Compras enviado ao Passivo!');
          setSelectedItemIds(new Set());
          reload();
        } else {
          showToast('❌ Falha ao processar o lote.');
        }
      }
    });
  };

  const handleGenerateSinglePDF = (e: React.MouseEvent, item: Item) => {
    e.stopPropagation();
    const unitLabel = UNIT_LABELS[item.destUnit]?.label || item.destUnit;
    if (item.type === 'ROTINA') {
      generateRoutinePDF([item], unitLabel);
    } else {
      generatePurchasePDF([item], unitLabel);
    }
  };

  const handleRoutineBatchConfirm = async () => {
    if (selectedItemIds.size === 0 || !routineBatchValue) return;
    setBatchConverting(true);
    
    // Pegar unidade do primeiro item selecionado
    const firstId = Array.from(selectedItemIds)[0];
    const unitKey = items.find(i => i.id === firstId)?.destUnit || 'Escritorio_A';

    const res = await fetch('/api/purchases/routine-confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemIds: Array.from(selectedItemIds),
        totalValue: routineBatchValue,
        unitKey
      }),
    });
    
    setBatchConverting(false);
    setShowRoutineModal(false);
    setRoutineBatchValue('');
    
    if (res.ok) {
      showToast('✅ Compra de rotina concluída e enviada ao Passivo!');
      setSelectedItemIds(new Set());
      reload();
    } else {
      showToast('❌ Erro ao confirmar compra.');
    }
  };

  const handleGenerateRoutineSelectionPDF = () => {
    if (selectedItemIds.size === 0) return;
    const selected = items.filter(i => selectedItemIds.has(i.id));
    const unitKey = selected[0]?.destUnit || 'Escritorio_A';
    generateRoutinePDF(selected, UNIT_LABELS[unitKey]?.label || unitKey);
  };

  /* ─── render ─── */
  const pendente = items.filter(i => i.status === 'Pendente');
  const comprado = items.filter(i => i.status !== 'Pendente');

  return (
    <div className="fade-in px-4 pb-20 text-white" style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Toast */}
      {toast && (
        <div className="fade-in animate-in slide-in-from-top-4" style={{ position: 'fixed', top: 20, right: 20, zIndex: 999, padding: '14px 20px', borderRadius: 10, background: toast.startsWith('✅') ? 'rgba(16,185,129,0.95)' : 'rgba(239,68,68,0.95)', color: '#fff', fontWeight: 700, fontSize: 14, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-end mb-10">
        <div>
          <h2 className="title-hc flex items-center gap-2"><ShoppingCart size={24} className="text-yellow-500" /> Central de Compras</h2>
          <p className="data-hc mt-1 lowercase text-slate-500">Wishlist profissional · Cotações · Lote de Passivos</p>
        </div>
        <button 
          onClick={() => setShowNewItem(s => !s)} 
          className={cn("btn-hc-md transition-all duration-300", showNewItem ? "bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20" : "bg-yellow-500 hover:bg-yellow-600 text-white shadow-xl shadow-yellow-500/20 px-6")}
        >
          {showNewItem ? <><X size={16} /> Fechar</> : <><Plus size={16} /> Nova Necessidade</>}
        </button>
      </div>

      {/* Formulário novo item */}
      {showNewItem && (
        <div className="card-hc !p-10 border-white/10 mb-12 relative overflow-hidden group glow-warning">
          <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110 opacity-30"></div>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-10 relative z-10">
            <div>
              <h3 className="subtitle-hc uppercase italic text-yellow-500 flex items-center gap-3 text-lg font-black tracking-tight"><Package size={20} /> O que você precisa hoje?</h3>
              <p className="data-hc mt-2 text-slate-500">Selecione o tipo de compra para iniciar</p>
            </div>
            <div className="flex bg-white/5 p-1.5 rounded-xl border border-white/10 backdrop-blur-md">
              <button onClick={() => setPurchaseType('TECNICA')} className={cn("flex items-center gap-2 px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all", purchaseType === 'TECNICA' ? "bg-white/10 text-yellow-500 shadow-lg" : "text-slate-500 hover:text-slate-300")}><Search size={14} /> Cotação Técnica</button>
              <button onClick={() => setPurchaseType('ROTINA')} className={cn("flex items-center gap-2 px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all", purchaseType === 'ROTINA' ? "bg-white/10 text-yellow-500 shadow-lg" : "text-slate-500 hover:text-slate-300")}><ClipboardList size={14} /> Lista (Rotina)</button>
            </div>
          </div>
          
          {purchaseType === 'TECNICA' ? (
            <div className="space-y-8 relative z-10">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="data-hc ml-1">Nome do Item</label>
                  <input autoFocus className="input-hc h-11 text-sm font-bold" placeholder="Ex: MacBook Pro M3 Max" value={newItem.name} onChange={e => setNewItem(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc ml-1">Qtd</label>
                  <input type="number" min={1} className="input-hc h-11 text-sm font-black text-center" value={newItem.quantity} onChange={e => setNewItem(p => ({ ...p, quantity: parseInt(e.target.value) || 1 }))} />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc ml-1">Urgência</label>
                  <select className="input-hc h-11 text-sm font-bold appearance-none cursor-pointer" value={newItem.urgency} onChange={e => setNewItem(p => ({ ...p, urgency: e.target.value }))}>
                    <option value="Alta">🔴 Alta</option>
                    <option value="Media">🟠 Média</option>
                    <option value="Baixa">🟢 Baixa</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
                <div className="md:col-span-1 space-y-1.5">
                  <label className="data-hc ml-1">Unidade</label>
                  <select className="input-hc h-11 text-[10px] font-black uppercase appearance-none cursor-pointer" value={newItem.destUnit} onChange={e => setNewItem(p => ({ ...p, destUnit: e.target.value }))}>
                    <option value="Escritorio_A">🏛 Escritório A</option>
                    <option value="Escritorio_B">🏢 Escritório B</option>
                    <option value="Fazenda">🌿 Fazenda</option>
                    <option value="Pessoal">👤 Pessoal</option>
                  </select>
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="data-hc ml-1">Especificações Técnicas</label>
                  <input className="input-hc h-11 text-sm font-medium" placeholder="Ex: M3 Max, 64GB RAM, 1TB SSD..." value={newItem.notes} onChange={e => setNewItem(p => ({ ...p, notes: e.target.value }))} />
                </div>
                <button onClick={handleSaveItem} disabled={savingItem || !newItem.name.trim()} className="btn-hc-md bg-yellow-600 hover:bg-yellow-700 text-white shadow-xl shadow-yellow-600/20">
                  {savingItem ? '⏳ Salvando...' : '💾 Salvar Pesquisa'}
                </button>
              </div>
            </div>
          ) : (
            <div className="fade-in space-y-8 relative z-10">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <label className="data-hc ml-1">Unidade Destino</label>
                  <select className="input-hc h-11 text-[10px] font-black uppercase appearance-none cursor-pointer" value={newItem.destUnit} onChange={e => setNewItem(p => ({ ...p, destUnit: e.target.value }))}>
                    <option value="Escritorio_A">🏛 Escritório A</option>
                    <option value="Escritorio_B">🏢 Escritório B</option>
                    <option value="Fazenda">🌿 Fazenda</option>
                    <option value="Pessoal">👤 Pessoal</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc ml-1">Urgência</label>
                  <select className="input-hc h-11 text-sm font-bold appearance-none cursor-pointer" value={newItem.urgency} onChange={e => setNewItem(p => ({ ...p, urgency: e.target.value }))}>
                    <option value="Alta">🔴 Alta</option>
                    <option value="Media">🟠 Média</option>
                    <option value="Baixa">🟢 Baixa</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc ml-1 text-yellow-500">Identificação da Lista</label>
                  <input className="input-hc h-11 text-sm font-black text-yellow-500 placeholder:text-yellow-900/40" placeholder="Ex: Mercado Mensal..." value={routineListName} onChange={e => setRoutineListName(e.target.value)} />
                </div>
              </div>

              <div className="bg-white/5 rounded-2xl p-6 border border-white/5 shadow-inner">
                <div className="grid grid-cols-[2fr_80px_100px_2fr_50px] gap-4 mb-4 pb-4 border-b border-white/5 text-xs font-semibold text-slate-500 uppercase tracking-widest ml-2">
                  <span>Item</span>
                  <span className="text-center">Qtd</span>
                  <span className="text-center">Un</span>
                  <span>Notas / Obs</span>
                  <span></span>
                </div>
                
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                  {routineRows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-[2fr_80px_100px_2fr_50px] gap-4 items-center fade-in bg-white/5 p-2 rounded-xl border border-white/5 shadow-sm transition-all hover:border-yellow-500/30">
                      <input autoFocus={idx === routineRows.length - 1 && routineRows.length > 1} className="w-full bg-transparent px-3 py-1.5 text-sm font-bold outline-none text-white placeholder:text-slate-600" placeholder="Nome do item..." value={row.name} onChange={e => updateRoutineRow(idx, 'name', e.target.value)} />
                      <input type="number" className="w-full bg-white/5 px-2 py-1.5 text-sm font-black text-center rounded-lg outline-none text-white border border-white/5" value={row.quantity} onChange={e => updateRoutineRow(idx, 'quantity', parseInt(e.target.value) || 1)} />
                      <select className="w-full bg-white/5 px-2 py-1.5 text-[10px] font-black text-center rounded-lg outline-none uppercase appearance-none text-white border border-white/5" value={row.unit} onChange={e => updateRoutineRow(idx, 'unit', e.target.value)}>
                        <option value="un">un</option>
                        <option value="kg">kg</option>
                        <option value="cx">cx</option>
                        <option value="lt">lt</option>
                        <option value="pt">pct</option>
                      </select>
                      <input className="w-full bg-transparent px-3 py-1.5 text-xs text-slate-500 outline-none placeholder:text-slate-700" placeholder="Marca, detalhe..." value={row.notes} onChange={e => updateRoutineRow(idx, 'notes', e.target.value)} />
                      <button onClick={() => removeRoutineRow(idx)} className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-red-500/10 text-red-900/40 hover:text-red-500 transition-all">🗑</button>
                    </div>
                  ))}
                </div>

                <button onClick={addRoutineRow} className="w-full py-3 mt-4 rounded-xl border-2 border-dashed border-white/5 text-slate-500 hover:border-yellow-500/50 hover:text-yellow-500 hover:bg-white/5 text-[10px] font-black transition-all uppercase tracking-widest bg-white/5">
                  + Adicionar novo item à lista
                </button>
              </div>

              <div className="flex justify-end pt-4 border-t border-white/5">
                <button onClick={handleSaveItem} disabled={savingItem || routineRows.filter(r=>r.name.trim()).length === 0} className="btn-hc-md bg-yellow-600 hover:bg-yellow-700 text-white shadow-xl shadow-yellow-600/20 px-12">
                  {savingItem ? '⏳ Salvando...' : '🚀 Finalizar e Salvar Lista'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Abas de Navegação */}
      <div className="flex gap-10 border-b border-white/5 mb-10 overflow-x-auto">
        <button 
          onClick={() => { setActiveTab('TECNICA'); setSelectedItemIds(new Set()); }}
          className={cn("pb-5 text-sm font-black transition-all relative px-2 whitespace-nowrap tracking-wide", activeTab === 'TECNICA' ? "text-yellow-500" : "text-slate-500 hover:text-slate-300")}>
          🔬 PESQUISAS DE PREÇO ({pendente.filter(i=>i.type==='TECNICA').length})
          {activeTab === 'TECNICA' && <div className="absolute bottom-0 left-0 w-full h-1 bg-yellow-600 rounded-full" />}
        </button>
        <button 
          onClick={() => { setActiveTab('ROTINA'); setSelectedItemIds(new Set()); }}
          className={cn("pb-5 text-sm font-black transition-all relative px-2 whitespace-nowrap tracking-wide", activeTab === 'ROTINA' ? "text-yellow-500" : "text-slate-500 hover:text-slate-300")}>
          🛒 LISTA DE NECESSIDADES ({pendente.filter(i=>i.type==='ROTINA').length})
          {activeTab === 'ROTINA' && <div className="absolute bottom-0 left-0 w-full h-1 bg-yellow-600 rounded-full" />}
        </button>
      </div>

      {/* Stats rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
        {[
          { label: 'Itens Pendentes', val: pendente.length, color: 'text-orange-400', bg: 'bg-[#111827]', iconBg: 'bg-orange-950/20', emoji: '⏳', glow: 'glow-warning' },
          { label: 'Cotações Mapeadas', val: items.reduce((s, i) => s + i.quotes.length, 0), color: 'text-blue-400', bg: 'bg-[#111827]', iconBg: 'bg-blue-950/20', emoji: '💰', glow: 'glow-info' },
          { label: 'Já Comprados', val: comprado.length, color: 'text-emerald-400', bg: 'bg-[#111827]', iconBg: 'bg-emerald-950/20', emoji: '✅', glow: 'glow-success' },
        ].map(s => (
          <div key={s.label} className={cn("card-hc p-8 flex items-center gap-6 transition-all hover:translate-y-[-4px]", s.glow)}>
            <div className={cn("w-16 h-16 rounded-xl shadow-lg flex items-center justify-center text-3xl", s.iconBg)}>{s.emoji}</div>
            <div>
              <p className={cn("text-3xl font-black leading-none mb-2 tracking-tighter", s.color)}>{s.val}</p>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {selectedItemIds.size > 0 && (
        <div className="bg-[#1A1A1B] text-white rounded-xl p-10 mb-12 shadow-2xl shadow-slate-900/60 fade-in flex flex-col md:flex-row justify-between items-center gap-10 border border-white/10 relative overflow-hidden group">
          {/* Animated Background Accent */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/10 rounded-full -mr-32 -mt-32 transition-transform group-hover:scale-110"></div>
          
          <div className="flex items-center gap-5 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-yellow-500 flex items-center justify-center text-2xl shadow-lg shadow-yellow-500/20">🛒</div>
            <div>
              <p className="text-yellow-400 font-black text-[9px] uppercase tracking-widest mb-1">{selectedItemIds.size} Selecionado(s)</p>
              {activeTab === 'TECNICA' ? (() => {
                const selectedItems = items.filter(i => selectedItemIds.has(i.id));
                const bestQuotes = selectedItems.flatMap(i => i.quotes.filter(q => q.status === 'MelhorOpcao'));
                const val = bestQuotes.reduce((acc, q) => acc + total(q) * (selectedItems.find(i=>i.id===q.itemId)?.quantity||1), 0);
                return <p className="text-white text-lg font-black tracking-tight">{fmt(val)} <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest ml-1">Total Estimado</span></p>;
              })() : (
                <p className="text-white text-sm font-black uppercase tracking-tight italic">Operações em Lote</p>
              )}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap justify-center relative z-10">
            <button onClick={() => setSelectedItemIds(new Set())} className="px-4 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-white/60 text-[10px] font-black transition-all uppercase tracking-widest">Limpar</button>
            {activeTab === 'TECNICA' ? (
              <>
                <button onClick={handleSelectBestOptionForAll} className="px-4 py-2.5 rounded-xl border border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/10 text-[10px] font-black transition-all uppercase tracking-widest">⚡ Menor Preço</button>
                <button onClick={handleGenerateBatchPDF} className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10px] font-black transition-all uppercase tracking-widest">📄 Relatório</button>
                <button onClick={handleBatchConvert} disabled={batchConverting} className="btn-hc-md bg-yellow-500 hover:bg-yellow-600 text-white px-6">
                  {batchConverting ? '⏳ ...' : '✅ Confirmar Lote'}
                </button>
              </>
            ) : (
              <>
                <button onClick={handleGenerateRoutineSelectionPDF} className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10px] font-black transition-all uppercase tracking-widest">📄 PDF Lista</button>
                <button onClick={() => setShowRoutineModal(true)} className="btn-hc-md bg-yellow-500 hover:bg-yellow-600 text-white px-6">✅ Marcar Comprados</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Lista de Itens */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-12 h-12 border-4 border-yellow-500/20 border-t-yellow-500 rounded-full animate-spin" />
          <p className="text-slate-400 font-bold animate-pulse">Sincronizando com a base de dados...</p>
        </div>
      ) : items.filter(i => i.type === activeTab).length === 0 ? (
        <div className="card-hc border-dashed border-white/10 py-24 flex flex-col items-center justify-center text-center bg-transparent">
          <div className="w-24 h-24 rounded-xl bg-white/5 flex items-center justify-center text-6xl mb-8 shadow-inner border border-white/5">
            {activeTab === 'TECNICA' ? '🔬' : '🛒'}
          </div>
          <h3 className="text-2xl font-black text-white mb-3 tracking-tight">Nada por aqui ainda</h3>
          <p className="text-slate-500 max-w-xs mx-auto font-medium text-sm">
            Nenhum item em <strong>{activeTab === 'TECNICA' ? 'Pesquisas' : 'Rotina'}</strong> foi encontrado na sua conta.
          </p>
        </div>
      ) : activeTab === 'ROTINA' ? (
        <div className="space-y-12">
          {(() => {
            const routineItems = items.filter(i => i.type === 'ROTINA');
            const groupsMap: Record<string, { id: string; name: string; items: Item[] }> = {};
            
            routineItems.forEach(item => {
              const gId = item.groupId || 'AVULSO';
              if (!groupsMap[gId]) {
                groupsMap[gId] = { id: gId, name: item.groupName || 'Itens Avulsos', items: [] };
              }
              groupsMap[gId].items.push(item);
            });

            return Object.values(groupsMap).map(group => (
              <div key={group.id} className="card-hc !p-0 border-white/5 overflow-hidden fade-in shadow-sm">
                {/* Header do Grupo */}
                <div className="bg-white/5 px-8 py-5 border-b border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-white/5 shadow-sm flex items-center justify-center text-xl border border-white/5 text-yellow-500">
                      <ClipboardList size={20} />
                    </div>
                    <div className="flex-1">
                      {editingGroupId === group.id ? (
                        <div className="flex gap-2">
                          <input autoFocus className="w-full h-9 px-3 bg-[#0B0E14] border border-yellow-500/30 rounded-lg outline-none text-sm font-bold text-white" value={editGroupName} onChange={e => setEditGroupName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleUpdateGroupName(group.id)} />
                          <button onClick={() => handleUpdateGroupName(group.id)} className="bg-emerald-600 text-white w-9 h-9 rounded-lg hover:bg-emerald-700 transition-all flex items-center justify-center shadow-lg shadow-emerald-600/20">✓</button>
                          <button onClick={() => setEditingGroupId(null)} className="bg-white/5 text-slate-500 w-9 h-9 rounded-lg hover:bg-white/10 transition-all flex items-center justify-center">✕</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 group">
                          <h3 className="subtitle-hc uppercase italic text-yellow-500/80">{group.name}</h3>
                          {group.id !== 'AVULSO' && (
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setEditGroupName(group.name); setEditingGroupId(group.id); }} className="p-1 text-slate-500 hover:text-yellow-500 transition-colors">✏️</button>
                              <button onClick={() => handleDeleteGroup(group.id, group.name)} className="p-1 text-slate-500 hover:text-red-500 transition-colors">🗑️</button>
                            </div>
                          )}
                        </div>
                      )}
                      <p className="data-hc text-[9px] uppercase tracking-widest mt-1 opacity-60">{group.items.length} itens registrados</p>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <button onClick={() => {
                      const allIds = group.items.map(i => i.id);
                      setSelectedItemIds(prev => {
                        const next = new Set(prev);
                        const allSelected = allIds.every(id => next.has(id));
                        if (allSelected) allIds.forEach(id => next.delete(id));
                        else allIds.forEach(id => next.add(id));
                        return next;
                      });
                    }} className="px-4 py-2 rounded-lg bg-white/5 border border-white/5 text-slate-400 text-[10px] font-black hover:border-yellow-500/50 hover:text-yellow-500 transition-all shadow-sm uppercase tracking-widest">
                      {group.items.every(i => selectedItemIds.has(i.id)) ? 'Desmarcar Tudo' : 'Selecionar Lista'}
                    </button>
                    <button onClick={() => {
                      const unitLabel = UNIT_LABELS[group.items[0]?.destUnit]?.label || group.name;
                      generateRoutinePDF(group.items, unitLabel);
                    }} className="px-4 py-2 rounded-lg bg-white/5 border border-white/5 text-slate-400 text-[10px] font-black hover:border-white/20 hover:text-white transition-all shadow-sm uppercase tracking-widest flex items-center gap-2">
                      <FileText size={12} /> PDF
                    </button>
                  </div>
                </div>

                {/* Lista de Itens do Grupo */}
                <div className="p-2 space-y-1">
                  {group.items.map(item => (
                    <div key={item.id} className={cn(
                      "flex flex-col md:flex-row items-start md:items-center gap-6 px-8 py-5 rounded-xl transition-all border border-transparent mb-1",
                      selectedItemIds.has(item.id) ? "bg-yellow-500/10 border-yellow-500/20" : "hover:bg-white/5",
                      item.status !== 'Pendente' && "opacity-50 saturate-0"
                    )}>
                      {item.status === 'Pendente' && (
                        <div className="relative flex items-center h-6">
                          <input type="checkbox" className="w-5 h-5 rounded-lg border-2 border-white/10 bg-[#0B0E14] text-yellow-500 focus:ring-yellow-500 transition-all cursor-pointer" 
                                 checked={selectedItemIds.has(item.id)} 
                                 onChange={() => toggleSelect(item.id)} />
                        </div>
                      )}

                      <div className="flex-1 w-full">
                        {editingItemId === item.id ? (
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                            <input autoFocus className="w-full h-9 px-3 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-sm font-bold col-span-2 text-white" value={editItemForm.name} onChange={e => setEditItemForm({...editItemForm, name: e.target.value})} />
                            <div className="flex gap-2">
                              <input type="number" className="w-16 h-9 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-sm font-black text-center text-white" value={editItemForm.quantity} onChange={e => setEditItemForm({...editItemForm, quantity: parseInt(e.target.value)||1})} />
                              <input className="w-16 h-9 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-[10px] font-black text-center uppercase text-white" value={editItemForm.unit} onChange={e => setEditItemForm({...editItemForm, unit: e.target.value})} />
                            </div>
                            <div className="flex gap-2 justify-end">
                              <button onClick={() => handleUpdateItem(item.id)} className="bg-emerald-600 text-white h-9 px-4 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-600/20">Salvar</button>
                              <button onClick={() => setEditingItemId(null)} className="bg-white/5 text-slate-500 h-9 px-3 rounded-lg text-[10px] font-black">X</button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <span className="text-xl w-8 h-8 flex items-center justify-center opacity-60 text-yellow-500/80">
                                {item.status === 'Comprado' ? <CheckCircle2 size={18} /> : <Package size={18} />}
                              </span>
                              <div>
                                <h4 className={cn("text-xs md:text-sm font-bold text-white tracking-tight leading-tight", item.status === 'Comprado' && "line-through text-slate-600")}>{item.name}</h4>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                  <span className="text-[9px] font-bold text-slate-500">Qtd: <span className="text-white font-black uppercase tracking-tight">{item.quantity} {item.unit}</span></span>
                                  <span className={cn("text-[9px] font-black uppercase tracking-widest flex items-center gap-1", URGENCY_COLOR[item.urgency])}>
                                    {(() => { const Icon = URGENCY_ICON[item.urgency]; return Icon ? <Icon size={10} /> : null; })()} {item.urgency}
                                  </span>
                                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter opacity-70 flex items-center gap-1">
                                    {(() => { const Icon = UNIT_LABELS[item.destUnit]?.icon; return Icon ? <Icon size={10} /> : null; })()} {UNIT_LABELS[item.destUnit]?.label || item.destUnit}
                                  </span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-3 self-end md:self-auto">
                              {item.notes && <span className="text-[9px] font-semibold bg-white/5 text-slate-500 px-3 py-1 rounded-full border border-white/5 truncate max-w-[200px] flex items-center gap-1" title={item.notes}><FileText size={8} /> {item.notes}</span>}
                              <div className="flex gap-1.5">
                                {item.status === 'Pendente' && !editingItemId && (
                                  <button onClick={() => { setEditItemForm(item); setEditingItemId(item.id); }} className="btn-hc-icon text-slate-600 hover:text-yellow-500"><Edit3 size={14} /></button>
                                )}
                                <button onClick={() => handleDeleteItem(item.id)} className="btn-hc-icon text-slate-600 hover:text-red-500"><Trash2 size={14} /></button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ));
          })()}
        </div>
      ) : (
        <div className="space-y-8">
          {items.filter(i => i.type === activeTab).map(item => {
            const isExpanded = expandedId === item.id;
            const sorted = [...item.quotes].sort((a, b) => total(a) - total(b));
            const bestId = sorted[0]?.id;
            const qf = quoteForm[item.id] ?? { supplier: '', unitPrice: '', shipping: '0', url: '', extracting: false };

            return (
              <div key={item.id} className={cn(
                "card-hc !p-0 overflow-hidden transition-all duration-300 border-white/5 shadow-sm",
                isExpanded ? "ring-2 ring-yellow-500/20" : "hover:shadow-md"
              )}>
                
                {/* Cabeçalho do item */}
                <div 
                  className={cn(
                    "flex flex-col md:flex-row items-start md:items-center gap-6 p-8 cursor-pointer transition-colors relative group",
                    isExpanded ? "bg-white/5" : "hover:bg-white/[0.03]"
                  )}
                  onClick={() => { 
                    setExpandedId(isExpanded ? null : item.id); 
                    initQuoteForm(item.id); 
                  }}
                >
                  <div className="flex items-center gap-6 flex-1 w-full">
                    {item.status === 'Pendente' && (
                      <div className="relative flex items-center h-6" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" className="w-5 h-5 rounded-lg border-2 border-white/10 bg-[#0B0E14] text-yellow-500 focus:ring-yellow-500 transition-all cursor-pointer shadow-sm" 
                               checked={selectedItemIds.has(item.id)} 
                               onChange={() => toggleSelect(item.id)} />
                      </div>
                    )}

                    <div className="w-12 h-12 rounded-2xl bg-white/5 shadow-sm flex items-center justify-center text-xl border border-white/5 text-yellow-500">
                      {item.status === 'Comprado' ? <CheckCircle2 size={24} /> : item.status === 'Cancelado' ? <Ban size={24} className="text-red-500" /> : <Search size={24} />}
                    </div>
                    
                    <div className="flex-1">
                      {editingItemId === item.id ? (
                        <div className="flex flex-col md:flex-row gap-3 items-center w-full" onClick={e => e.stopPropagation()}>
                          <input autoFocus className="w-full h-9 px-3 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-sm font-bold text-white flex-1" value={editItemForm.name} onChange={e => setEditItemForm({...editItemForm, name: e.target.value})} />
                          <div className="flex gap-2">
                            <input type="number" className="w-20 h-9 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-sm font-black text-center text-white" value={editItemForm.quantity} onChange={e => setEditItemForm({...editItemForm, quantity: parseInt(e.target.value)||1})} />
                            <input className="w-20 h-9 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-[10px] font-black text-center uppercase text-white" value={editItemForm.unit} onChange={e => setEditItemForm({...editItemForm, unit: e.target.value})} />
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleUpdateItem(item.id)} className="bg-emerald-600 text-white px-4 h-9 rounded-lg text-[10px] font-black shadow-lg shadow-emerald-600/20 uppercase tracking-widest">Salvar</button>
                            <button onClick={() => setEditingItemId(null)} className="bg-white/5 text-slate-500 px-4 h-9 rounded-lg text-xs font-black">✕</button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <h4 className={cn("text-sm font-bold text-white tracking-tight uppercase italic", item.status === 'Comprado' && "line-through text-slate-600")}>
                            {item.name}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                              <span className="opacity-50">{(() => { const Icon = UNIT_LABELS[item.destUnit]?.icon; return Icon ? <Icon size={10} /> : null; })()}</span>
                              P/ Unidade: <span className="text-white font-black uppercase tracking-tighter opacity-80">{UNIT_LABELS[item.destUnit]?.label || item.destUnit}</span>
                            </span>
                            <span className={cn("text-[10px] font-black uppercase tracking-widest flex items-center gap-1", URGENCY_COLOR[item.urgency])}>
                              {(() => { const Icon = URGENCY_ICON[item.urgency]; return Icon ? <Icon size={10} /> : null; })()} {item.urgency}
                            </span>
                            <span className="text-[10px] font-black text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded-lg border border-yellow-500/20 uppercase tracking-widest flex items-center gap-1">
                              <Zap size={10} /> {item.quotes.length} Cotações
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 items-center w-full md:w-auto justify-end" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <button onClick={(e) => handleGenerateSinglePDF(e, item)}
                        title="Exportar PDF"
                        className="btn-hc-icon text-slate-500 hover:text-white"><FileText size={18} /></button>
                      
                      {item.status === 'Pendente' && !editingItemId && (
                        <button onClick={e => { e.stopPropagation(); setEditItemForm(item); setEditingItemId(item.id); }}
                          className="btn-hc-icon text-slate-500 hover:text-yellow-500">✏️</button>
                      )}
                      
                      {item.status === 'Pendente' && (
                        <button onClick={e => { e.stopPropagation(); handleMarkStatus(item.id, 'Cancelado'); }}
                          className="btn-hc-icon text-slate-500 hover:text-red-500"><Ban size={18} /></button>
                      )}
                      
                      <button onClick={e => { e.stopPropagation(); handleDeleteItem(item.id); }}
                        className="btn-hc-icon text-slate-500 hover:text-red-500"><Trash2 size={18} /></button>
                    </div>
                    
                    <div className={cn("w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 bg-white/5 shadow-sm border border-white/5 transition-transform duration-300", isExpanded && "rotate-180")}>
                      ▼
                    </div>
                  </div>
                </div>

                {/* Área Expandida (Cotações) */}
                {isExpanded && (
                  <div className="fade-in p-10 border-t border-white/5 bg-white/[0.02] shadow-inner">
                    {/* Grid de Cotações */}
                    {sorted.length > 0 && (
                      <div className="mb-12 overflow-x-auto pb-6 custom-scrollbar">
                        <div className="flex gap-8 min-w-max">
                          {sorted.map((q, idx) => {
                            const isBest = q.id === bestId;
                            const totalVal = total(q);
                            return (
                              <div key={q.id} className={cn(
                                "w-80 rounded-2xl p-8 transition-all border-2 relative",
                                isBest ? "bg-white/[0.04] border-yellow-500 shadow-2xl shadow-yellow-500/10" : "bg-white/[0.02] border-white/10 shadow-sm hover:shadow-lg hover:border-white/20"
                              )}>
                                {isBest && (
                                  <div className="absolute top-[-14px] left-1/2 -translate-x-1/2 bg-yellow-500 text-white text-[9px] font-black px-4 py-1.5 rounded-full shadow-lg shadow-yellow-500/30 whitespace-nowrap tracking-[0.2em] border-2 border-[#0B0E14] uppercase italic">
                                    Vencedor / Menor Preço
                                  </div>
                                )}

                                {editingQuoteId === q.id ? (
                                  <div className="space-y-4 pt-2" onClick={e => e.stopPropagation()}>
                                    <input className="w-full h-9 px-3 bg-[#0B0E14] border border-yellow-500/30 rounded-lg outline-none text-sm font-bold text-white placeholder:text-slate-600" value={editQuoteForm.supplier} onChange={e => setEditQuoteForm({...editQuoteForm, supplier: e.target.value})} placeholder="Fornecedor" />
                                    <div className="flex gap-2">
                                      <input type="number" className="w-full h-9 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-sm font-black text-center text-white" value={editQuoteForm.unitPrice} onChange={e => setEditQuoteForm({...editQuoteForm, unitPrice: parseFloat(e.target.value)})} placeholder="Preço" />
                                      <input type="number" className="w-full h-9 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-sm font-black text-center text-white" value={editQuoteForm.shipping} onChange={e => setEditQuoteForm({...editQuoteForm, shipping: parseFloat(e.target.value)})} placeholder="Frete" />
                                    </div>
                                    <input className="w-full h-9 px-3 bg-[#0B0E14] border border-white/10 rounded-lg outline-none text-[10px] text-white" value={editQuoteForm.url||''} onChange={e => setEditQuoteForm({...editQuoteForm, url: e.target.value})} placeholder="URL do Link" />
                                    <div className="flex gap-2">
                                      <button onClick={() => handleUpdateQuote(q.id)} className="flex-1 bg-emerald-600 text-white h-9 rounded-lg text-[10px] font-black uppercase tracking-widest">Salvar</button>
                                      <button onClick={() => setEditingQuoteId(null)} className="flex-1 bg-white/5 text-slate-500 h-9 rounded-lg text-[10px] font-black">X</button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-6 pt-2">
                                    <div className="flex justify-between items-start">
                                      <div className="space-y-1.5">
                                        <h5 className="text-xl font-black text-white leading-none uppercase italic">{q.supplier}</h5>
                                        <select 
                                          value={q.status}
                                          onChange={e => handleQuoteStatusChange(q.id, e.target.value)}
                                          className={cn(
                                            "text-[9px] font-black px-3 py-1 rounded-full border transition-all cursor-pointer uppercase tracking-widest",
                                            q.status === 'MelhorOpcao' ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" : "bg-white/5 text-slate-500 border-white/5"
                                          )}>
                                          <option value="EmPesquisa">Pesquisando</option>
                                          <option value="MelhorOpcao">Melhor Opção</option>
                                          <option value="Comprado">Comprado</option>
                                        </select>
                                      </div>
                                      <div className="flex gap-1">
                                        <button onClick={() => { setEditQuoteForm(q); setEditingQuoteId(q.id); }} className="p-1.5 text-slate-600 hover:text-yellow-500 transition-colors"><Edit3 size={14} /></button>
                                        <button onClick={() => handleDeleteQuote(q.id)} className="p-1.5 text-slate-700 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                        <p className="data-hc text-[9px] mb-1 opacity-50">Unitário</p>
                                        <p className="text-base font-black text-white">{fmt(q.unitPrice)}</p>
                                      </div>
                                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                        <p className="data-hc text-[9px] mb-1 opacity-50">Frete</p>
                                        <p className={cn("text-base font-black", q.shipping > 0 ? "text-slate-300" : "text-emerald-500 uppercase tracking-tighter")}>{q.shipping > 0 ? fmt(q.shipping) : 'Grátis'}</p>
                                      </div>
                                    </div>

                                    <div className={cn("p-6 rounded-xl border", isBest ? "bg-yellow-500/10 border-yellow-500/20 shadow-inner" : "bg-white/5 border-white/5")}>
                                      <p className="data-hc text-[9px] mb-2 uppercase tracking-widest opacity-60">Total da Opção</p>
                                      <div className="flex items-baseline gap-2">
                                        <p className={cn("text-3xl font-black tracking-tighter", isBest ? "text-yellow-500" : "text-white")}>{fmt(totalVal)}</p>
                                        <p className="text-xs font-bold text-slate-600">/un</p>
                                      </div>
                                      <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                        <span>Subtotal ({item.quantity}x)</span>
                                        <span className={cn("text-sm font-black tracking-tight", isBest ? "text-yellow-500 font-black" : "text-slate-300")}>{fmt(totalVal * item.quantity)}</span>
                                      </div>
                                    </div>

                                    <div className="flex gap-2">
                                      {q.url && (
                                        <a href={q.url} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-3.5 bg-white/5 hover:bg-white/10 text-slate-400 rounded-2xl text-[9px] font-black uppercase tracking-widest shadow-sm transition-all border border-white/5 flex items-center justify-center gap-2">
                                          Abrir Loja <ExternalLink size={12} />
                                        </a>
                                      )}
                                      {item.status === 'Pendente' && (
                                        <button onClick={() => handleConvert(q.id)} disabled={convertingId === q.id} className={cn(
                                          "flex-[2] py-3.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-xl transition-all",
                                          isBest ? "bg-yellow-500 text-white shadow-yellow-500/20 hover:bg-yellow-600 border border-yellow-400" : "bg-white/5 border border-white/10 text-white hover:bg-white/10"
                                        )}>
                                          {convertingId === q.id ? '⏳' : (isBest ? 'Aprovar Pedido' : 'Converter em Passivo')}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Formulário de nova cotação */}
                    {item.status === 'Pendente' && (
                      <div className="card-hc !p-10 border-2 border-dashed border-white/10 shadow-inner group-hover:border-yellow-500/30 transition-colors bg-white/5">
                        <div className="flex items-center gap-4 mb-10">
                          <div className="w-11 h-11 rounded-xl bg-yellow-500 text-white flex items-center justify-center text-xl shadow-lg shadow-yellow-500/20">➕</div>
                          <div>
                            <p className="text-sm font-black text-white uppercase tracking-widest italic leading-tight">Registrar Nova Cotação</p>
                            <p className="data-hc text-[10px] lowercase opacity-60">alimente sua pesquisa de preços para este item</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                          <div className="space-y-1.5">
                            <label className="data-hc ml-1">URL / Link do Produto</label>
                            <div className="flex gap-2">
                              <input className="flex-1 h-11 px-4 bg-[#0B0E14] border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-500/10 focus:border-yellow-500 outline-none transition-all text-xs font-medium text-white" placeholder="https://..." value={qf.url}
                                onChange={e => setQF(item.id, 'url', e.target.value)} />
                              <button onClick={() => handleExtractUrl(item.id)} disabled={!qf.url || qf.extracting}
                                className="px-5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 rounded-xl text-[10px] font-black hover:bg-yellow-500 hover:text-white shadow-lg shadow-yellow-500/10 transition-all uppercase tracking-widest">
                                {qf.extracting ? '⏳' : 'Puxar Dados'}
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="data-hc ml-1">Valor Unit.</label>
                              <input type="number" step="0.01" className="w-full h-11 px-4 bg-[#0B0E14] border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-500/10 focus:border-yellow-500 outline-none transition-all text-sm font-black text-yellow-500" placeholder="0,00" value={qf.unitPrice}
                                onChange={e => setQF(item.id, 'unitPrice', e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <label className="data-hc ml-1">Frete</label>
                              <input type="number" step="0.01" className="w-full h-11 px-4 bg-[#0B0E14] border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-500/10 focus:border-yellow-500 outline-none transition-all text-sm font-bold text-white" placeholder="0,00" value={qf.shipping}
                                onChange={e => setQF(item.id, 'shipping', e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <label className="data-hc ml-1">Fornecedor</label>
                              <input className="w-full h-11 px-4 bg-[#0B0E14] border border-white/10 rounded-xl focus:ring-2 focus:ring-yellow-500/10 focus:border-yellow-500 outline-none transition-all text-sm font-bold text-white" placeholder="Ex: Amazon" value={qf.supplier}
                                onChange={e => setQF(item.id, 'supplier', e.target.value)} />
                            </div>
                          </div>
                        </div>

                        <button onClick={() => handleSaveQuote(item.id)} disabled={!qf.supplier || !qf.unitPrice}
                          className="btn-hc-md bg-yellow-600 hover:bg-yellow-700 text-white px-10">
                          💾 Salvar Cotação Oficial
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
      {/* MODAL VALOR TOTAL ROTINA */}
      {showRoutineModal && (
        <div className="fixed inset-0 bg-[#0B0E14]/90 backdrop-blur-xl flex items-center justify-center p-4 z-[100] fade-in">
          <div className="bg-[#111827] rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] w-full max-w-lg p-10 border border-white/10 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]" />
            
            <div className="flex flex-col items-center text-center mb-10">
              <div className="w-20 h-20 rounded-2xl bg-yellow-500/10 text-yellow-500 shadow-inner flex items-center justify-center mb-6 border border-yellow-500/20">
                <Zap size={40} className="fill-yellow-500" />
              </div>
              <h3 className="text-2xl font-black text-white tracking-tight mb-2">Valor Total da Nota Fiscal</h3>
              <p className="data-hc text-xs">
                Finalizando <strong>{selectedItemIds.size} itens</strong>. Informe o valor total pago para gerar o lançamento.
              </p>
            </div>

            <div className="mb-12 group">
              <label className="data-hc mb-4 block text-center opacity-60">Valor Total Pago (R$)</label>
              <div className="relative">
                <span className="absolute left-8 top-1/2 -translate-y-1/2 text-3xl font-black text-white/10 group-focus-within:text-yellow-500/20 transition-colors">R$</span>
                <input 
                  autoFocus
                  type="number" 
                  step="0.01" 
                  className="w-full bg-[#0B0E14] border-2 border-white/10 focus:border-yellow-500 focus:ring-[12px] focus:ring-yellow-500/5 rounded-xl p-8 text-5xl font-black text-center text-white transition-all outline-none" 
                  placeholder="0,00" 
                  value={routineBatchValue} 
                  onChange={e => setRoutineBatchValue(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={handleRoutineBatchConfirm} 
                disabled={batchConverting || !routineBatchValue} 
                className="flex-[2] py-5 rounded-xl bg-yellow-600 text-white font-black text-sm shadow-2xl shadow-yellow-600/30 hover:bg-yellow-700 transition-all hover:scale-[1.02] active:scale-[0.98] uppercase tracking-widest">
                {batchConverting ? '⏳ ...' : 'Confirmar e Lançar'}
              </button>
              <button 
                onClick={() => { setShowRoutineModal(false); setRoutineBatchValue(''); }} 
                className="flex-1 py-5 rounded-xl bg-white/5 text-slate-400 font-black text-xs hover:bg-white/10 transition-all border border-white/10 uppercase tracking-widest">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={modal.open}
        title={modal.title}
        message={modal.message}
        isDanger={modal.isDanger}
        onConfirm={modal.onConfirm}
        onCancel={() => setModal({ ...modal, open: false })}
      />
    </div>
  );
}
