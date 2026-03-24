'use client';
import { useState, useEffect } from 'react';

export default function FolhaPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [totalPayroll, setTotalPayroll] = useState(0);
  const [units, setUnits] = useState<any[]>([]);
  const [form, setForm] = useState({ name:'', role:'', baseSalary:'', benefits:'0', bonus:'0', charges:'0', unitId:'' });
  const [editId, setEditId] = useState<string|null>(null);

  const load = () => {
    fetch('/api/employees').then(r=>r.json()).then(d=>{ setEmployees(d.employees||[]); setTotalPayroll(d.totalPayroll||0); });
    fetch('/api/units').then(r=>r.json()).then(setUnits);
  };
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editId ? `/api/employees/${editId}` : '/api/employees';
    await fetch(url, { method: editId?'PUT':'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form) });
    setForm({ name:'',role:'',baseSalary:'',benefits:'0',bonus:'0',charges:'0',unitId:'' }); setEditId(null); load();
  };

  const del = async (id:string) => { await fetch(`/api/employees/${id}`,{method:'DELETE'}); load(); };

  return (
    <div className="fade-in">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:28}}>
        <div><h2 style={{fontSize:24,fontWeight:700}}>Folha de Pagamento</h2><p style={{color:'var(--text-secondary)',marginTop:4}}>Gestão de funcionários por unidade</p></div>
        <div className="glass-panel" style={{padding:'16px 28px',textAlign:'right'}}>
          <p style={{fontSize:11,color:'var(--text-secondary)'}}>CUSTO TOTAL DA FOLHA</p>
          <p style={{fontSize:22,fontWeight:700}}>R$ {totalPayroll.toLocaleString('pt-BR',{minimumFractionDigits:2})}</p>
        </div>
      </div>
      <form onSubmit={submit} className="glass-panel" style={{marginBottom:24,display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr 1fr 1fr auto',gap:12,alignItems:'flex-end'}}>
        <div><label>Nome *</label><input required className="input-base" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Nome do funcionário"/></div>
        <div><label>Cargo</label><input className="input-base" value={form.role} onChange={e=>setForm({...form,role:e.target.value})} placeholder="Ex: Recepcionista"/></div>
        <div><label>Salário Base</label><input type="number" step="0.01" className="input-base" value={form.baseSalary} onChange={e=>setForm({...form,baseSalary:e.target.value})} placeholder="0.00"/></div>
        <div><label>Encargos (R$)</label><input type="number" step="0.01" className="input-base" value={form.charges} onChange={e=>setForm({...form,charges:e.target.value})} /></div>
        <div><label>Benefícios (R$)</label><input type="number" step="0.01" className="input-base" value={form.benefits} onChange={e=>setForm({...form,benefits:e.target.value})} /></div>
        <div><label>Bônus (R$)</label><input type="number" step="0.01" className="input-base" value={form.bonus} onChange={e=>setForm({...form,bonus:e.target.value})} /></div>
        <div><label>Unidade *</label>
          <select required className="input-base select-base" value={form.unitId} onChange={e=>setForm({...form,unitId:e.target.value})}>
            <option value="">Selecione</option>
            {units.map((u:any)=><option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary" style={{width:'auto',padding:'12px 16px',alignSelf:'flex-end'}}>{editId?'Salvar':'+ Add'}</button>
      </form>
      <div className="glass-panel" style={{padding:0,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'1px solid var(--card-border)',background:'rgba(0,0,0,0.3)'}}>
            {['Nome','Cargo','Unidade','Salário','Encargos','Benefícios','Bônus','Total',''].map(h=><th key={h} style={{padding:'12px 14px',textAlign:'left',fontSize:11,color:'var(--text-secondary)'}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {employees.filter((e:any)=>e.active).map((emp:any)=>(
              <tr key={emp.id} style={{borderBottom:'1px solid var(--card-border)'}}>
                <td style={{padding:'12px 14px',fontWeight:600,fontSize:13}}>{emp.name}</td>
                <td style={{padding:'12px 14px',fontSize:12,color:'var(--text-secondary)'}}>{emp.role}</td>
                <td style={{padding:'12px 14px',fontSize:12}}>{emp.unit?.name}</td>
                <td style={{padding:'12px 14px'}}>R$ {emp.baseSalary?.toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                <td style={{padding:'12px 14px'}}>R$ {emp.charges?.toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                <td style={{padding:'12px 14px'}}>R$ {emp.benefits?.toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                <td style={{padding:'12px 14px'}}>R$ {emp.bonus?.toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                <td style={{padding:'12px 14px',fontWeight:700,color:'var(--accent-color)'}}>R$ {emp.totalCost?.toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                <td style={{padding:'12px 14px'}}>
                  <button onClick={()=>del(emp.id)} style={{padding:'5px 10px',borderRadius:6,border:'1px solid rgba(239,68,68,0.3)',background:'transparent',color:'#ef4444',cursor:'pointer',fontSize:11}}>Desativar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
