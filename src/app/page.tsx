'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [payerFilter, setPayerFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [budget, setBudget] = useState('');
  const [scenario, setScenario] = useState<any[]>([]);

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

  if (!data && loading) return <div className="fade-in" style={{ padding: '40px', color: 'var(--text-secondary)' }}>Carregando dashboard...</div>;

  const pulse = data?.protestRisk ? 'pulse-danger' : '';

  return (
    <div className="fade-in" style={{ maxWidth: 1200, margin: '0 auto' }}>

      {/* ==== HEADER COM FILTRO POR UNIDADE ==== */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 26, fontWeight: 700 }}>🧭 Central de Comando</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Dados em tempo real · Foco em Gestão de Crise</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setPayerFilter(null)}
            style={{ padding: '10px 18px', borderRadius: 10, border: `2px solid ${!payerFilter ? 'var(--accent-color)' : 'var(--card-border)'}`, background: !payerFilter ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.04)', color: !payerFilter ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 700, fontSize: 13, transition: 'all 0.15s' }}>
            🏦 Todas
          </button>
          {data?.units?.map((u: any) => (
            <button key={u.unitId} onClick={() => setPayerFilter(u.unitId === payerFilter ? null : u.name.includes('A') ? 'Escritorio_A' : u.name.includes('B') ? 'Escritorio_B' : 'Pessoal_Socio')}
              style={{ padding: '10px 18px', borderRadius: 10, border: `2px solid ${payerFilter && u.unitName === data?.units?.find((x: any) => x.unitId)?.unitName ? 'var(--accent-color)' : 'var(--card-border)'}`, background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.15s' }}>
              {u.unitType === 'PJ' ? '🏛' : '👤'} {u.unitName.split(' ').slice(-2).join(' ')}
            </button>
          ))}
        </div>
      </div>

      {/* ==== ROW 1: CARDS DE ALERTA IMEDIATO ==== */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>

        {/* SISBAJUD */}
        <Link href="/protestos" className={`glass-panel ${pulse}`} style={{ textDecoration: 'none', color: 'inherit', border: `2px solid ${data?.protestRisk ? '#ef4444' : 'rgba(239,68,68,0.3)'}`, background: 'rgba(239,68,68,0.08)', position: 'relative', overflow: 'hidden', display: 'block' }}>
          {data?.protestRisk && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg,#ef4444,#7f1d1d,#ef4444)', animation: 'shimmer 1.5s infinite' }} />}
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#ef4444', marginBottom: 8 }}>⚖ RISCO SISBAJUD</p>
          <p style={{ fontSize: 26, fontWeight: 800, color: data?.protestRisk ? '#ef4444' : '#fff' }}>{fmt(data?.totalProtests || 0)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>{data?.protestCount || 0} protesto(s) em aberto</p>
          {data?.protestRisk && <p style={{ fontSize: 10, color: '#ef4444', marginTop: 4, fontWeight: 700 }}>⚠ BLOQUEIO IMINENTE</p>}
        </Link>

        {/* VENCIDAS HOJE */}
        <Link href="/contas-fixas" className="glass-panel" style={{ textDecoration: 'none', color: 'inherit', border: `2px solid ${(data?.overdueCount || 0) > 0 ? '#f97316' : 'var(--card-border)'}`, background: (data?.overdueCount || 0) > 0 ? 'rgba(249,115,22,0.08)' : 'rgba(255,255,255,0.03)', display: 'block' }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#f97316', marginBottom: 8 }}>📅 VENCIDAS (EM ATRASO)</p>
          <p style={{ fontSize: 26, fontWeight: 800 }}>{fmt(data?.totalOverdueToday || 0)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>{data?.overdueCount || 0} conta(s) para regularizar</p>
        </Link>

        {/* PRÓXIMOS 7 DIAS */}
        <Link href="/contas-fixas" className="glass-panel" style={{ textDecoration: 'none', color: 'inherit', border: `2px solid ${(data?.dueIn7Count || 0) > 0 ? '#eab308' : 'var(--card-border)'}`, background: (data?.dueIn7Count || 0) > 0 ? 'rgba(234,179,8,0.08)' : 'rgba(255,255,255,0.03)', display: 'block' }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#eab308', marginBottom: 8 }}>📆 PRÓXIMOS 7 DIAS</p>
          <p style={{ fontSize: 26, fontWeight: 800 }}>{fmt(data?.totalDueIn7 || 0)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>{data?.dueIn7Count || 0} conta(s) a vencer</p>
        </Link>

        {/* PASSIVO TOTAL */}
        <div className="glass-panel" style={{ borderTop: '3px solid var(--accent-color)' }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: 'var(--accent-color)', marginBottom: 8 }}>💰 PASSIVO TOTAL</p>
          <p style={{ fontSize: 26, fontWeight: 800 }}>{fmt(data?.totalConsolidated || 0)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>Consolidado todas as unidades</p>
        </div>
      </div>

      {/* ==== ROW 2: SAÚDE DAS UNIDADES ==== */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
        {data?.units?.map((u: any) => (
          <div key={u.unitId} className="glass-panel" style={{ borderLeft: `4px solid ${u.protestCount > 0 ? '#ef4444' : u.overdueCount > 0 ? '#f97316' : '#10b981'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>{u.unitType === 'PJ' ? '🏛' : '👤'} {u.unitName}</p>
              {u.protestCount > 0 && <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: 'rgba(239,68,68,0.2)', color: '#ef4444', fontWeight: 700 }}>⚖ {u.protestCount} PROTESTO</span>}
            </div>
            <p style={{ fontSize: 22, fontWeight: 700, margin: '10px 0 6px' }}>{fmt(u.balance)}</p>
            <p style={{ fontSize: 11, color: u.overdueCount > 0 ? '#f97316' : '#10b981' }}>{u.overdueCount} conta(s) vencida(s)</p>
          </div>
        ))}
      </div>

      {/* ==== ROW 3: CONFUSÃO PATRIMONIAL + FROTA + TOP CREDORES ==== */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: 16, marginBottom: 20 }}>

        {/* CONFUSÃO PATRIMONIAL */}
        <div className="glass-panel" style={{ border: `2px solid ${(data?.totalPatrimonialConfusion || 0) > 0 ? 'rgba(139,92,246,0.5)' : 'var(--card-border)'}`, background: 'rgba(139,92,246,0.06)' }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#8b5cf6', marginBottom: 8 }}>🔀 CONFUSÃO PATRIMONIAL</p>
          <p style={{ fontSize: 22, fontWeight: 700 }}>{fmt(data?.totalPatrimonialConfusion || 0)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.5 }}>
            {(data?.patrimonialConfusionCount || 0)} pagamentos pessoais feitos com recursos da empresa.
          </p>
          <p style={{ fontSize: 10, color: '#8b5cf6', marginTop: 6, fontWeight: 600 }}>Impacto direto no caixa do escritório</p>
        </div>

        {/* FROTA / PLACA CAMPEÃ */}
        <Link href="/veiculos" className="glass-panel" style={{ textDecoration: 'none', color: 'inherit', border: `2px solid ${data?.topOffender ? 'rgba(249,115,22,0.4)' : 'var(--card-border)'}`, background: 'rgba(249,115,22,0.05)', display: 'block' }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#f97316', marginBottom: 8 }}>🚗 INDICADOR DE FROTA</p>
          {data?.topOffender ? (
            <>
              <p style={{ fontSize: 28, fontWeight: 800, letterSpacing: 2, color: '#f97316' }}>{data.topOffender.plate}</p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                {data.topOffender.count} multa(s) · {fmt(data.topOffender.total)}
              </p>
              <p style={{ fontSize: 10, color: '#f97316', marginTop: 6, fontWeight: 600 }}>Placa com mais passivo de trânsito</p>
            </>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 12 }}>✅ Nenhuma multa ativa</p>
          )}
          {data?.fleetFineCount > 0 && <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>Total de {data.fleetFineCount} multa(s) na frota</p>}
        </Link>

        {/* TOP 5 CREDORES */}
        <div className="glass-panel">
          <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>🏆 Top 5 Credores — Negocie Primeiro</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(data?.top5Creditors || []).map((c: any, i: number) => {
              const max = data?.top5Creditors?.[0]?.value || 1;
              const pct = Math.round((c.value / max) * 100);
              const colors = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6'];
              return (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>#{i + 1} {c.name}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: colors[i] }}>{fmt(c.value)}</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 3, background: 'rgba(255,255,255,0.08)' }}>
                    <div style={{ height: '100%', width: `${pct}%`, borderRadius: 3, background: colors[i], transition: 'width 0.5s' }} />
                  </div>
                </div>
              );
            })}
            {!data?.top5Creditors?.length && <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Nenhum credor a exibir</p>}
          </div>
        </div>
      </div>

      {/* ==== ROW 4: CENÁRIO DE PAGAMENTO ==== */}
      <div className="glass-panel" style={{ marginBottom: 20, border: '2px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.04)' }}>
        <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#10b981' }}>💡 Simulador de Cenário de Pagamento</p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
          <input
            className="input-base"
            style={{ maxWidth: 260, fontSize: 18, fontWeight: 700 }}
            placeholder="R$ disponível agora"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && runScenario()}
          />
          <button onClick={runScenario} className="btn-primary" style={{ width: 'auto', padding: '12px 20px', background: 'linear-gradient(135deg,#065f46,#10b981)', fontSize: 14 }}>
            ▶ Simular Pagamentos
          </button>
          {scenario.length > 0 && (
            <p style={{ fontSize: 13, color: '#10b981', fontWeight: 700 }}>
              ✅ Você consegue quitar {scenario.length} conta(s) por ordem de prioridade
            </p>
          )}
        </div>
        {scenario.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {scenario.map((item: any, i: number) => (
              <div key={item.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', borderRadius: 8, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)' }}>
                <span style={{ width: 24, height: 24, borderRadius: '50%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{item.description}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{item.unitName} · Risco {item.impactRisk}/5</p>
                </div>
                <p style={{ fontWeight: 700, fontSize: 14, color: '#10b981' }}>{fmt(item.updatedValue)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==== ROW 5: ORDEM DE PAGAMENTO COMPLETA ==== */}
      <div className="glass-panel">
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>🎯 Fila Completa de Pagamento (por Criticidade)</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', maxHeight: 400 }}>
          {data?.paymentOrder?.length === 0 && <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>🎉 Nenhum passivo em aberto!</p>}
          {data?.paymentOrder?.slice(0, 15).map((item: any, i: number) => {
            const targetHref = item.isProtest ? '/protestos' : item.isFine ? '/veiculos' : '/contas-fixas';
            return (
              <Link key={item.id} href={targetHref} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: `1px solid ${item.criticality.color}25`, cursor: 'pointer', transition: 'background 0.2s' }}>
                <span style={{ minWidth: 24, height: 24, borderRadius: '50%', background: item.criticality.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0, color: '#fff' }}>{i + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{item.description}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {item.unitName} · {item.daysOverdue > 0 ? `${item.daysOverdue}d em atraso` : 'A vencer'}
                    {item.isProtest && <span style={{ marginLeft: 8, color: '#ef4444', fontWeight: 700 }}>⚖ PROTESTO</span>}
                    {item.isFine && <span style={{ marginLeft: 8, color: '#3b82f6', fontWeight: 700 }}>🚗 MULTA</span>}
                  </p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>{fmt(item.updatedValue)}</p>
                  <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: `${item.criticality.color}20`, color: item.criticality.color }}>{item.criticality.level}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes shimmer { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes pulse-border { 0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0.4)} 50%{box-shadow:0 0 0 8px rgba(239,68,68,0)} }
        .pulse-danger { animation: pulse-border 1.5s infinite; }
      `}</style>
    </div>
  );
}
