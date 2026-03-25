'use client';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Building2, User, Plus, Trash2, Settings, Scale } from 'lucide-react';

export default function UnidadesPage() {
  const [units, setUnits] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', type: 'PJ' });
  const [editId, setEditId] = useState<string|null>(null);

  const load = () => fetch('/api/units').then(r => r.json()).then(setUnits);
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editId ? `/api/units/${editId}` : '/api/units';
    await fetch(url, { method: editId ? 'PUT' : 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form) });
    setForm({ name: '', type: 'PJ' }); setEditId(null); load();
  };

  const del = async (id:string) => { if(!confirm('Excluir unidade? Passivos vinculados podem ser afetados.')) return; await fetch(`/api/units/${id}`,{method:'DELETE'}); load(); };

  return (
    <div className="fade-in max-w-[1200px] mx-auto pb-12 text-white">
      <div className="mb-12">
        <h2 className="title-hc flex items-center gap-3 text-3xl font-black tracking-tighter uppercase italic"><Building2 className="text-blue-500 fill-blue-500/10" size={32} /> Unidades / Centros</h2>
        <p className="data-hc mt-2 lowercase text-slate-500 font-medium tracking-widest italic opacity-60">Gerenciamento de Núcleos Operacionais e Centros de Custo</p>
      </div>

      <form onSubmit={submit} className="card-hc !p-8 border-white/5 bg-white/[0.02] mb-12 flex flex-wrap gap-8 items-end shadow-2xl">
        <div className="flex-[2] min-w-[280px] space-y-2">
          <label className="data-hc text-slate-500 ml-1">Nome da Unidade *</label>
          <input required className="input-hc h-12 text-sm font-bold placeholder:text-slate-800" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ex: Escritório Unidade A"/>
        </div>
        <div className="flex-1 min-w-[180px] space-y-2">
          <label className="data-hc text-slate-500 ml-1">Tipo</label>
          <select className="input-hc h-12 text-xs font-black appearance-none" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
            <option value="PJ">🏢 Pessoa Jurídica (PJ)</option>
            <option value="PF">👤 Pessoa Física (PF)</option>
          </select>
        </div>
        <button type="submit" className="btn-hc-md bg-blue-600 hover:bg-blue-500 text-white px-10 gap-2 shadow-xl shadow-blue-600/30">
          {editId ? <Settings size={18} /> : <Plus size={18} />}
          {editId ? 'Salvar Edição' : 'Cadastrar Unidade'}
        </button>
      </form>

      <div className="card-hc !p-0 border-white/5 overflow-hidden shadow-2xl bg-white/[0.01]">
        <table className="table-hc">
          <thead>
            <tr>
              {['Nome da Unidade','Tipo de Gestão','Ações'].map(h=>(
                <th key={h} className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.03]">
            {units.length === 0 && (
              <tr>
                <td colSpan={3} className="px-6 py-20 text-center">
                   <Building2 size={40} className="mx-auto mb-4 opacity-10" />
                   <p className="text-slate-600 font-black uppercase tracking-[0.2em] text-[10px]">Nenhuma unidade cadastrada no sistema</p>
                </td>
              </tr>
            )}
            {units.map((u:any)=>(
              <tr key={u.id} className="hover:bg-white/[0.02] transition-colors group">
                <td className="px-8 py-6">
                  <p className="font-black text-white text-base uppercase tracking-tight italic">{u.name}</p>
                </td>
                <td className="px-8 py-6">
                  <span className={cn(
                    "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border shadow-sm",
                    u.type === 'PJ' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  )}>
                    {u.type === 'PJ' ? '🏢 Pessoa Jurídica' : '👤 Pessoa Física'}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex gap-2">
                    <button onClick={()=>{setForm({name:u.name,type:u.type});setEditId(u.id);}} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-blue-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Editar"><Settings size={16} /></button>
                    <button onClick={()=>del(u.id)} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-red-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Excluir"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
