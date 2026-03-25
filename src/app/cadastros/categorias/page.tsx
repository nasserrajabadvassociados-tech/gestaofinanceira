'use client';
import { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, Settings, Zap, List } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CategoriasPage() {
  const [cats, setCats] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', group: 'ESCRITORIO', type: 'Fixa', subcategory: '' });
  const [editId, setEditId] = useState<string|null>(null);
  const [activeTab, setActiveTab] = useState<'geral' | 'entrada-rapida'>('geral');

  // Dynamic import for the Manager to avoid hydration mismatch if any
  const EntradaRapidaManager = require('@/components/EntradaRapidaManager').default;

  const load = () => fetch('/api/categories').then(r => r.json()).then(setCats);
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editId ? `/api/categories/${editId}` : '/api/categories';
    await fetch(url, { method: editId ? 'PUT' : 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(form) });
    setForm({ name:'', group:'ESCRITORIO', type:'Fixa', subcategory:'' }); setEditId(null); load();
  };

  const del = async (id:string) => { if(!confirm('Excluir categoria?')) return; await fetch(`/api/categories/${id}`,{method:'DELETE'}); load(); };

  const grouped = cats.reduce((acc:Record<string,any[]>,c:any) => { acc[c.group]=[...(acc[c.group]||[]),c]; return acc; },{});

  return (
    <div className="fade-in max-w-[1200px] mx-auto pb-12 text-white">
      <div className="flex justify-between items-end mb-12">
        <div>
          <h2 className="title-hc flex items-center gap-3 text-3xl font-black tracking-tighter uppercase italic"><Tag className="text-orange-500 fill-orange-500/10" size={32} /> Plano de Categorias</h2>
          <p className="data-hc mt-2 lowercase text-slate-500 font-medium tracking-widest italic opacity-60">Organização Visual · Centros de Custo · Botões de Acesso</p>
        </div>
      </div>

      {/* Tabs de Navegação */}
      <div className="flex gap-4 mb-10 p-1.5 bg-white/[0.03] rounded-xl border border-white/5 w-fit">
        <button 
          type="button" 
          onClick={() => setActiveTab('geral')} 
          className={cn(
            "px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2",
            activeTab === 'geral' 
              ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/30' 
              : 'text-slate-500 hover:text-white hover:bg-white/5'
          )}
        >
          <List size={14} /> Categorias Gerais
        </button>
        <button 
          type="button" 
          onClick={() => setActiveTab('entrada-rapida')} 
          className={cn(
            "px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2",
            activeTab === 'entrada-rapida' 
              ? 'bg-orange-600 text-white shadow-xl shadow-orange-600/30' 
              : 'text-slate-500 hover:text-white hover:bg-white/5'
          )}
        >
          <Zap size={14} /> Cardápio Entrada Rápida
        </button>
      </div>

      {activeTab === 'geral' && (
        <>
          <form onSubmit={submit} className="card-hc !p-8 border-white/5 bg-white/[0.02] mb-12 flex flex-wrap gap-6 items-end shadow-2xl">
            <div className="flex-[2] min-w-[240px] space-y-2">
              <label className="data-hc text-slate-500 ml-1">Nome da Categoria *</label>
              <input required className="input-hc h-12 text-sm font-bold placeholder:text-slate-800" placeholder="Ex: Energia Elétrica" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} />
            </div>
            <div className="flex-1 min-w-[160px] space-y-2">
              <label className="data-hc text-slate-500 ml-1">Grupo *</label>
              <select className="input-hc h-12 text-xs font-black appearance-none" value={form.group} onChange={e=>setForm({...form,group:e.target.value})}>
                {['PESSOAL','ESCRITORIO','COMPARTILHADO'].map(g=><option key={g}>{g}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[180px] space-y-2">
              <label className="data-hc text-slate-500 ml-1">Tipo *</label>
              <select className="input-hc h-12 text-xs font-black appearance-none" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
                {['Fixa','Variavel_Fixa','Variavel_Risco','Operacional'].map(t=><option key={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[160px] space-y-2">
              <label className="data-hc text-slate-500 ml-1">Subcategoria *</label>
              <input required className="input-hc h-12 text-sm font-bold placeholder:text-slate-800" placeholder="Ex: Automóveis..." value={form.subcategory} onChange={e=>setForm({...form,subcategory:e.target.value})} />
            </div>
            <button type="submit" className="btn-hc-md bg-blue-600 hover:bg-blue-500 text-white px-8 gap-2 shadow-xl shadow-blue-600/30">
              {editId ? <Settings size={18} /> : <Plus size={18} />}
              {editId ? 'Salvar' : 'Cadastrar'}
            </button>
          </form>

          {Object.entries(grouped).map(([group, items]) => (
            <div key={group} className="mb-10">
              <div className="flex items-center gap-3 mb-4 ml-2">
                <div className="h-4 w-1 bg-orange-500 rounded-full" />
                <h3 className="text-sm font-black text-orange-500 uppercase tracking-[0.2em] italic">{group}</h3>
              </div>
              <div className="card-hc !p-0 border-white/5 overflow-hidden shadow-xl bg-white/[0.01]">
                <table className="table-hc">
                  <thead>
                    <tr>
                      {['Nome Identificador', 'Tipo de Gasto', 'Subcategoria', 'Ações'].map(h => (
                        <th key={h} className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {(items as any[]).map(c => (
                      <tr key={c.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-6 py-4">
                          <p className="font-black text-white text-sm uppercase tracking-tight italic">{c.name}</p>
                        </td>
                        <td className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest italic opacity-60">
                          {c.type.replace('_', ' ')}
                        </td>
                        <td className="px-6 py-4 text-[10px] font-black text-blue-500/60 uppercase tracking-widest leading-none">
                          {c.subcategory}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <button onClick={() => { setForm({ name: c.name, group: c.group, type: c.type, subcategory: c.subcategory }); setEditId(c.id); }} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-blue-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Editar"><Settings size={16} /></button>
                            <button onClick={() => del(c.id)} className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-red-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" title="Excluir"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </>
      )}

      {activeTab === 'entrada-rapida' && <EntradaRapidaManager />}
    </div>
  );
}
