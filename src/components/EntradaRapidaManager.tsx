'use client';
import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function EntradaRapidaManager() {
  const [items, setItems] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]); 
  const [form, setForm] = useState({
    unitKey: 'Escritorio_A', typeKey: 'Fixo', groupLabel: '', 
    label: '', emoji: '', categoryName: '', categoryGroup: 'ESCRITORIO', 
    categoryType: 'Fixa', categorySubcategory: '', impactRisk: 3, 
    isRecurrency: false, riskType: ''
  });
  const [saving, setSaving] = useState(false);

  const loadItems = () => fetch('/api/cascade/items').then(r => r.json()).then(setItems);
  const loadCats = () => fetch('/api/categories').then(r => r.json()).then(setCats);

  useEffect(() => { loadItems(); loadCats(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/cascade/items', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (res.ok) {
      setForm({ ...form, label: '', emoji: '', riskType: '', impactRisk: 1 }); 
      loadItems();
    }
    setSaving(false);
  };

  const del = async (id: string) => {
    if (!confirm('Excluir este botão?')) return;
    await fetch(`/api/cascade/items/${id}`, { method: 'DELETE' });
    loadItems();
  };

  return (
    <div className="fade-in max-w-5xl mx-auto py-8">
      <form onSubmit={submit} className="card-hc mb-12 relative overflow-hidden group border-white/10 glow-info">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110 opacity-30"></div>
        
        <h3 className="title-hc mb-8 flex items-center gap-3 uppercase italic text-blue-400 text-lg font-black tracking-tight">
          <Plus size={24} className="text-blue-500" /> Novo Botão de Entrada Rápida
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="space-y-1.5">
            <label className="data-hc ml-1">1. Unidade (Destino)</label>
            <select className="input-hc h-11 appearance-none" value={form.unitKey} onChange={e => setForm({ ...form, unitKey: e.target.value })}>
              <option value="Escritorio_A">Escritório A</option>
              <option value="Escritorio_B">Escritório B</option>
              <option value="Pessoal_Socio">Pessoal do Sócio</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="data-hc ml-1">2. Tipo</label>
            <select className="input-hc h-11 appearance-none" value={form.typeKey} onChange={e => setForm({ ...form, typeKey: e.target.value })}>
              <option value="Fixo">Custo Fixo</option>
              <option value="Variavel">Custo Variável</option>
              <option value="Risco_Critico">Risco Crítico🚨</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="data-hc ml-1">3. Grupo *</label>
            <input required className="input-hc h-11" placeholder="Ex: Operacional" value={form.groupLabel} onChange={e => setForm({ ...form, groupLabel: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="data-hc ml-1">4. Nome do Botão *</label>
            <input required className="input-hc h-11" placeholder="Ex: Internet" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} />
          </div>
        </div>

        <div className="bg-white/5 p-8 rounded-xl border border-white/5 mb-10 shadow-inner">
          <p className="data-hc text-blue-400 mb-6 font-black tracking-widest flex items-center gap-2">
             <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" /> 🔗 VÍNCULO COM CATEGORIA NO RELATÓRIO
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-1 space-y-2">
              <label className="data-hc ml-1">Nome da Categoria *</label>
              <input required className="input-hc h-11 text-sm font-bold" placeholder="Ex: Conta de Luz" value={form.categoryName} onChange={e => setForm({ ...form, categoryName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="data-hc ml-1">Grupo Categoria</label>
              <select className="input-hc h-11 text-xs appearance-none cursor-pointer" value={form.categoryGroup} onChange={e => setForm({ ...form, categoryGroup: e.target.value })}>
                <option value="ESCRITORIO">ESCRITÓRIO</option>
                <option value="PESSOAL">PESSOAL</option>
                <option value="COMPARTILHADO">COMPARTILHADO</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="data-hc ml-1">Tipo Categoria</label>
              <select className="input-hc h-11 text-xs appearance-none cursor-pointer" value={form.categoryType} onChange={e => setForm({ ...form, categoryType: e.target.value })}>
                <option value="Fixa">Fixa</option>
                <option value="Variavel_Fixa">Variável Fixa</option>
                <option value="Variavel_Risco">Variável Risco</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="data-hc ml-1">Subcategoria</label>
              <input required className="input-hc h-11 text-sm font-bold" placeholder="Ex: Consumo" value={form.categorySubcategory} onChange={e => setForm({ ...form, categorySubcategory: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-6">
          <div className="space-y-1.5 w-24">
            <label className="data-hc ml-1">Emoji</label>
            <input className="input-hc h-11 text-center text-xl" placeholder="💡" value={form.emoji} onChange={e => setForm({ ...form, emoji: e.target.value })} />
          </div>
          <div className="space-y-1.5 w-32">
            <label className="data-hc ml-1 font-black">Risco (1 a 5)</label>
            <input type="number" min="1" max="5" className="input-hc h-11 text-center font-black" value={form.impactRisk} onChange={e => setForm({ ...form, impactRisk: Number(e.target.value) })} />
          </div>
          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <label className="data-hc ml-1">Tipo de Risco Especial</label>
            <select className="input-hc h-11 appearance-none" value={form.riskType} onChange={e => setForm({ ...form, riskType: e.target.value })}>
              <option value="">Nenhum (Comum)</option>
              <option value="fine">Multa de Trânsito 🚗</option>
              <option value="protest">Protesto em Cartório ⚖</option>
            </select>
          </div>
          <div className="flex items-center gap-2 pb-3">
            <input type="checkbox" className="w-5 h-5 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 transition-all cursor-pointer" checked={form.isRecurrency} onChange={e => setForm({ ...form, isRecurrency: e.target.checked })} />
            <label className="text-xs font-bold text-slate-500 uppercase tracking-tight">Recorrência?</label>
          </div>
          <button type="submit" disabled={saving} className="btn-hc-md bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-600/20 ml-auto h-11 px-8">
            {saving ? '⏳ Salvando...' : '+ Criar Botão'}
          </button>
        </div>
      </form>

      {/* Lista de Itens */}
      <div className="card-hc !p-0 overflow-hidden shadow-2xl border-white/5">
        <div className="bg-white/5 px-8 py-6 border-b border-white/10 flex justify-between items-center backdrop-blur-sm">
          <h3 className="subtitle-hc uppercase italic text-blue-400 font-black tracking-widest text-base">Botões Cadastrados</h3>
          <span className="badge-hc badge-info px-4 py-1.5 rounded-lg">{items.length} botões</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="table-hc !shadow-none !border-none">
            <thead>
              <tr>
                {['Emoji', 'Botão', 'Caminho (Unidade / Tipo / Grupo)', 'Vínculo Categoria', 'Ações'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map(i => (
                <tr key={i.id} className="hover:bg-white/[0.03] transition-colors group">
                  <td className="text-2xl w-20 text-center py-6">{i.emoji || '📂'}</td>
                  <td className="font-bold text-white py-6">{i.label}</td>
                  <td className="py-6">
                    <div className="flex items-center gap-2 data-hc !text-[10px]">
                      <span className="text-blue-400 font-black tracking-widest">
                        {i.unitKey.replace('Escritorio_A', 'UNID A').replace('Escritorio_B', 'UNID B').replace('Pessoal_Socio', 'SOCIO')}
                      </span> 
                      <span className="text-white/10">/</span> 
                      <span className="text-slate-300 font-bold">{i.typeKey}</span> 
                      <span className="text-white/10">/</span> 
                      <span className="italic text-slate-500 font-medium">{i.groupLabel}</span>
                    </div>
                  </td>
                  <td className="text-xs py-6">
                    <div className="flex items-center gap-2">
                       <span className="font-black text-blue-400 uppercase tracking-tight">{i.categoryName}</span>
                       <span className="text-white/10">›</span>
                       <span className="text-slate-500 font-medium italic">{i.categorySubcategory}</span>
                    </div>
                  </td>
                  <td className="py-6 pr-8 text-right">
                    <button onClick={() => del(i.id)} className="btn-hc-icon hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100">
                       🗑️
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-20 text-center data-hc lowercase italic">Nenhum botão configurado</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
