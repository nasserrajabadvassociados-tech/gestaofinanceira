'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Trash2, 
  Handshake, 
  Settings, 
  DollarSign 
} from 'lucide-react';
import ConfirmationModal from '@/components/ConfirmationModal';

const PAYER_UNITS = ['Escritorio_A', 'Escritorio_B', 'Pessoal_Socio'];
const PAYER_LABELS: Record<string, string> = { Escritorio_A: 'Escritório A', Escritorio_B: 'Escritório B', Pessoal_Socio: 'Pessoal do Sócio' };
const LEGAL_TYPES = ['Custas_Processuais', 'Assinaturas_Tokens', 'OAB', 'Operacional_Escritorio'];
const STATUS_OPTS = ['Aberto', 'Vencido', 'Negociado', 'Pago'];
const CRITICALITY_COLORS: Record<string, string> = { CRÍTICO: '#ef4444', ALTO: '#f97316', MÉDIO: '#eab308', BAIXO: '#3b82f6', PAGO: '#6b7280' };

const emptyForm = {
  description: '', originalValue: '', dueDate: '', status: 'Aberto',
  unitId: '', categoryId: '', payerUnit: '', fundSource: '', legalType: '',
  impactRisk: '1', contactHistory: '', isShared: false, sharePercent: '50',
};

export default function PassivosPage() {
  const [liabilities, setLiabilities] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [filterUnit, setFilterUnit] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [contactEdit, setContactEdit] = useState<{ id: string; value: string } | null>(null);
  const [modal, setModal] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void; isDanger?: boolean }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const loadData = useCallback(() => {
    const qs = new URLSearchParams();
    if (filterUnit) qs.set('payerUnit', filterUnit);
    if (filterStatus) qs.set('status', filterStatus);
    fetch(`/api/liabilities?${qs}`).then(r => r.json()).then(setLiabilities);
  }, [filterUnit, filterStatus]);

  useEffect(() => {
    fetch('/api/units').then(r => r.json()).then(setUnits);
    fetch('/api/categories').then(r => r.json()).then(setCategories);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const f = (k: string, v: unknown) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const payload: Record<string, unknown> = {
      description: form.description, originalValue: form.originalValue, dueDate: form.dueDate,
      status: form.status, unitId: form.unitId, categoryId: form.categoryId,
      payerUnit: form.payerUnit, fundSource: form.fundSource, legalType: form.legalType,
      impactRisk: form.impactRisk, contactHistory: form.contactHistory,
      isShared: form.isShared, sharePercent: form.isShared ? form.sharePercent : null,
    };

    const url = editId ? `/api/liabilities/${editId}` : '/api/liabilities';
    const method = editId ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    setForm({ ...emptyForm }); setEditId(null); setShowForm(false); setLoading(false); loadData();
  };

  const handleDelete = (id: string, contactHistory?: string) => {
    if (contactHistory && contactHistory.includes('[QUOTE_IDS:')) {
      setModal({
        open: true,
        isDanger: true,
        title: 'Devolver p/ Compras?',
        message: 'Este passivo foi gerado pela Central de Compras. Deseja DEVOLVER os itens para a aba de Pendentes ou apenas excluir o registro?',
        onConfirm: () => performDelete(id, true),
      });
    } else {
      setModal({
        open: true,
        isDanger: true,
        title: 'Excluir Passivo?',
        message: 'Tem certeza que deseja excluir este Passivo? Ele poderá ser restaurado futuramente (Soft-Delete).',
        onConfirm: () => performDelete(id, false),
      });
    }
  };

  const performDelete = async (id: string, restore: boolean) => {
    await fetch(`/api/liabilities/${id}?restoreCompras=${restore}`, { method: 'DELETE' });
    setModal({ ...modal, open: false });
    loadData();
  };

  const handleDuplicate = (item: any) => {
    setForm({
      ...emptyForm, description: item.description, originalValue: String(item.originalValue),
      unitId: item.unitId, categoryId: item.categoryId, payerUnit: item.payerUnit,
      fundSource: item.fundSource || '', legalType: item.legalType || '',
      impactRisk: String(item.impactRisk), isShared: item.isShared, sharePercent: String(item.sharePercent || '50'),
      dueDate: '',
    });
    setEditId(null); setShowForm(true);
  };

  const handleEdit = (item: any) => {
    setForm({
      description: item.description, originalValue: String(item.originalValue), dueDate: item.dueDate?.slice(0, 10),
      status: item.status, unitId: item.unitId, categoryId: item.categoryId,
      payerUnit: item.payerUnit, fundSource: item.fundSource || '', legalType: item.legalType || '',
      impactRisk: String(item.impactRisk), contactHistory: item.contactHistory || '',
      isShared: item.isShared, sharePercent: String(item.sharePercent || '50'),
    });
    setEditId(item.id); setShowForm(true);
  };

  const saveContact = async (id: string) => {
    if (!contactEdit) return;
    await fetch(`/api/liabilities/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contactHistory: contactEdit.value }) });
    setContactEdit(null); loadData();
  };

  const groupedCats = categories.reduce((acc: Record<string, any[]>, cat: any) => {
    acc[cat.subcategory] = [...(acc[cat.subcategory] || []), cat];
    return acc;
  }, {});

  return (
    <div className="fade-in max-w-[1400px] mx-auto pb-12 text-white">
      <div className="flex justify-between items-end mb-12">
        <div>
          <h2 className="title-hc text-red-500 flex items-center gap-3 text-3xl font-black tracking-tighter uppercase italic">💸 Gestão de Passivos</h2>
          <p className="data-hc mt-2 lowercase text-slate-500 font-medium tracking-widest italic opacity-60">Monitoramento de Dívidas · Haircut · Fluxo de Caixa</p>
        </div>
        <button 
          className="btn-hc-md bg-red-600 hover:bg-red-500 text-white shadow-2xl shadow-red-600/30 px-8 gap-2"
          onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ ...emptyForm }); }}
        >
          {showForm ? '✕ Cancelar' : '➕ Novo Passivo'}
        </button>
      </div>

      {/* FILTROS */}
      <div className="flex gap-4 mb-10 card-hc !p-5 border-white/5 bg-white/[0.02]">
        <select className="input-hc h-11 text-[10px]" value={filterUnit} onChange={e => setFilterUnit(e.target.value)}>
          <option value="">Todas as Unidades</option>
          {PAYER_UNITS.map(u => <option key={u} value={u}>{PAYER_LABELS[u]}</option>)}
        </select>
        <select className="input-hc h-11 text-[10px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Qualquer Status</option>
          {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={loadData} className="px-6 h-11 hover:bg-white/5 text-slate-500 hover:text-white text-[9px] font-black uppercase tracking-[0.2em] transition-all rounded-lg border border-transparent hover:border-white/5">
          ↺ Sincronizar
        </button>
      </div>

      {/* FORMULÁRIO */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card-hc !p-12 border-red-500/10 glow-danger mb-16 animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4 mb-10 border-b border-white/5 pb-8">
             <div className="w-12 h-12 bg-red-600/10 rounded-lg flex items-center justify-center text-red-500 font-black border border-red-500/20 shadow-lg">
               {editId ? '✎' : '+'}
             </div>
             <h3 className="text-2xl font-black text-white uppercase italic tracking-tight">{editId ? 'Editar Detalhes do Passivo' : 'Protocolar Novo Passivo'}</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Descrição do Gasto *</label>
              <input required className="input-hc h-14 text-sm font-bold placeholder:text-slate-800" placeholder="Ex: NF 1234 – Aluguel" value={form.description} onChange={e => f('description', e.target.value)} />
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Valor Original (R$) *</label>
              <div className="relative">
                <input required type="number" step="0.01" className="input-hc h-14 text-xl font-black text-red-500 pr-12" value={form.originalValue} onChange={e => f('originalValue', e.target.value)} />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-red-900 opacity-40">BRL</span>
              </div>
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1 font-black">Vencimento *</label>
              <input required type="date" className="input-hc h-14 text-sm font-black uppercase tracking-[0.1em] cursor-pointer" value={form.dueDate} onChange={e => f('dueDate', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Unidade Favorecida *</label>
              <select required className="input-hc h-14 text-xs font-black appearance-none" value={form.unitId} onChange={e => f('unitId', e.target.value)}>
                <option value="">Selecione</option>
                {units.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Unidade Pagadora *</label>
              <select required className="input-hc h-14 text-xs font-black appearance-none" value={form.payerUnit} onChange={e => f('payerUnit', e.target.value)}>
                <option value="">Selecione</option>
                {PAYER_UNITS.map(u => <option key={u} value={u}>{PAYER_LABELS[u]}</option>)}
              </select>
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Categoria *</label>
              <select required className="input-hc h-14 text-xs font-black appearance-none" value={form.categoryId} onChange={e => f('categoryId', e.target.value)}>
                <option value="">Selecione</option>
                {Object.entries(groupedCats).map(([sub, cats]) => (
                  <optgroup key={sub} label={`── ${sub}`} className="bg-slate-900">
                    {(cats as any[]).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Status de Pagamento</label>
              <select className="input-hc h-14 text-xs font-black appearance-none" value={form.status} onChange={e => f('status', e.target.value)}>
                {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Tipo Jurídico</label>
              <select className="input-hc h-14 text-xs font-black appearance-none" value={form.legalType} onChange={e => f('legalType', e.target.value)}>
                <option value="">Nenhum / Não Classificado</option>
                {LEGAL_TYPES.map(t => <option key={t} value={t}>{t.replaceAll('_', ' ')}</option>)}
              </select>
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Origem do Recurso</label>
              <input className="input-hc h-14 text-xs font-bold" placeholder="Ex: Conta PJ, Cartão" value={form.fundSource} onChange={e => f('fundSource', e.target.value)} />
            </div>
            <div className="space-y-2.5">
              <label className="data-hc text-slate-500 ml-1">Severidade (1-5)</label>
              <input type="number" min={1} max={5} className="input-hc h-14 text-base font-black text-center" value={form.impactRisk} onChange={e => f('impactRisk', e.target.value)} />
            </div>
            <div className="flex flex-col justify-end">
               <div className="flex items-center h-14 px-6 bg-white/[0.03] rounded-xl border border-white/5 gap-5 transition-all hover:bg-white/[0.06]">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input type="checkbox" className="w-5 h-5 rounded border-white/20 transform accent-red-600 bg-transparent" checked={form.isShared} onChange={e => f('isShared', e.target.checked)} />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-red-500 transition-colors">Taxa A+B</span>
                  </label>
                  {form.isShared && (
                    <div className="flex items-center gap-2">
                       <input type="number" min={0} max={100} className="w-14 bg-transparent text-xs font-black text-red-500 border-b-2 border-red-500/30 outline-none text-center" placeholder="% A" value={form.sharePercent} onChange={e => f('sharePercent', e.target.value)} />
                       <span className="text-[9px] font-black text-slate-600 uppercase">%</span>
                    </div>
                  )}
               </div>
            </div>
          </div>

          <div className="space-y-3 mb-12">
            <label className="data-hc text-slate-500 ml-1 uppercase italic tracking-widest">Notas de Negociação e Histórico</label>
            <textarea className="w-full px-6 py-5 bg-white/[0.03] border border-white/10 rounded-xl focus:ring-8 focus:ring-red-500/10 focus:border-red-500 outline-none transition-all text-xs font-medium min-h-[140px] text-white placeholder:text-slate-800" placeholder="Registre aqui propostas de haircut, conversas com credores ou detalhes técnicos do título..." value={form.contactHistory} onChange={e => f('contactHistory', e.target.value)} />
          </div>

          <button type="submit" disabled={loading} className="w-full py-6 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[12px] font-black uppercase tracking-[0.3em] shadow-2xl shadow-red-600/30 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3">
            {loading ? '⏳ Sincronizando Dados no Banco...' : editId ? '✓ Salvar Alterações Protocoladas' : '➕ Confirmar Lançamento no Fluxo'}
          </button>
        </form>
      )}

      {/* TABELA */}
      <div className="card-hc !p-0 border-white/5 overflow-hidden shadow-2xl">
        <table className="table-hc">
          <thead>
            <tr>
              {['Descrição', 'Valor', 'Vencimento', 'Dias', 'Unidade', 'Risco', 'Status', 'Ações'].map(h => (
                <th key={h} className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.03]">
            {liabilities.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-20 text-center">
                   <DollarSign size={40} className="mx-auto mb-4 opacity-10" />
                   <p className="text-slate-600 font-black uppercase tracking-[0.2em] text-[10px]">Nenhuma obrigação protocolada no sistema</p>
                </td>
              </tr>
            )}
            {liabilities.map((item: any) => {
              const critLevels: Record<string, [string, string, string]> = {
                CRÍTICO: ['bg-red-500/10', 'text-red-500', 'border-red-500/20'],
                ALTO: ['bg-orange-500/10', 'text-orange-500', 'border-orange-500/20'],
                MÉDIO: ['bg-yellow-500/10', 'text-yellow-500', 'border-yellow-500/20'],
                BAIXO: ['bg-blue-500/10', 'text-blue-500', 'border-blue-500/20'],
                PAGO: ['bg-slate-500/10', 'text-slate-500', 'border-slate-500/20'],
              };
              const [critBg, critText, critBord] = critLevels[item.criticality?.level] || ['bg-slate-500/10', 'text-slate-500', 'border-slate-500/20'];

              const statusColors: Record<string, [string, string, string]> = {
                Pago: ['bg-emerald-500/10', 'text-emerald-500', 'border-emerald-500/20'],
                Vencido: ['bg-red-500/10', 'text-red-500', 'border-red-500/20'],
                Negociado: ['bg-orange-500/10', 'text-orange-500', 'border-orange-500/20'],
                Aberto: ['bg-blue-500/10', 'text-blue-500', 'border-blue-500/20'],
              };
              const [statBg, statText, statBord] = statusColors[item.status] || ['bg-slate-500/10', 'text-slate-500', 'border-slate-500/20'];

              return (
                <React.Fragment key={item.id}>
                  <tr className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-6">
                      <p className="font-black text-white text-sm mb-2 uppercase tracking-tight italic">{item.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {item.trafficTicket?.vehicle?.plate && (
                          <span className="text-[9px] font-black text-orange-400 bg-orange-400/10 px-2 py-0.5 rounded-lg uppercase tracking-tight border border-orange-400/20">🚗 {item.trafficTicket.vehicle.plate}</span>
                        )}
                        {item.protest && (
                          <span className="text-[9px] font-black text-red-400 bg-red-400/10 px-2 py-0.5 rounded-lg uppercase tracking-tight border border-red-400/20 italic">⚖ Protesto</span>
                        )}
                        {item.isShared && (
                          <span className="text-[9px] font-black text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-lg uppercase tracking-tight border border-blue-400/20">⚖ A+B {Math.round(item.sharePercent*100)}%</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                       <p className="text-base font-black text-white tracking-tighter">R$ {item.updatedValue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </td>
                    <td className="px-6 py-6 text-xs font-black text-slate-500 uppercase tracking-widest italic opacity-60">
                      {new Date(item.dueDate).toLocaleDateString('pt-BR')}
                    </td>
                    <td className={`px-6 py-6 text-sm font-black italic tracking-tighter ${item.daysOverdue > 0 ? 'text-red-500 glow-danger' : 'text-emerald-500'}`}>
                      {item.daysOverdue > 0 ? `+${item.daysOverdue}D` : `${item.daysOverdue}D`}
                    </td>
                    <td className="px-6 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest leading-tight">
                      {PAYER_LABELS[item.payerUnit]?.replace('Escritório ', 'ESC ') || item.payerUnit}
                    </td>
                    <td className="px-6 py-6">
                      <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] border ${critBg} ${critText} ${critBord} shadow-sm`}>
                        {item.criticality?.level}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                      <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] border ${statBg} ${statText} ${statBord} shadow-sm`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex gap-2 items-center">
                        <button onClick={() => handleEdit(item)} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-blue-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Editar"><Settings size={16} /></button>
                        <button onClick={() => handleDuplicate(item)} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-emerald-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Duplicar"><Plus size={16} /></button>
                        <button onClick={() => handleDelete(item.id, item.contactHistory)} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-red-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Excluir"><Trash2 size={16} /></button>
                        <button 
                          onClick={() => setContactEdit(contactEdit?.id === item.id ? null : { id: item.id, value: item.contactHistory || '' })} 
                          className={`w-10 h-10 rounded-lg border shadow-sm transition-all flex items-center justify-center ${contactEdit?.id === item.id ? 'bg-orange-600 text-white border-orange-600' : 'bg-white/5 text-slate-400 hover:text-white hover:bg-orange-600 border-white/5'}`} 
                          title="Negociação"
                        >
                          <Handshake size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {contactEdit?.id === item.id && (
                    <tr key={`contact-${item.id}`} className="bg-orange-600/[0.02]">
                      <td colSpan={8} className="px-12 py-8 border-x-4 border-orange-600 animate-in fade-in duration-500">
                        <div className="flex flex-col gap-6 bg-white/[0.03] p-10 rounded-xl shadow-2xl border border-orange-600/20 backdrop-blur-sm">
                           <div className="flex items-center gap-4 mb-4">
                             <div className="w-12 h-12 bg-orange-600/10 rounded-lg flex items-center justify-center text-orange-500 border border-orange-600/20 font-black">
                               <Handshake size={28} />
                             </div>
                             <div>
                               <h4 className="text-[11px] font-black text-orange-500 uppercase tracking-[0.3em] leading-none mb-1">Central de Negociação</h4>
                               <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest italic opacity-60">Histórico de Acordos e Haircuts</p>
                             </div>
                           </div>
                           <textarea 
                             className="w-full px-6 py-5 bg-white/[0.02] border border-white/10 rounded-xl focus:ring-8 focus:ring-orange-500/10 focus:border-orange-500 outline-none transition-all text-xs font-medium min-h-[160px] text-white placeholder:text-slate-800" 
                             value={contactEdit?.value ?? ''} 
                             onChange={e => contactEdit && setContactEdit({ ...contactEdit, value: e.target.value })} 
                             placeholder="Registre aqui o histórico de negociação, propostas encaminhadas, contra-ofertas e promessas de pagamento..." 
                           />
                           <div className="flex justify-end gap-3 mt-4">
                              <button className="btn-hc-md bg-orange-600 hover:bg-orange-500 text-white shadow-2xl shadow-orange-600/30 px-10" onClick={() => saveContact(item.id)}>Salvar Histórico</button>
                              <button className="btn-hc-md bg-white/5 text-slate-500 hover:text-white px-8" onClick={() => setContactEdit(null)}>Fechar</button>
                           </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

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
