'use client';
import { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Trash2, 
  Settings, 
  Wallet, 
  Building2, 
  Briefcase, 
  DollarSign, 
  TrendingUp, 
  ShieldCheck, 
  Gift, 
  Clock,
  UserMinus
} from 'lucide-react';
import { cn } from '@/lib/utils';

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

  const del = async (id:string) => { 
    if(!confirm('Deseja realmente desativar este funcionário?')) return;
    await fetch(`/api/employees/${id}`,{method:'DELETE'}); 
    load(); 
  };

  return (
    <div className="fade-in max-w-[1400px] mx-auto pb-12 text-white">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
        <div>
          <h2 className="title-hc flex items-center gap-3 text-3xl font-black tracking-tighter uppercase italic">
            <Users className="text-emerald-500 fill-emerald-500/10" size={32} /> 
            Folha de Pagamento
          </h2>
          <p className="data-hc mt-2 lowercase text-slate-500 font-medium tracking-widest italic opacity-60">
            Gestão de Capital Humano · Encargos e Benefícios por Unidade
          </p>
        </div>
        
        <div className="card-hc !py-4 !px-8 border-emerald-500/20 bg-emerald-500/5 shadow-2xl flex items-center gap-6">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-400">
            <Wallet size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black text-emerald-900/40 uppercase tracking-[0.2em] leading-none mb-1">Custo Mensal Previsto</p>
            <p className="text-2xl font-black text-white italic tracking-tighter">
              R$ {totalPayroll.toLocaleString('pt-BR',{minimumFractionDigits:2})}
            </p>
          </div>
        </div>
      </div>

      {/* FORMULÁRIO */}
      <form onSubmit={submit} className="card-hc !p-10 border-white/5 bg-white/[0.02] mb-12 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110 opacity-30"></div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-6 items-end relative z-10">
          <div className="md:col-span-2 space-y-2">
            <label className="data-hc text-slate-500 ml-1">Colaborador *</label>
            <div className="relative">
              <Users size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
              <input required className="input-hc h-12 pl-11 text-sm font-bold" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Nome completo"/>
            </div>
          </div>
          
          <div className="md:col-span-2 space-y-2">
            <label className="data-hc text-slate-500 ml-1">Cargo</label>
            <div className="relative">
              <Briefcase size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
              <input className="input-hc h-12 pl-11 text-sm font-bold" value={form.role} onChange={e=>setForm({...form,role:e.target.value})} placeholder="Ex: Diretor"/>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2">
            <label className="data-hc text-slate-500 ml-1">Unidade *</label>
            <div className="relative">
              <Building2 size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
              <select required className="input-hc h-12 pl-11 text-xs font-black appearance-none" value={form.unitId} onChange={e=>setForm({...form,unitId:e.target.value})}>
                <option value="">SELECIONAR</option>
                {units.map((u:any)=><option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="data-hc text-slate-500 ml-1">Salário (R$)</label>
            <input type="number" step="0.01" className="input-hc h-12 text-sm font-bold text-emerald-400 placeholder:text-slate-800" value={form.baseSalary} onChange={e=>setForm({...form,baseSalary:e.target.value})} placeholder="0.00"/>
          </div>

          <button type="submit" className="btn-hc-md bg-blue-600 hover:bg-blue-500 text-white h-12 gap-2 shadow-xl shadow-blue-600/30">
            {editId ? <Settings size={18} /> : <Plus size={18} />}
            {editId ? 'SALVAR' : 'CADASTRAR'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 pt-6 border-t border-white/5 relative z-10">
          <div className="space-y-2">
            <label className="data-hc text-slate-500 ml-1 flex items-center gap-2"><TrendingUp size={12} /> Encargos / Impostos (R$)</label>
            <input type="number" step="0.01" className="input-hc h-11 text-xs font-black text-red-400/80" value={form.charges} onChange={e=>setForm({...form,charges:e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="data-hc text-slate-500 ml-1 flex items-center gap-2"><ShieldCheck size={12} /> Benefícios (VT/VR/Plano) (R$)</label>
            <input type="number" step="0.01" className="input-hc h-11 text-xs font-black text-blue-400/80" value={form.benefits} onChange={e=>setForm({...form,benefits:e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="data-hc text-slate-500 ml-1 flex items-center gap-2"><Gift size={12} /> Bônus / Premiações (R$)</label>
            <input type="number" step="0.01" className="input-hc h-11 text-xs font-black text-amber-400/80" value={form.bonus} onChange={e=>setForm({...form,bonus:e.target.value})} />
          </div>
        </div>
      </form>

      {/* LISTAGEM */}
      <div className="card-hc !p-0 border-white/5 overflow-hidden shadow-2xl bg-white/[0.01]">
        <table className="table-hc">
          <thead>
            <tr>
              {[
                { label: 'Colaborador', icon: Users },
                { label: 'Cargo / Função', icon: Briefcase },
                { label: 'Unidade', icon: Building2 },
                { label: 'Salário Base', icon: DollarSign },
                { label: 'Encargos', icon: TrendingUp },
                { label: 'Benefícios', icon: ShieldCheck },
                { label: 'Bônus', icon: Gift },
                { label: 'Custo Total', icon: Wallet },
                { label: 'Ações', icon: Settings },
              ].map(h => (
                <th key={h.label} className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  <div className="flex items-center gap-2">
                    <h.icon size={12} className="opacity-40" />
                    {h.label}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.03]">
            {employees.length === 0 && (
              <tr>
                <td colSpan={9} className="px-6 py-20 text-center">
                   <Users size={40} className="mx-auto mb-4 opacity-10" />
                   <p className="text-slate-600 font-black uppercase tracking-[0.2em] text-[10px]">Nenhum colaborador registrado na folha</p>
                </td>
              </tr>
            )}
            {employees.filter((e:any)=>e.active).map((emp:any)=>(
              <tr key={emp.id} className="hover:bg-white/[0.02] transition-colors group">
                <td className="px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-500 border border-white/5 group-hover:border-blue-500/30 group-hover:text-blue-400 transition-all">
                      <Users size={14} />
                    </div>
                    <p className="font-black text-white text-sm uppercase tracking-tight italic">{emp.name}</p>
                  </div>
                </td>
                <td className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest italic opacity-60">
                  {emp.role || 'Não definido'}
                </td>
                <td className="px-6 py-5">
                  <span className="px-2 py-1 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[9px] font-black uppercase tracking-widest">
                    {emp.unit?.name || '---'}
                  </span>
                </td>
                <td className="px-6 py-5 font-bold text-sm text-slate-400">
                  R$ {emp.baseSalary?.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                </td>
                <td className="px-6 py-5 font-bold text-[11px] text-red-500/50">
                  R$ {emp.charges?.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                </td>
                <td className="px-6 py-5 font-bold text-[11px] text-blue-500/50">
                  R$ {emp.benefits?.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                </td>
                <td className="px-6 py-5 font-bold text-[11px] text-amber-500/50">
                  R$ {emp.bonus?.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                </td>
                <td className="px-6 py-5">
                  <p className="font-black text-emerald-400 text-base tracking-tighter italic">
                    R$ {emp.totalCost?.toLocaleString('pt-BR',{minimumFractionDigits:2})}
                  </p>
                </td>
                <td className="px-6 py-5">
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setForm({
                          name: emp.name,
                          role: emp.role || '',
                          baseSalary: emp.baseSalary?.toString() || '',
                          benefits: emp.benefits?.toString() || '0',
                          bonus: emp.bonus?.toString() || '0',
                          charges: emp.charges?.toString() || '0',
                          unitId: emp.unitId || ''
                        });
                        setEditId(emp.id);
                      }} 
                      className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-blue-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" 
                      title="Editar"
                    >
                      <Settings size={16} />
                    </button>
                    <button 
                      onClick={() => del(emp.id)} 
                      className="w-10 h-10 bg-white/5 text-slate-400 hover:text-white hover:bg-red-600 rounded-lg border border-white/5 shadow-sm transition-all flex items-center justify-center" 
                      title="Desativar"
                    >
                      <UserMinus size={16} />
                    </button>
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
