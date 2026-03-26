'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { 
  Activity, 
  Filter, 
  Building2, 
  User as UserIcon, 
  Scale, 
  RefreshCw, 
  Car, 
  CheckCircle2, 
  Trophy, 
  ListChecks,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  Zap,
  Target,
  RefreshCw
} from 'lucide-react';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [payerFilter, setPayerFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [budget, setBudget] = useState('');
  const [scenario, setScenario] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const load = useCallback(() => {
    setLoading(true);
    const qs = payerFilter ? `?payerUnit=${payerFilter}` : '';
    fetch(`/api/dashboard${qs}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [payerFilter]);

  useEffect(() => { load(); }, [load]);

  const runScenario = () => {
    const available = Number(budget.replace(/[^\d,\.]/g, '').replace(',', '.'));
    if (!available || !data?.paymentOrder) return;
    let remaining = available;
    const covered: any[] = [];
    for (const item of data.paymentOrder) {
      if (remaining >= item.updatedValue) {
        remaining -= item.updatedValue;
        covered.push({ ...item, covered: true });
      } else {
        break;
      }
    }
    setScenario(covered);
  };

  if (!mounted) return null;
  if (!data && loading) return <div className="fade-in" style={{ padding: '40px', color: 'var(--text-secondary)' }}>Carregando dashboard...</div>;

  const pulse = data?.protestRisk ? 'pulse-danger' : '';

  return (
    <div className="fade-in max-w-[1400px] mx-auto pb-12 px-4">
      {/* ==== HEADER COM FILTRO POR UNIDADE ==== */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
        <div>
          <h2 className="title-hc flex items-center gap-2 text-blue-400"><Activity size={24} /> Comando Geral</h2>
          <p className="data-hc mt-1 lowercase text-slate-500">Monitoramento de Crise & Fluxo em Tempo Real</p>
        </div>
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/5 backdrop-blur-sm gap-1">
          <button 
            onClick={() => setPayerFilter(null)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5",
              !payerFilter 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                : 'text-slate-500 hover:text-white hover:bg-white/5'
            )}
          >
            <Filter size={10} /> Todas
          </button>
          {data?.units?.map((u: any) => {
            const name = u.unitName || u.name || '';
            const isActive = payerFilter === (name.includes('A') ? 'Escritorio_A' : name.includes('B') ? 'Escritorio_B' : 'Pessoal_Socio');
            return (
              <button 
                key={u.unitId} 
                onClick={() => setPayerFilter(isActive ? null : (name.includes('A') ? 'Escritorio_A' : name.includes('B') ? 'Escritorio_B' : 'Pessoal_Socio'))}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
                  isActive 
                    ? 'bg-white text-black shadow-lg shadow-white/20' 
                    : 'text-slate-500 hover:text-white hover:bg-white/5'
                )}
              >
                {(u.unitName || u.name || '').split(' ').slice(-1).join(' ')}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==== ROW 1: CARDS DE ALERTA IMEDIATO ==== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
        {/* SISBAJUD */}
        <Link href="/protestos" className={cn("card-hc group relative overflow-hidden flex flex-col items-center justify-center text-center min-h-[160px]", data?.protestRisk && "glow-danger")}>
          <p className="data-hc text-red-400 mb-3">Risco Sisbajud</p>
          <p className={cn("text-3xl font-black tracking-tighter", data?.protestRisk ? "text-red-500" : "text-white")}>{fmt(data?.totalProtests || 0)}</p>
          <div className="mt-4 flex flex-col items-center gap-1">
             <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{data?.protestCount || 0} Protestos</p>
             {data?.protestRisk && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]" />}
          </div>
        </Link>
        {/* VENCIDAS */}
        <Link href="/contas-fixas" className="card-hc group relative overflow-hidden glow-warning flex flex-col items-center justify-center text-center min-h-[160px]">
          <p className="data-hc text-amber-400 mb-3">Vencidas (Atraso)</p>
          <p className="text-3xl font-black text-white tracking-tighter">{fmt(data?.totalOverdueToday || 0)}</p>
          <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase tracking-widest">{data?.overdueCount || 0} Pendências</p>
        </Link>
        {/* PRÓXIMOS 7 DIAS */}
        <Link href="/contas-fixas" className="card-hc group glow-info flex flex-col items-center justify-center text-center min-h-[160px]">
          <p className="data-hc text-blue-400 mb-3">Próximos 7 Dias</p>
          <p className="text-3xl font-black text-white tracking-tighter">{fmt(data?.totalDueIn7 || 0)}</p>
          <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase tracking-widest">{data?.dueIn7Count || 0} Compromissos</p>
        </Link>
        {/* CONTAS FIXAS MENSAIS */}
        <div className="card-hc group relative overflow-hidden glow-purple flex flex-col items-center justify-center text-center min-h-[160px]">
          <p className="data-hc text-purple-400 mb-3">Contas Fixas Mensais</p>
          <p className="text-3xl font-black text-white tracking-tighter">{fmt(data?.totalFixedMonthly || 0)}</p>
          <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase tracking-widest">{data?.recurringMonthlyCount || 0} Recorrências</p>
        </div>
        {/* PASSIVO TOTAL */}
        <div className="card-hc glow-success flex flex-col items-center justify-center text-center min-h-[160px]">
          <p className="data-hc text-slate-400 mb-3">Dívida Consolidada</p>
          <p className="text-3xl font-black text-white tracking-tighter">{fmt(data?.totalConsolidated || 0)}</p>
          <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase tracking-widest">Total do Grupo</p>
        </div>
      </div>

      {/* ==== ROW 2: SAÚDE DAS UNIDADES ==== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
        {data?.units?.map((u: any) => (
          <div key={u.unitId} className="card-hc relative group transition-transform hover:-translate-y-1 flex flex-col items-center text-center">
            <div className="flex justify-center items-center mb-4 w-full px-2">
              <p className="data-hc !text-[9px] flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
                <span className="text-blue-400 shrink-0">{u.unitType === 'PJ' ? <Building2 size={12} /> : <UserIcon size={12} />}</span> {u.unitName}
              </p>
              {u.protestCount > 0 && <span className="badge-hc badge-danger flex items-center gap-1 ml-2 shrink-0"><Scale size={10} /> {u.protestCount}</span>}
            </div>
            <p className="value-hc mb-3 text-2xl">{fmt(u.balance)}</p>
            <div className="flex items-center gap-2">
              <div className={cn("w-1.5 h-1.5 rounded-full", u.overdueCount > 0 ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500')}></div>
              <p className={cn("text-[10px] font-bold uppercase tracking-wider", u.overdueCount > 0 ? 'text-amber-500' : 'text-slate-500')}>
                {u.overdueCount} em atraso
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ==== ROW 3: CENÁRIOS ==== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        {/* CONFUSÃO PATRIMONIAL */}
        <div className="card-hc glow-info flex flex-col items-center justify-center text-center">
          <div>
            <p className="data-hc text-purple-400 mb-4 flex items-center justify-center gap-2"><RefreshCw size={14} /> Confusão Patrimonial</p>
            <p className="text-3xl font-black text-white tracking-tighter">{fmt(data?.totalPatrimonialConfusion || 0)}</p>
          </div>
          <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase tracking-widest">
            {data?.patrimonialConfusionCount || 0} Despesas Pessoais
          </p>
        </div>

        {/* FROTA */}
        <Link href="/veiculos" className="card-hc glow-warning flex flex-col items-center justify-center text-center">
          <p className="data-hc text-orange-400 mb-4 flex items-center justify-center gap-2"><Car size={14} /> Frota Placa Crítica</p>
          {data?.topOffender ? (
            <>
              <p className="text-4xl font-black text-orange-500 tracking-tighter mb-1">{data.topOffender.plate}</p>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">
                {data.topOffender.count} Multas · {fmt(data.topOffender.total)}
              </p>
            </>
          ) : (
            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={10} /> Em dia</p>
          )}
        </Link>

        {/* MAIORES CREDORES */}
        <div className="card-hc border-slate-500/10">
          <p className="data-hc mb-6 flex items-center gap-2"><Trophy size={14} className="text-amber-500" /> Principais Credores</p>
          <div className="space-y-4">
            {(data?.top5Creditors || []).map((c: any, i: number) => {
              const max = data?.top5Creditors?.[0]?.value || 1;
              const pct = Math.round((c.value / max) * 100);
              const colors = ['bg-red-500', 'bg-amber-500', 'bg-yellow-500', 'bg-blue-500', 'bg-purple-500'];
              return (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-[8px] font-black uppercase tracking-widest">
                    <span className="text-slate-400 max-w-[150px]">{c.name}</span>
                    <span className="text-white">{fmt(c.value)}</span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full transition-all duration-1000", colors[i])} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==== SIMULADOR ==== */}
      <div className="card-hc !bg-emerald-950/20 border-emerald-500/40 p-10 mb-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/[0.05] blur-3xl rounded-full -mr-20 -mt-20" />
        <div className="relative z-10">
          <p className="text-[11px] font-black text-emerald-400 uppercase tracking-[0.3em] mb-8 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Simulador de Fluxo de Caixa
          </p>
          <div className="flex flex-col lg:flex-row gap-6">
            <input
              className="flex-1 h-16 bg-white/5 border border-white/10 rounded-xl px-8 text-white text-2xl font-black placeholder:text-emerald-900/40 outline-none focus:border-emerald-500/50 focus:bg-white/10 transition-all"
              placeholder="Digite o valor disponível (ex: 5000,00)"
              value={budget}
              onChange={e => setBudget(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && runScenario()}
            />
            <button onClick={runScenario} className="bg-emerald-600 hover:bg-emerald-500 text-white min-w-[240px] h-16 rounded-xl text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-emerald-900/40 transition-all transform active:scale-95">
              Simular Quitação
            </button>
          </div>
          {scenario.length > 0 && (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4">
              {scenario.map((item: any, i: number) => (
                <div key={item.id} className="bg-white/5 border border-white/10 p-5 rounded-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-[12px] font-black text-emerald-500 shrink-0">#{i + 1}</span>
                    <p className="text-white font-bold text-[11px] uppercase tracking-wide truncate">{item.description}</p>
                  </div>
                  <p className="text-white font-black text-[12px] shrink-0 whitespace-nowrap">{fmt(item.updatedValue)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ==== FILA ÚNICA DE PAGAMENTO ==== */}
      <div className="card-hc border-white/5 p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6 border-b border-white/5 pb-8">
           <div>
             <h3 className="subtitle-hc uppercase flex items-center gap-3 text-blue-400 text-lg"><Target size={24} /> Fila Única de Pagamento</h3>
             <p className="data-hc mt-2 lowercase text-slate-500 text-xs">Prioridade por criticidade jurídica e vencimento</p>
           </div>
           <div className="text-right">
             <p className="data-hc text-red-400 mb-1">Total Passivo</p>
             <p className="text-2xl font-black text-red-500 tracking-tighter">{fmt(data?.totalConsolidated || 0)}</p>
           </div>
        </div>
        
        <div className="space-y-3 max-h-[700px] overflow-y-auto pr-4 custom-scrollbar">
          {data?.paymentOrder?.map((item: any, i: number) => {
            const targetHref = item.isProtest ? '/protestos' : item.isFine ? '/veiculos' : '/contas-fixas';
            const riskClasses: Record<string, string> = {
              CRÍTICO: 'badge-danger',
              ALTO: 'badge-warning',
              MÉDIO: 'badge-info',
              BAIXO: 'badge-success',
            };
            
            return (
              <Link key={item.id} href={targetHref} className="flex items-center justify-between p-5 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-blue-500/30 transition-all rounded-xl group">
                <div className="flex items-center gap-6 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 font-black text-[12px] group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white uppercase tracking-tight mb-2 truncate">{item.description}</p>
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap">{item.unitName}</span>
                      <span className={cn("text-[10px] font-bold uppercase tracking-widest whitespace-nowrap", item.daysOverdue > 0 ? 'text-red-400' : 'text-emerald-400')}>
                        {item.daysOverdue > 0 ? `${item.daysOverdue} dias em atraso` : 'em dia'}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-10 min-w-[240px] justify-end shrink-0 ml-4">
                   <span className={cn("badge-hc min-w-[80px] text-center", riskClasses[item.criticality.level])}>
                    {item.criticality.level}
                  </span>
                  <p className="text-lg font-black text-white tracking-tighter w-32 text-right">{fmt(item.updatedValue)}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        @keyframes shimmer { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
}
