'use client';
import { useState, useEffect } from 'react';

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
    <div className="fade-in">
      <h2 style={{fontSize:24,fontWeight:700,marginBottom:8}}>Unidades / Centros de Custo</h2>
      <p style={{color:'var(--text-secondary)',marginBottom:24}}>Gerencie os 3 núcleos do escritório.</p>
      <form onSubmit={submit} className="glass-panel" style={{marginBottom:24,display:'flex',gap:16,alignItems:'flex-end'}}>
        <div style={{flex:2}}><label>Nome da Unidade *</label><input required className="input-base" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ex: Escritório Unidade A"/></div>
        <div style={{flex:1}}><label>Tipo</label>
          <select className="input-base select-base" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
            <option value="PJ">Pessoa Jurídica (PJ)</option><option value="PF">Pessoa Física (PF)</option>
          </select>
        </div>
        <button type="submit" className="btn-primary" style={{width:'auto',padding:'12px 20px',flexShrink:0}}>{editId?'Salvar':'+ Adicionar'}</button>
      </form>
      <div className="glass-panel" style={{padding:0,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'1px solid var(--card-border)',background:'rgba(0,0,0,0.3)'}}>
            {['Nome','Tipo','Ações'].map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',fontSize:12,color:'var(--text-secondary)'}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {units.map((u:any)=>(
              <tr key={u.id} style={{borderBottom:'1px solid var(--card-border)'}}>
                <td style={{padding:'12px 16px',fontWeight:600}}>{u.name}</td>
                <td style={{padding:'12px 16px',fontSize:12,color:'var(--text-secondary)'}}>{u.type === 'PJ' ? '🏢 Pessoa Jurídica' : '👤 Pessoa Física'}</td>
                <td style={{padding:'12px 16px',display:'flex',gap:8}}>
                  <button onClick={()=>{setForm({name:u.name,type:u.type});setEditId(u.id);}} style={{padding:'5px 10px',borderRadius:6,border:'1px solid var(--card-border)',background:'transparent',color:'var(--text-secondary)',cursor:'pointer',fontSize:11}}>✏</button>
                  <button onClick={()=>del(u.id)} style={{padding:'5px 10px',borderRadius:6,border:'1px solid rgba(239,68,68,0.3)',background:'transparent',color:'#ef4444',cursor:'pointer',fontSize:11}}>🗑</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
