'use client';
import { useState, useEffect } from 'react';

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
    <div className="fade-in">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <div><h2 style={{fontSize:24,fontWeight:700}}>Plano de Contas / Categorias</h2><p style={{color:'var(--text-secondary)',marginTop:4}}>Gerencie os grupos e botões de despesa</p></div>
      </div>

      {/* Tabs de Navegação */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        <button type="button" onClick={() => setActiveTab('geral')} style={{ padding: '10px 18px', borderRadius: 8, background: activeTab === 'geral' ? 'var(--accent-color)' : 'rgba(255,255,255,0.05)', color: activeTab === 'geral' ? '#fff' : 'var(--text-secondary)', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.15s' }}>
          Categorias Gerais
        </button>
        <button type="button" onClick={() => setActiveTab('entrada-rapida')} style={{ padding: '10px 18px', borderRadius: 8, background: activeTab === 'entrada-rapida' ? 'var(--accent-color)' : 'rgba(255,255,255,0.05)', color: activeTab === 'entrada-rapida' ? '#fff' : 'var(--text-secondary)', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.15s' }}>
          Cardápio Entrada Rápida ⚡
        </button>
      </div>

      {activeTab === 'geral' && (
        <>
          <form onSubmit={submit} className="glass-panel" style={{marginBottom:24,display:'flex',gap:16,flexWrap:'wrap',alignItems:'flex-end'}}>
            <div style={{flex:2,minWidth:200}}><label>Nome da Categoria *</label><input required className="input-base" placeholder="Ex: Energia Elétrica" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></div>
            <div style={{flex:1,minWidth:140}}><label>Grupo *</label>
              <select className="input-base select-base" value={form.group} onChange={e=>setForm({...form,group:e.target.value})}>
                {['PESSOAL','ESCRITORIO','COMPARTILHADO'].map(g=><option key={g}>{g}</option>)}
              </select>
            </div>
            <div style={{flex:1,minWidth:160}}><label>Tipo *</label>
              <select className="input-base select-base" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
                {['Fixa','Variavel_Fixa','Variavel_Risco','Operacional'].map(t=><option key={t}>{t}</option>)}
              </select>
            </div>
            <div style={{flex:1,minWidth:140}}><label>Subcategoria *</label><input required className="input-base" placeholder="Ex: Automóveis, Risco..." value={form.subcategory} onChange={e=>setForm({...form,subcategory:e.target.value})} /></div>
            <button type="submit" className="btn-primary" style={{width:'auto',padding:'12px 20px',flexShrink:0}}>{editId?'Salvar':'+ Adicionar'}</button>
          </form>

          {Object.entries(grouped).map(([group, items]) => (
            <div key={group} className="glass-panel" style={{marginBottom:16}}>
              <h3 style={{fontSize:14,fontWeight:700,marginBottom:16,color:'var(--accent-color)',letterSpacing:1}}>{group}</h3>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead><tr style={{borderBottom:'1px solid var(--card-border)'}}>
                  {['Nome','Tipo','Subcategoria','Ações'].map(h=><th key={h} style={{padding:'8px 12px',textAlign:'left',fontSize:12,color:'var(--text-secondary)'}}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {(items as any[]).map(c=>(
                    <tr key={c.id} style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
                      <td style={{padding:'10px 12px',fontSize:13}}>{c.name}</td>
                      <td style={{padding:'10px 12px',fontSize:12,color:'var(--text-secondary)'}}>{c.type}</td>
                      <td style={{padding:'10px 12px',fontSize:12,color:'var(--text-secondary)'}}>{c.subcategory}</td>
                      <td style={{padding:'10px 12px',display:'flex',gap:8}}>
                        <button onClick={()=>{setForm({name:c.name,group:c.group,type:c.type,subcategory:c.subcategory});setEditId(c.id);}} style={{padding:'4px 10px',borderRadius:6,border:'1px solid var(--card-border)',background:'transparent',color:'var(--text-secondary)',cursor:'pointer',fontSize:11}}>✏</button>
                        <button onClick={()=>del(c.id)} style={{padding:'4px 10px',borderRadius:6,border:'1px solid rgba(239,68,68,0.3)',background:'transparent',color:'#ef4444',cursor:'pointer',fontSize:11}}>🗑</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </>
      )}

      {activeTab === 'entrada-rapida' && <EntradaRapidaManager />}
    </div>
  );
}
