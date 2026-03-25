'use client';
import { useEffect, useState } from 'react';
import ConfirmationModal from '@/components/ConfirmationModal';
import { cn } from '@/lib/utils';
import { 
  Scale, 
  Handshake, 
  FileText, 
  Landmark, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  Copy, 
  Paperclip, 
  Link, 
  DollarSign,
  TrendingDown,
  Activity,
  User as UserIcon,
  ShieldAlert,
  Save,
  Clock,
  ExternalLink
} from 'lucide-react';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const CHECKLIST_STEPS = [
  { key: 'Negociado', label: 'Negociado', icon: Handshake, desc: 'Acordo celebrado com credor' },
  { key: 'Anuencia', label: 'Anuência Recebida', icon: FileText, desc: 'Carta de anuência em mãos' },
  { key: 'CustasPagas', label: 'Custas Pagas', icon: Landmark, desc: 'Boleto do cartório quitado' },
  { key: 'Baixado', label: 'Baixado', icon: CheckCircle2, desc: 'Nome limpo confirmado no CENPROT' },
];

const STATUS_ORDER = ['Aberto', 'Negociado', 'Anuencia', 'CustasPagas', 'Baixado'];

const LABEL_OPTIONS = ['Comprovante de Pagamento', 'Carta de Anuência', 'Acordo/Contrato', 'Outro'];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    Aberto: ['badge-danger', 'Aberto'],
    Negociado: ['badge-warning', 'Negociado'],
    Anuencia: ['badge-info', 'Anuência'],
    CustasPagas: ['badge-info', 'Custas'],
    Baixado: ['badge-success', 'Baixado'],
  };
  const [cls, label] = map[status] || ['badge-info', status];
  return (
    <span className={cn("badge-hc", cls)}>
      {label}
    </span>
  );
}

export default function ProtestosPage() {
  const [data, setData] = useState<any>({ protests: [], totalEconomia: 0 });
  const [liabilities, setLiabilities] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [form, setForm] = useState<any>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ liabilityId: '', registry: '', titleNumber: '' });
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void; isDanger?: boolean }>({ open: false, title: '', message: '', onConfirm: () => {} });
  const [uploadLabel, setUploadLabel] = useState(LABEL_OPTIONS[0]);
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [msg, setMsg] = useState('');

  const load = () => {
    fetch('/api/protests').then(r => r.json()).then(d => {
      setData(d);
      if (selected) setSelected(d.protests.find((p: any) => p.id === selected.id) || null);
    });
    fetch('/api/liabilities').then(r => r.json()).then(libs => {
      setLiabilities(libs.filter((l: any) => !l.protest));
    });
  };

  useEffect(() => { load(); }, []);

  const openProtest = (p: any) => {
    setSelected(p);
    setForm({
      valorPago: p.valorPago ?? '',
      valorTaxasCartorio: p.valorTaxasCartorio ?? '',
      statusBaixa: p.statusBaixa || 'Aberto',
      nomeCredor: p.nomeCredor ?? '',
      cnpjCredor: p.cnpjCredor ?? '',
      observacoes: p.observacoes ?? '',
    });
    setMsg('');
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    const res = await fetch(`/api/protests/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) { setMsg('✅ Salvo com sucesso!'); load(); }
    else setMsg('❌ Erro ao salvar');
    setSaving(false);
  };

  const copyCnpj = () => {
    const cnpj = selected?.cnpjCredor || form.cnpjCredor;
    if (cnpj) {
      navigator.clipboard.writeText(cnpj);
      setMsg('📋 CNPJ copiado para área de transferência!');
    }
  };

  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !selected) return;
    const fd = new FormData();
    fd.append('file', e.target.files[0]);
    fd.append('protestId', selected.id);
    fd.append('label', uploadLabel);
    const res = await fetch('/api/protests/attachments', { method: 'POST', body: fd });
    if (res.ok) { setMsg('📎 Arquivo anexado!'); load(); }
    else setMsg('❌ Erro no upload');
    e.target.value = '';
  };

  const removeAttachment = (attId: string) => {
    setModal({
      open: true,
      title: 'Remover anexo?',
      message: 'Tem certeza que deseja remover este documento anexado?',
      onConfirm: async () => {
        await fetch(`/api/protests/attachments?id=${attId}`, { method: 'DELETE' });
        setModal({ ...modal, open: false });
        load();
      }
    });
  };

  const handleDeleteProtest = (protestId: string) => {
    setModal({
      open: true,
      isDanger: true,
      title: 'Remover Protesto?',
      message: 'Tem certeza que deseja remover este registro de Protesto? A dívida original continuará salva no sistema.',
      onConfirm: async () => {
        await fetch(`/api/protests/${protestId}`, { method: 'DELETE' });
        setSelected(null);
        setModal({ ...modal, open: false });
        load();
      }
    });
  };

  const handleAddProtest = async () => {
    if (!addForm.liabilityId || !addForm.registry || !addForm.titleNumber) return;
    setSaving(true);
    const res = await fetch('/api/protests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addForm),
    });
    if (res.ok) {
      setShowAddModal(false);
      setAddForm({ liabilityId: '', registry: '', titleNumber: '' });
      load();
    } else {
      const e = await res.json();
      setMsg(`❌ ${e.error}`);
    }
    setSaving(false);
  };

  const filtered = (data.protests || []).filter((p: any) =>
    filterStatus === 'Todos' || p.statusBaixa === filterStatus
  );

  const haircut = selected
    ? ((selected.liability?.updatedValue || 0) - ((Number(form.valorPago) || 0) + (Number(form.valorTaxasCartorio) || 0)))
    : 0;

  const activeCount = (data.protests || []).filter((p: any) => p.statusBaixa === 'Aberto').length;
  const baixadoCount = (data.protests || []).filter((p: any) => p.statusBaixa === 'Baixado').length;

  return (
    <div className="fade-in max-w-[1400px] mx-auto pb-12 text-white">
      {/* Header */}
      <div className="flex justify-between items-end mb-12">
        <div>
          <h2 className="title-hc flex items-center gap-3 text-blue-400 text-3xl font-black tracking-tight"><Scale size={32} /> Central de Protestos</h2>
          <p className="data-hc mt-2 lowercase text-slate-500 font-medium tracking-wide">Gestão de Títulos · Nome Limpo · HAIR-CUT Negociado</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="btn-hc-md bg-blue-600 hover:bg-blue-500 text-white shadow-2xl shadow-blue-600/30 px-8">
           <Plus size={18} /> Novo Protesto
        </button>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <div className="card-hc p-8 border-red-500/10 glow-danger transition-all hover:translate-y-[-4px]">
          <p className="data-hc text-red-400 mb-3 font-black tracking-widest uppercase text-[10px]">Títulos em Aberto</p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-black text-white tracking-tighter">{activeCount}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Pendentes</p>
          </div>
        </div>

        <div className="card-hc p-8 border-emerald-500/10 glow-success transition-all hover:translate-y-[-4px]">
          <p className="data-hc text-emerald-400 mb-3 font-black tracking-widest uppercase text-[10px]">Haircut Acumulado</p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-black text-emerald-500 tracking-tighter">{fmt(data.totalEconomia || 0)}</p>
          </div>
        </div>

        <div className="card-hc p-8 border-blue-500/10 glow-info transition-all hover:translate-y-[-4px]">
          <p className="data-hc text-blue-400 mb-3 font-black tracking-widest uppercase text-[10px]">Processos Baixados</p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-black text-white tracking-tighter">{baixadoCount}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">CPFs/CNPJs</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-8">
        {/* LISTA */}
        <div>
          <div className="flex gap-1.5 mb-6 overflow-x-auto pb-2 no-scrollbar bg-white/5 p-1 rounded-xl border border-white/5 w-fit backdrop-blur-sm">
            {['Todos', ...STATUS_ORDER].map(s => (
              <button 
                key={s} 
                onClick={() => setFilterStatus(s)} 
                className={cn(
                  "flex-shrink-0 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
                  filterStatus === s 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                    : 'text-slate-500 hover:text-white hover:bg-white/5'
                )}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 max-h-[750px] overflow-y-auto pr-2 custom-scrollbar">
            {filtered.length === 0 && (
              <div className="card-hc border-dashed border-white/10 !py-12 text-center">
                <p className="data-hc lowercase">Sem Resultados</p>
              </div>
            )}
            {filtered.map((p: any) => (
              <div 
                key={p.id} 
                onClick={() => openProtest(p)}
                className={cn(
                  "p-6 rounded-xl cursor-pointer border transition-all relative overflow-hidden group mb-1.5",
                  selected?.id === p.id 
                    ? 'bg-blue-600 border-blue-500 shadow-xl text-white' 
                    : 'bg-white/5 border-white/5 hover:bg-white/[0.08] hover:border-white/10'
                )}
              >
                <div className="flex justify-between items-start mb-3">
                  <p className={cn("font-bold text-xs uppercase tracking-tight flex items-center gap-2", selected?.id === p.id ? 'text-white' : 'text-white')}>
                    <Scale size={14} className={cn(selected?.id === p.id ? "text-white" : "text-blue-400")} /> {p.registry}
                  </p>
                  <StatusBadge status={p.statusBaixa} />
                </div>
                <div className={cn("text-[9px] font-medium mb-4 flex items-center gap-2", selected?.id === p.id ? 'text-white/60' : 'text-slate-500')}>
                  <span className={cn("px-1.5 py-0.5 rounded bg-white/10 uppercase tracking-widest")}>DOC: {p.titleNumber}</span>
                  <span className="truncate max-w-[120px] uppercase font-bold tracking-tight">{p.liability?.unit?.name}</span>
                </div>
                <div className={cn("flex justify-between items-center p-3 rounded-xl border", selected?.id === p.id ? 'bg-white/10 border-white/20' : 'bg-white/[0.02] border-white/5')}>
                  <span className={cn("text-base font-black tracking-tight", selected?.id === p.id ? 'text-white' : 'text-red-500')}>{fmt(p.liability?.updatedValue || 0)}</span>
                  {p.haircutEconomia != null && p.haircutEconomia > 0 && (
                    <span className={cn("text-[9px] font-black px-2 py-1 rounded-lg border flex items-center gap-1", selected?.id === p.id ? 'bg-white text-blue-600 border-white' : 'badge-hc badge-success')}>
                      <TrendingDown size={10} /> -{fmt(p.haircutEconomia)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PAINEL DE DETALHE */}
        <div className="lg:block">
          {selected ? (
            <div className="card-hc !p-10 border border-white/10 self-start sticky top-4 glow-info">
              {/* Header do Painel */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 pb-8 border-b border-white/5 gap-4">
                <div>
                  <h3 className="subtitle-hc text-blue-400 mb-2 uppercase italic flex items-center gap-2">
                    <Scale size={18} /> {selected.registry}
                  </h3>
                  <div className="flex items-center gap-3">
                    <span className="px-4 py-1.5 bg-white text-black rounded-lg text-xs font-black tracking-[0.2em] shadow-xl shadow-white/5 border-2 border-white/20">Doc: {selected.titleNumber}</span>
                     <p className="data-hc truncate max-w-[250px] ml-2 lowercase font-medium opacity-60 italic">{selected.liability?.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black text-red-500 tracking-tighter leading-none mb-2">{fmt(selected.liability?.updatedValue || 0)}</p>
                  {haircut > 0 && (
                    <div className="flex items-center justify-end gap-2 text-emerald-400">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Haircut:</span>
                      <span className="text-xl font-black tracking-tight">{fmt(haircut)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Checklist de Baixa */}
              <div className="mb-10">
                <p className="data-hc text-slate-500 mb-6">Pipeline de Baixa do Nome</p>
                <div className="grid grid-cols-4 gap-4">
                  {CHECKLIST_STEPS.map((step, idx) => {
                    const currentIdx = STATUS_ORDER.indexOf(form.statusBaixa || 'Aberto');
                    const stepIdx = STATUS_ORDER.indexOf(step.key);
                    const done = stepIdx <= currentIdx;
                    const active = stepIdx === currentIdx;
                    return (
                      <button 
                        key={step.key} 
                        onClick={() => setForm({ ...form, statusBaixa: step.key })}
                        className={cn(
                          "p-6 rounded-xl border-2 transition-all flex flex-col items-center group shadow-sm",
                          done 
                            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' 
                            : active 
                              ? 'border-blue-600 bg-blue-600/10 text-blue-400 glow-info' 
                              : 'border-white/5 bg-white/5 hover:border-white/10'
                        )}
                      >
                        <span className={cn("transition-transform mb-3", done ? 'scale-110 drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'group-hover:scale-110')}>
                          <step.icon size={28} />
                        </span>
                        <p className={cn("text-[8px] font-black uppercase tracking-[0.2em] text-center leading-tight", done ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300')}>{step.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Campos de Negociação */}
              <div className="grid grid-cols-2 gap-6 mb-8">
                <div className="space-y-1.5">
                  <label className="data-hc">Nome do Credor</label>
                  <input className="input-hc h-11 text-sm font-bold" placeholder="Ex: Banco Itaú" value={form.nomeCredor} onChange={e => setForm({ ...form, nomeCredor: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">CNPJ do Credor</label>
                  <div className="flex gap-2">
                     <input className="input-hc h-11 text-sm font-bold" placeholder="00.000.000/0001-00" value={form.cnpjCredor} onChange={e => setForm({ ...form, cnpjCredor: e.target.value })} />
                     <button onClick={copyCnpj} className="w-11 h-11 bg-white/5 hover:bg-white/10 text-slate-400 rounded-lg transition-all flex items-center justify-center border border-white/5" title="Copiar"><Copy size={16} /></button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">Valor Pago ao Credor</label>
                  <input className="input-hc h-11 text-sm font-black text-emerald-400" type="number" step="0.01" placeholder="0,00" value={form.valorPago} onChange={e => setForm({ ...form, valorPago: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">Taxas Cartório/Protesto</label>
                  <input className="input-hc h-11 text-sm font-black text-slate-400" type="number" step="0.01" placeholder="0,00" value={form.valorTaxasCartorio} onChange={e => setForm({ ...form, valorTaxasCartorio: e.target.value })} />
                </div>
              </div>

              {/* Notas e Ações */}
              <div className="mb-10">
                <label className="data-hc mb-3 block">Histórico de Acordos / Negociação</label>
                <textarea className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all text-xs font-medium min-h-[120px] text-white placeholder:text-slate-700" placeholder="Descreva aqui o acordo, datas de pagamento, promessas de anuência..." value={form.observacoes} onChange={e => setForm({ ...form, observacoes: e.target.value })} />
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={save} 
                  className={cn(
                    "flex-1 btn-hc-md",
                    saving && "opacity-50 pointer-events-none"
                  )}
                >
                  {saving ? '⏳ Sincronizando...' : '💾 Salvar Negociação'}
                </button>
                <a 
                  href="https://www.protestosp.com.br/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn-hc-md bg-white text-black px-6 hover:bg-slate-200"
                >
                  CENPROT
                </a>
                <button onClick={() => handleDeleteProtest(selected.id)} className="w-12 h-12 bg-red-950/20 text-red-600 hover:text-red-500 hover:bg-red-900/30 rounded-lg transition-all flex items-center justify-center border border-red-500/10">
                  <Trash2 size={18} />
                </button>
              </div>

              {msg && (
                <div className={cn(
                  "mt-6 p-3 rounded-xl text-[10px] font-black uppercase tracking-wider text-center animate-in slide-in-from-top-2",
                  msg.includes('❌') ? 'bg-red-900/20 text-red-400' : 'bg-emerald-900/20 text-emerald-400'
                )}>
                  {msg}
                </div>
              )}

              {/* Documentos */}
              <div className="mt-12 pt-10 border-t border-white/5">
                 <p className="data-hc text-slate-500 mb-6">Documentação de Baixa</p>
                 <div className="flex gap-3 mb-8">
                    <select 
                      className="flex-1 h-11 px-4 bg-white/5 border border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none text-[10px] font-bold text-slate-400 appearance-none"
                      value={uploadLabel} 
                      onChange={e => setUploadLabel(e.target.value)}
                    >
                      {LABEL_OPTIONS.map(l => <option key={l}>{l}</option>)}
                    </select>
                    <label className="btn-hc-md bg-white text-black hover:bg-slate-200 cursor-pointer px-6 flex items-center gap-2">
                      <Plus size={16} /> Upload
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadFile} className="hidden" />
                    </label>
                 </div>

                 <div className="grid grid-cols-1 gap-2">
                    {selected.attachments?.map((att: any) => (
                      <div key={att.id} className="flex items-center gap-4 p-5 bg-white/[0.03] hover:bg-white/[0.06] rounded-xl border border-white/10 group transition-all">
                       <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center text-blue-400 border border-white/5">
                         {att.label.includes('Pagamento') ? <DollarSign size={20} /> : att.label.includes('Anuência') ? <FileText size={20} /> : <Paperclip size={20} />}
                       </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-black text-white uppercase truncate tracking-tight">{att.filename}</p>
                          <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.2em] mt-0.5">{att.label}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <a href={att.filepath} target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-white/5 text-slate-500 hover:text-white hover:bg-white/10 rounded-lg flex items-center justify-center border border-white/5 transition-all" title="Abrir"><ExternalLink size={16} /></a>
                          <button onClick={() => removeAttachment(att.id)} className="w-10 h-10 bg-white/5 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg flex items-center justify-center border border-white/5 transition-all" title="Remover"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))}
                   {selected.attachments?.length === 0 && (
                     <div className="card-hc border-dashed border-white/10 !py-12 text-center">
                        <Paperclip size={32} className="mx-auto mb-4 opacity-10" />
                        <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Nenhuma documentação anexada</p>
                     </div>
                   )}
                 </div>
              </div>
            </div>
          ) : (
            <div className="card-hc border-2 border-dashed border-white/5 flex flex-col items-center justify-center min-h-[600px] text-center p-12 shadow-sm relative overflow-hidden group">
              <div className="absolute inset-0 bg-white/[0.02] opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 relative z-10 text-blue-400">
                <Scale size={40} className="opacity-30" />
              </div>
              <p className="text-lg font-black text-white tracking-tight mb-2 relative z-10 uppercase italic opacity-50">Selecione um Protesto</p>
              <p className="text-[11px] text-slate-500 max-w-[200px] font-medium leading-relaxed relative z-10 lowercase opacity-30">Clique na lista para carregar os dados de negociação e anexos.</p>
            </div>
          )}
        </div>
      </div>

      {/* MODAL NOVO PROTESTO */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300">
          <div className="card-hc w-full max-w-md p-10 border-white/10 relative overflow-hidden shadow-2xl">
            <h3 className="text-lg font-black text-white mb-8 tracking-tight uppercase italic flex items-center gap-2"><Scale size={20} /> Vincular Protesto</h3>
            
            <div className="flex flex-col gap-5">
              <div className="space-y-1.5">
                <label className="data-hc">Dívida Vinculada</label>
                <select 
                  className="input-hc h-12 text-[11px] font-bold appearance-none"
                  value={addForm.liabilityId} 
                  onChange={e => setAddForm({ ...addForm, liabilityId: e.target.value })}
                >
                  <option value="">Selecione uma dívida...</option>
                  {liabilities.map((l: any) => (
                    <option key={l.id} value={l.id}>{l.description} ({fmt(l.updatedValue)})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="data-hc">Cartório / Ofício</label>
                <input 
                  className="input-hc h-12 text-xs font-bold"
                  placeholder="Ex: 1º Ofício de Protesto" 
                  value={addForm.registry} 
                  onChange={e => setAddForm({ ...addForm, registry: e.target.value })} 
                />
              </div>

              <div className="space-y-1.5">
                <label className="data-hc">Número do Título</label>
                <input 
                  className="input-hc h-12 text-xs font-black tracking-widest uppercase"
                  placeholder="Ex: 12345/2024" 
                  value={addForm.titleNumber} 
                  onChange={e => setAddForm({ ...addForm, titleNumber: e.target.value })} 
                />
              </div>

              <div className="flex gap-3 mt-4">
                <button 
                  onClick={handleAddProtest} 
                  disabled={saving} 
                  className="flex-1 btn-hc-md"
                >
                  {saving ? '⏳ Vinculando...' : 'Vincular'}
                </button>
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="px-6 btn-hc-md bg-white/5 text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
              </div>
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
