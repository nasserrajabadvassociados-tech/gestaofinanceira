'use client';
import { useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import ConfirmationModal from '@/components/ConfirmationModal';
import { 
  Car, 
  Building2, 
  User as UserIcon, 
  ShieldCheck, 
  Scale, 
  Edit3, 
  Trash2, 
  Search, 
  AlertTriangle, 
  Plus, 
  FileText, 
  Calendar, 
  Hash, 
  Zap, 
  X,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    Aberta: ['badge-danger', 'Aberto'],
    Recurso: ['badge-warning', 'Em Recurso'],
    Paga: ['badge-success', 'Paga'],
  };
  const [cls, label] = map[status] || ['badge-info', status];
  return (
    <span className={cn("badge-hc", cls)}>
      {label}
    </span>
  );
}

export default function VeiculosPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Modal states
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  
  // Forms
  const [vForm, setVForm] = useState({ plate: '', brandModel: '', year: '', ownerUnit: 'Escritorio_A', renavam: '' });
  const [tForm, setTForm] = useState({ infractionCode: '', infractionDate: '', amount: '', points: '', status: 'Aberta' });
  
  // OCR states
  const [ocrLoading, setOcrLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void; isDanger?: boolean }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const load = () => {
    fetch('/api/vehicles').then(r => r.json()).then(d => {
      setVehicles(d);
      if (selected) setSelected(d.find((v: any) => v.id === selected.id) || null);
    });
  };

  useEffect(() => { load(); }, []);

  const saveVehicle = async () => {
    const method = editingId ? 'PATCH' : 'POST';
    const url = editingId ? `/api/vehicles/${editingId}` : '/api/vehicles';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(vForm) });
    if (res.ok) { 
      setShowVehicleModal(false); 
      setVForm({ plate: '', brandModel: '', year: '', ownerUnit: 'Escritorio_A', renavam: '' }); 
      setEditingId(null);
      load(); 
    }
    else { const e = await res.json(); alert(e.error); }
  };

  const deleteVehicle = (id: string) => {
    setModal({
      open: true,
      isDanger: true,
      title: 'Excluir Veículo?',
      message: 'Deseja realmente excluir este veículo e TODAS as suas multas? Esta ação poderá ser revertida via banco (Soft-Delete).',
      onConfirm: () => performDeleteVehicle(id),
    });
  };

  const performDeleteVehicle = async (id: string) => {
    await fetch(`/api/vehicles/${id}`, { method: 'DELETE' });
    if (selected?.id === id) setSelected(null);
    setModal({ ...modal, open: false });
    load();
  };

  const saveTicket = async () => {
    if (!selected) return;
    const res = await fetch('/api/tickets', { 
      method: 'POST', headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ ...tForm, vehicleId: selected.id }) 
    });
    if (res.ok) { setShowTicketModal(false); setTForm({ infractionCode: '', infractionDate: '', amount: '', points: '', status: 'Aberta' }); load(); }
    else { const e = await res.json(); alert(e.error); }
  };

  const handleOcr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setOcrLoading(true); setMsg('');
    const fd = new FormData(); fd.append('file', file);
    try {
      const res = await fetch('/api/ocr/ticket', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        // Set forms with extracted data
        setMsg('✅ Auto de Infração lido com sucesso!');
        if (data.plate && !selected) {
           // Find vehicle or prefill vehicle form if not found
           const found = vehicles.find(v => v.plate === data.plate);
           if (found) setSelected(found);
           else { setVForm(f => ({ ...f, plate: data.plate })); setMsg('⚠ Placa encontrada no OCR, selecione ou crie um novo veículo.'); }
        }
        setTForm(f => ({
          ...f,
          infractionCode: data.infractionCode || f.infractionCode,
          amount: data.amount || f.amount,
          infractionDate: data.infractionDate || f.infractionDate,
        }));
        setTimeout(() => setMsg(''), 5000);
      } else {
        setMsg('❌ Erro ao ler PDF');
      }
    } catch(err) {
      setMsg('❌ Erro no processamento do OCR.');
    } finally {
      setOcrLoading(false);
    }
    e.target.value = ''; // reset
  };

  const getOwnerLabel = (owner: string) => {
    if (owner === 'Escritorio_A') return { label: 'Escritório A', icon: Building2 };
    if (owner === 'Escritorio_B') return { label: 'Escritório B', icon: Building2 };
    return { label: 'Pessoal Sócio', icon: UserIcon };
  };

  const totalEmAberto = vehicles.reduce((sum, v) => 
    sum + v.tickets.filter((t: any) => t.status !== 'Paga').reduce((ts: number, t: any) => ts + t.amount, 0), 0
  );
  
  const veiculosComMulta = vehicles.filter(v => 
    v.tickets.some((t: any) => t.status !== 'Paga')
  ).length;

  const filteredVehicles = vehicles.filter(v => {
    const term = search.toLowerCase();
    return v.plate.toLowerCase().includes(term) || v.brandModel.toLowerCase().includes(term);
  });

  return (
    <div className="fade-in max-w-[1400px] mx-auto pb-12 text-white">
      {/* Header */}
      <div className="flex justify-between items-end mb-12">
        <div>
          <h2 className="title-hc flex items-center gap-3 text-blue-400 text-3xl font-black tracking-tight"><Car size={32} /> Central de Veículos</h2>
          <p className="data-hc mt-2 lowercase text-slate-500 font-medium">Gestão de frota operacional · Monitoramento de infrações · Lançamentos</p>
        </div>
        <button onClick={() => setShowVehicleModal(true)} className="btn-hc-md bg-blue-600 hover:bg-blue-500 text-white shadow-2xl shadow-blue-600/30 px-8">
          <Plus size={18} /> Novo Veículo
        </button>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-16">
        <div className="card-hc p-8 border-blue-500/10 glow-info transition-all hover:translate-y-[-4px]">
          <p className="data-hc mb-3 text-blue-400 font-black tracking-widest uppercase text-[10px]">Frota Ativa</p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-black text-white tracking-tighter">{vehicles.length}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">veículos</p>
          </div>
        </div>
        <div className="card-hc p-8 border-red-500/10 glow-danger transition-all hover:translate-y-[-4px]">
          <p className="data-hc mb-3 text-red-400 font-black tracking-widest uppercase text-[10px]">Devedores (Aberto)</p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-black text-white tracking-tighter">{veiculosComMulta}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">veículos</p>
          </div>
        </div>
        <div className="card-hc p-8 border-amber-500/10 glow-warning transition-all hover:translate-y-[-4px]">
          <p className="data-hc mb-3 text-amber-400 font-black tracking-widest uppercase text-[10px]">Monitória de Pontos</p>
          <div className="flex items-baseline gap-2">
            <p className="text-4xl font-black text-white tracking-tighter">
              {vehicles.reduce((acc, v) => acc + v.tickets.reduce((pts: number, t: any) => pts + (t.points || 0), 0), 0)}
            </p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">pontos</p>
          </div>
        </div>
        <div className="card-hc p-8 border-red-500/20 bg-red-950/20 glow-danger transition-all hover:translate-y-[-4px]">
          <p className="data-hc mb-3 text-red-400 font-black tracking-widest uppercase text-[10px]">Total em Infrações</p>
          <p className="text-3xl font-black text-red-500 tracking-tighter">{fmt(totalEmAberto)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Lista de Veículos */}
        <div className="lg:col-span-1 space-y-4">
          <div className="relative mb-6">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"><Search size={14} /></span>
            <input
              className="input-hc pl-10 h-10 text-xs font-bold uppercase tracking-widest placeholder:text-slate-700"
              placeholder="Buscar placa..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[650px] pr-2 custom-scrollbar">
            {filteredVehicles.length === 0 ? (
              <div className="card-hc p-8 text-center border-dashed border-white/10">
                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Sem Resultados</p>
              </div>
            ) : filteredVehicles.map((v: any) => {
              const pendentes = v.tickets.filter((t: any) => t.status !== 'Paga').length;
              const isActive = selected?.id === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelected(v)}
                  className={cn(
                    "p-6 rounded-xl border transition-all cursor-pointer group mb-1.5",
                    isActive
                      ? "bg-blue-600 border-blue-500 shadow-xl shadow-blue-600/30 text-white"
                      : "bg-white/5 border-white/5 hover:bg-white/[0.08] hover:border-white/10"
                  )}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className={cn("text-sm font-bold tracking-tight", isActive ? "text-white" : "text-white")}>
                          {v.plate}
                        </h3>
                        <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/10", isActive ? "text-white/60" : "text-slate-500")}>
                          {v.year}
                        </span>
                      </div>
                      <p className={cn("text-[10px] font-medium uppercase tracking-widest", isActive ? "text-white/70" : "text-slate-500")}>
                        {v.brandModel}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); setVForm(v); setEditingId(v.id); setShowVehicleModal(true); }}
                        className={cn("w-7 h-7 flex items-center justify-center rounded-lg transition-colors", isActive ? "bg-white/20 text-white" : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10")}
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteVehicle(v.id); }}
                        className={cn("w-7 h-7 flex items-center justify-center rounded-lg transition-colors", isActive ? "bg-white/20 text-white" : "bg-white/5 text-slate-400 hover:text-red-400 hover:bg-red-400/10")}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className={cn("badge-hc flex items-center gap-1", isActive ? "bg-white/20 text-white border-transparent" : "badge-info")}>
                      {(() => { const Icon = getOwnerLabel(v.ownerUnit).icon; return Icon ? <Icon size={8} /> : null; })()}
                      {v.ownerUnit === 'Escritorio_A' ? 'UNIT A' : v.ownerUnit === 'Escritorio_B' ? 'UNIT B' : 'SOCIO'}
                    </span>
                    {pendentes > 0 && (
                      <span className="badge-hc badge-danger animate-pulse flex items-center gap-1">
                        <AlertTriangle size={8} /> INFRAÇÕES
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* PAINEL DE DETALHE */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="card-hc self-start sticky top-4 border-white/10 glow-info">
              {/* Header do Painel */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 pb-6 border-b border-white/5 gap-4">
                <div>
                  <h3 className="subtitle-hc text-blue-400 mb-2 uppercase italic flex items-center gap-2">
                    🚗 {selected.brandModel}
                  </h3>
                  <div className="flex items-center gap-3">
                    <span className="px-4 py-1.5 bg-white text-black rounded-lg text-xs font-black tracking-[0.2em] shadow-xl shadow-white/5 border-2 border-white/20">
                      {selected.plate}
                    </span>
                    <span className="data-hc flex items-center gap-3 text-[10px]">
                          <span className="opacity-20 select-none">/</span> <span className="text-white font-black">{selected.year || 'N/A'}</span> 
                          <span className="opacity-20 select-none">/</span> <span className="text-white font-black">{selected.renavam || 'S/ REN'}</span> 
                          <span className="opacity-20 select-none">/</span> <span className="flex items-center gap-2 text-white font-black uppercase tracking-tighter">{(() => { const Icon = getOwnerLabel(selected.ownerUnit).icon; return Icon ? <Icon size={12} className="text-blue-400" /> : null; })()} {getOwnerLabel(selected.ownerUnit).label}</span>
                        </span>
                  </div>
                </div>
                
                <button
                  onClick={() => setShowTicketModal(true)}
                  className="btn-hc-sm bg-red-600 hover:bg-red-500 text-white border-transparent gap-2"
                >
                  <ShieldAlert size={14} /> Lançar Multa
                </button>
              </div>

              {/* Listagem de Multas do Veículo */}
              <div>
                <div className="flex justify-between items-center mb-6">
                  <p className="data-hc text-slate-500">Histórico de Infrações</p>
                  {selected.tickets.length > 0 && (
                    <span className="badge-hc badge-danger">
                      {selected.tickets.length} OCORRÊNCIAS
                    </span>
                  )}
                </div>

                {selected.tickets.length === 0 ? (
                  <div className="bg-white/5 rounded-xl p-16 border border-white/5 text-center border-dashed">
                    <ShieldCheck size={48} className="mx-auto mb-6 opacity-20 text-emerald-500" />
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Veículo sem multas pendentes</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {selected.tickets.map((t: any) => (
                      <div key={t.id} className="bg-white/[0.03] hover:bg-white/[0.06] p-6 rounded-xl border border-white/5 transition-all flex justify-between items-center group relative overflow-hidden">
                        {t.status !== 'Paga' && <div className="absolute left-0 top-0 w-1 h-full bg-red-500" />}
                        <div className="flex-1">
                          <p className="text-sm font-black text-white uppercase tracking-tight mb-2 italic">{t.infractionCode}</p>
                          <div className="flex items-center gap-4">
                            <p className="data-hc !text-[11px] normal-case bg-white/5 px-2 py-0.5 rounded border border-white/5">
                              {new Date(t.infractionDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                            </p>
                            {t.points && (
                              <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                {t.points} PONTOS
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-3">
                          <p className="text-xl font-black text-white tracking-tighter">{fmt(t.amount)}</p>
                          <StatusBadge status={t.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card-hc border-2 border-dashed border-white/5 flex flex-col items-center justify-center min-h-[400px] text-center p-12 relative overflow-hidden group">
              <div className="absolute inset-0 bg-white/[0.02] opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 relative z-10">
                <Car size={32} className="opacity-30" />
              </div>
              <p className="subtitle-hc mb-1 relative z-10 opacity-50">Selecione um Veículo</p>
              <p className="data-hc max-w-[200px] lowercase relative z-10 opacity-30">Clique em um item da lista para gerenciar infrações</p>
            </div>
          )}
        </div>
      </div>

      {/* MODAL NOVO VEÍCULO */}
      {showVehicleModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-200">
          <div className="card-hc w-full max-w-md p-8 border-white/10 relative overflow-hidden shadow-2xl">
            <h3 className="text-lg font-black text-white mb-6 tracking-tight uppercase">
              {editingId ? 'Editar Veículo' : 'Novo Veículo'}
            </h3>
            
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="data-hc">Placa do Veículo</label>
                <input 
                  required 
                  className="input-hc h-11 text-sm font-black tracking-widest uppercase"
                  placeholder="ABC1234" 
                  value={vForm.plate} 
                  onChange={e => setVForm(f => ({ ...f, plate: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))} 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="data-hc">Marca / Modelo</label>
                  <input 
                    required 
                    className="input-hc h-11 text-sm font-bold"
                    placeholder="Ex: Corolla" 
                    value={vForm.brandModel} 
                    onChange={e => setVForm(f => ({ ...f, brandModel: e.target.value }))} 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">Ano</label>
                  <input 
                    className="input-hc h-11 text-sm font-bold"
                    placeholder="2024" 
                    value={vForm.year} 
                    onChange={e => setVForm(f => ({ ...f, year: e.target.value }))} 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="data-hc">Proprietário</label>
                  <select 
                    className="input-hc h-11 text-sm font-bold appearance-none cursor-pointer"
                    value={vForm.ownerUnit} 
                    onChange={e => setVForm(f => ({ ...f, ownerUnit: e.target.value }))}
                  >
                    <option value="Escritorio_A">Escritório A</option>
                    <option value="Escritorio_B">Escritório B</option>
                    <option value="Pessoal_Socio">Sócio</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">RENAVAM</label>
                  <input 
                    className="input-hc h-11 text-sm font-bold"
                    placeholder="Opcional" 
                    value={vForm.renavam} 
                    onChange={e => setVForm(f => ({ ...f, renavam: e.target.value }))} 
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button 
                  onClick={saveVehicle} 
                  className="flex-1 btn-hc-md"
                >
                  {editingId ? 'Salvar' : 'Cadastrar'}
                </button>
                <button 
                  onClick={() => { setShowVehicleModal(false); setEditingId(null); setVForm({ plate: '', brandModel: '', year: '', ownerUnit: 'Escritorio_A', renavam: '' }); }}
                  className="btn-hc-md bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white px-6"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVA MULTA + OCR */}
      {showTicketModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[100] animate-in zoom-in-95 duration-200">
          <div className="card-hc w-full max-w-md p-8 border-white/10 relative shadow-2xl">
            <h3 className="text-lg font-black text-white mb-6 tracking-tight flex items-center gap-2 uppercase">
              <ShieldAlert size={20} className="text-red-500" /> Multa: <span className="text-red-500 font-extrabold">{selected?.plate}</span>
            </h3>
            
            {/* OCR Button Section */}
            <div className="mb-8 p-6 bg-red-950/20 rounded-xl border border-dashed border-red-500/30 flex justify-between items-center group">
              <div>
                <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1">Extração OCR</p>
                <p className="text-[10px] text-slate-500 font-bold lowercase italic">Via PDF do Auto de Infração</p>
              </div>
              <button 
                disabled={ocrLoading} 
                onClick={() => fileRef.current?.click()} 
                className={cn(
                  "px-6 py-2.5 rounded-xl h-10 border-2 font-black text-[10px] uppercase tracking-widest transition-all shadow-lg",
                  ocrLoading 
                    ? 'bg-white/5 border-white/10 text-slate-500 cursor-not-allowed' 
                    : 'bg-white border-white text-black hover:bg-slate-200'
                )}
              >
                 {ocrLoading ? 'Lendo...' : 'Carregar'}
              </button>
              <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={handleOcr} />
            </div>

            {msg && (
              <div className={cn(
                "mb-5 p-3 rounded-xl text-[10px] font-black uppercase tracking-wider animate-in slide-in-from-top-2",
                msg.includes('❌') ? 'bg-red-900/20 text-red-400' : 'bg-emerald-900/20 text-emerald-400'
              )}>
                {msg}
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="data-hc">Nº do Auto (AIT)</label>
                  <input 
                    required 
                    className="input-hc h-11 text-sm font-black text-white placeholder:text-white/10"
                    placeholder="Ex: 1D12345" 
                    value={tForm.infractionCode} 
                    onChange={e => setTForm(f => ({ ...f, infractionCode: e.target.value }))} 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">Data</label>
                  <input 
                    required 
                    type="date" 
                    className="input-hc h-11 text-xs font-bold text-white selection:bg-blue-500"
                    value={tForm.infractionDate} 
                    onChange={e => setTForm(f => ({ ...f, infractionDate: e.target.value }))} 
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="data-hc">Valor</label>
                  <input 
                    required 
                    type="number" 
                    className="input-hc h-11 text-sm font-black text-red-400"
                    placeholder="0.00" 
                    value={tForm.amount} 
                    onChange={e => setTForm(f => ({ ...f, amount: e.target.value }))} 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">Pontos</label>
                  <input 
                    type="number" 
                    className="input-hc h-11 text-sm font-black text-amber-500 text-center"
                    placeholder="0" 
                    value={tForm.points} 
                    onChange={e => setTForm(f => ({ ...f, points: e.target.value }))} 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="data-hc">Status</label>
                   <select 
                    className="input-hc h-11 text-[11px] font-bold appearance-none cursor-pointer"
                    value={tForm.status} 
                    onChange={e => setTForm(f => ({ ...f, status: e.target.value }))}
                   >
                    <option value="Aberta">Aberta</option>
                    <option value="Recurso">Recurso</option>
                    <option value="Paga">Paga</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/5">
                <button 
                  onClick={saveTicket} 
                  className="flex-1 btn-hc-md bg-red-600 hover:bg-red-500 text-white border-transparent"
                >
                  Confirmar
                </button>
                <button 
                  onClick={() => setShowTicketModal(false)}
                  className="btn-hc-md bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white px-6"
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
