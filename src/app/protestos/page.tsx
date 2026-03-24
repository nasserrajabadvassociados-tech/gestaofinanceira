'use client';
import { useEffect, useState } from 'react';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const CHECKLIST_STEPS = [
  { key: 'Negociado', label: 'Negociado', icon: '🤝', desc: 'Acordo celebrado com credor' },
  { key: 'Anuencia', label: 'Anuência Recebida', icon: '📄', desc: 'Carta de anuência em mãos' },
  { key: 'CustasPagas', label: 'Custas Pagas', icon: '🏦', desc: 'Boleto do cartório quitado' },
  { key: 'Baixado', label: 'Baixado', icon: '✅', desc: 'Nome limpo confirmado no CENPROT' },
];

const STATUS_ORDER = ['Aberto', 'Negociado', 'Anuencia', 'CustasPagas', 'Baixado'];

const LABEL_OPTIONS = ['Comprovante de Pagamento', 'Carta de Anuência', 'Acordo/Contrato', 'Outro'];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    Aberto: ['#ef4444', '⚠ Aberto'],
    Negociado: ['#f97316', '🤝 Negociado'],
    Anuencia: ['#eab308', '📄 Anuência'],
    CustasPagas: ['#3b82f6', '🏦 Custas Pagas'],
    Baixado: ['#10b981', '✅ Baixado'],
  };
  const [color, label] = map[status] || ['#6b7280', status];
  return (
    <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: `${color}20`, color, fontWeight: 700, border: `1px solid ${color}40` }}>
      {label}
    </span>
  );
}

export default function ProtestosPage() {
  const [data, setData] = useState<any>({ protests: [], totalEconomia: 0 });
  const [selected, setSelected] = useState<any | null>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [uploadLabel, setUploadLabel] = useState(LABEL_OPTIONS[0]);
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [msg, setMsg] = useState('');

  const load = () => {
    fetch('/api/protests').then(r => r.json()).then(d => {
      setData(d);
      if (selected) setSelected(d.protests.find((p: any) => p.id === selected.id) || null);
    });
  };

  useEffect(() => { load(); }, []);

  const openProtest = (p: any) => {
    setSelected(p);
    setForm({
      valorPago: p.valorPago ?? '',
      valorTaxasCartorio: p.valorTaxasCartorio ?? '',
      statusBaixa: p.statusBaixa || 'Aberto',
      nomeCredor: p.nomeCredor ?? '',
      cnpjCredor: p.cnpjCredor ?? '',
      observacoes: p.observacoes ?? '',
    });
    setMsg('');
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    const res = await fetch(`/api/protests/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) { setMsg('✅ Salvo com sucesso!'); load(); }
    else setMsg('❌ Erro ao salvar');
    setSaving(false);
  };

  const copyCnpj = () => {
    const cnpj = selected?.cnpjCredor || form.cnpjCredor;
    if (cnpj) {
      navigator.clipboard.writeText(cnpj);
      setMsg('📋 CNPJ copiado para área de transferência!');
    }
  };

  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !selected) return;
    const fd = new FormData();
    fd.append('file', e.target.files[0]);
    fd.append('protestId', selected.id);
    fd.append('label', uploadLabel);
    const res = await fetch('/api/protests/attachments', { method: 'POST', body: fd });
    if (res.ok) { setMsg('📎 Arquivo anexado!'); load(); }
    else setMsg('❌ Erro no upload');
    e.target.value = '';
  };

  const removeAttachment = async (attId: string) => {
    if (!confirm('Remover anexo?')) return;
    await fetch(`/api/protests/attachments?id=${attId}`, { method: 'DELETE' });
    load();
  };

  const handleDeleteProtest = async (protestId: string) => {
    if (!confirm('Tem certeza que deseja remover este Protesto? (A Dívida / Passivo continuará salva)')) return;
    await fetch(`/api/protests/${protestId}`, { method: 'DELETE' });
    setSelected(null);
    load();
  };

  const filtered = (data.protests || []).filter((p: any) =>
    filterStatus === 'Todos' || p.statusBaixa === filterStatus
  );

  const haircut = selected
    ? ((selected.liability?.updatedValue || 0) - ((Number(form.valorPago) || 0) + (Number(form.valorTaxasCartorio) || 0)))
    : 0;

  const activeCount = (data.protests || []).filter((p: any) => p.statusBaixa === 'Aberto').length;
  const baixadoCount = (data.protests || []).filter((p: any) => p.statusBaixa === 'Baixado').length;

  return (
    <div className="fade-in" style={{ maxWidth: 1300, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 26, fontWeight: 700 }}>⚖ Central de Negociação de Protestos</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Gerencie o ciclo completo: da dívida ao nome limpo</p>
      </div>

      {/* Cards de Resumo */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="glass-panel" style={{ borderTop: '3px solid #ef4444' }}>
          <p style={{ fontSize: 11, color: '#ef4444', fontWeight: 700, letterSpacing: 1 }}>EM ABERTO</p>
          <p style={{ fontSize: 28, fontWeight: 800, margin: '8px 0' }}>{activeCount}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>protesto(s) pendente(s)</p>
        </div>
        <div className="glass-panel" style={{ borderTop: '3px solid #10b981' }}>
          <p style={{ fontSize: 11, color: '#10b981', fontWeight: 700, letterSpacing: 1 }}>💰 TOTAL ECONOMIZADO</p>
          <p style={{ fontSize: 22, fontWeight: 800, margin: '8px 0', color: '#10b981' }}>{fmt(data.totalEconomia || 0)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>haircut negociado</p>
        </div>
        <div className="glass-panel" style={{ borderTop: '3px solid #3b82f6' }}>
          <p style={{ fontSize: 11, color: 'var(--accent-color)', fontWeight: 700, letterSpacing: 1 }}>EM ANDAMENTO</p>
          <p style={{ fontSize: 28, fontWeight: 800, margin: '8px 0' }}>{(data.protests || []).filter((p: any) => !['Aberto', 'Baixado'].includes(p.statusBaixa)).length}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>em processo de baixa</p>
        </div>
        <div className="glass-panel" style={{ borderTop: '3px solid #10b981' }}>
          <p style={{ fontSize: 11, color: '#10b981', fontWeight: 700, letterSpacing: 1 }}>BAIXADOS</p>
          <p style={{ fontSize: 28, fontWeight: 800, margin: '8px 0' }}>{baixadoCount}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>nome(s) limpo(s)</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: 20 }}>
        {/* LISTA */}
        <div>
          {/* Filtros */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {['Todos', ...STATUS_ORDER].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)} style={{ padding: '6px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: `1px solid ${filterStatus === s ? 'var(--accent-color)' : 'var(--card-border)'}`, background: filterStatus === s ? 'rgba(59,130,246,0.2)' : 'transparent', color: filterStatus === s ? '#fff' : 'var(--text-secondary)', cursor: 'pointer' }}>
                {s}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 680, overflowY: 'auto' }}>
            {filtered.length === 0 && <p style={{ color: 'var(--text-secondary)', fontSize: 13, padding: 16 }}>Nenhum protesto encontrado.</p>}
            {filtered.map((p: any) => (
              <div key={p.id} onClick={() => openProtest(p)}
                style={{ padding: '14px 16px', borderRadius: 10, cursor: 'pointer', border: `2px solid ${selected?.id === p.id ? 'var(--accent-color)' : p.statusBaixa === 'Baixado' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`, background: selected?.id === p.id ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.03)', transition: 'all 0.15s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <p style={{ fontWeight: 700, fontSize: 13 }}>⚖ {p.registry}</p>
                  <StatusBadge status={p.statusBaixa} />
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Título: {p.titleNumber}</p>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.liability?.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#ef4444' }}>{fmt(p.liability?.updatedValue || 0)}</span>
                  {p.haircutEconomia != null && p.haircutEconomia > 0 && (
                    <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>💰 -{fmt(p.haircutEconomia)}</span>
                  )}
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>{p.liability?.unit?.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* PAINEL DE DETALHE */}
        {selected ? (
          <div className="glass-panel" style={{ border: '2px solid rgba(59,130,246,0.3)', position: 'relative' }}>
            {/* Header do Painel */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: 18, fontWeight: 800 }}>⚖ {selected.registry}</p>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{selected.liability?.description} · {selected.liability?.unit?.name}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: 20, fontWeight: 800, color: '#ef4444' }}>{fmt(selected.liability?.updatedValue || 0)}</p>
                {haircut > 0 && <p style={{ fontSize: 13, color: '#10b981', fontWeight: 700 }}>Economia: {fmt(haircut)}</p>}
              </div>
            </div>

            {/* Checklist de Baixa */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12, letterSpacing: 1 }}>CHECKLIST DE BAIXA</p>
              <div style={{ display: 'flex', gap: 8 }}>
                {CHECKLIST_STEPS.map((step, idx) => {
                  const currentIdx = STATUS_ORDER.indexOf(form.statusBaixa || 'Aberto');
                  const stepIdx = STATUS_ORDER.indexOf(step.key);
                  const done = stepIdx <= currentIdx;
                  const active = stepIdx === currentIdx;
                  return (
                    <button key={step.key} onClick={() => setForm({ ...form, statusBaixa: step.key })}
                      style={{ flex: 1, padding: '10px 6px', borderRadius: 8, border: `2px solid ${done ? '#10b981' : active ? 'var(--accent-color)' : 'var(--card-border)'}`, background: done ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.03)', cursor: 'pointer', textAlign: 'center', transition: 'all 0.15s' }}>
                      <p style={{ fontSize: 18 }}>{step.icon}</p>
                      <p style={{ fontSize: 10, fontWeight: 700, color: done ? '#10b981' : 'var(--text-secondary)', marginTop: 4, lineHeight: 1.3 }}>{step.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Campos de Negociação */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Nome do Credor</label>
                <input className="input-base" placeholder="Ex: Banco Itaú S/A" value={form.nomeCredor} onChange={e => setForm({ ...form, nomeCredor: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>CNPJ/CPF do Credor</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input-base" placeholder="00.000.000/0001-00" value={form.cnpjCredor} onChange={e => setForm({ ...form, cnpjCredor: e.target.value })} style={{ flex: 1 }} />
                  <button onClick={copyCnpj} title="Copiar CNPJ" style={{ padding: '0 12px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0 }}>📋</button>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>💸 Valor Pago ao Credor</label>
                <input className="input-base" type="number" step="0.01" placeholder="0,00" value={form.valorPago} onChange={e => setForm({ ...form, valorPago: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>🏦 Taxas do Cartório</label>
                <input className="input-base" type="number" step="0.01" placeholder="0,00" value={form.valorTaxasCartorio} onChange={e => setForm({ ...form, valorTaxasCartorio: e.target.value })} />
              </div>
            </div>

            {/* Economia Gerada */}
            {(Number(form.valorPago) || 0) > 0 && (
              <div className="fade-in" style={{ padding: '12px 16px', borderRadius: 8, background: haircut > 0 ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)', border: `1px solid ${haircut > 0 ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: haircut > 0 ? '#10b981' : '#ef4444' }}>💰 ECONOMIA GERADA (HAIRCUT)</p>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{fmt(selected.liability?.updatedValue)} − ({fmt(Number(form.valorPago))} + {fmt(Number(form.valorTaxasCartorio) || 0)})</p>
                </div>
                <p style={{ fontSize: 24, fontWeight: 800, color: haircut > 0 ? '#10b981' : '#ef4444' }}>{fmt(haircut)}</p>
              </div>
            )}

            {/* Observações */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Notas de Negociação</label>
              <textarea className="input-base" rows={2} placeholder="Ex: Acordado com Fulano em 10/03, pagar até 30/03..." value={form.observacoes} onChange={e => setForm({ ...form, observacoes: e.target.value })} style={{ resize: 'vertical', fontFamily: 'inherit' }} />
            </div>

            {/* Botões de Ação */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
              <button onClick={save} disabled={saving} className="btn-primary" style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#1e3a8a,#3b82f6)' }}>
                {saving ? '⏳ Salvando...' : '💾 Salvar Negociação'}
              </button>
              <a href="https://www.protestosp.com.br/" target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 16px', borderRadius: 12, border: '2px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', textDecoration: 'none', fontWeight: 700, fontSize: 13, transition: 'all 0.15s' }}>
                Consultar CENPROT
              </a>
              <button onClick={() => handleDeleteProtest(selected.id)} style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.05)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Excluir apenas este protesto">
                🗑️
              </button>
            </div>

            {msg && (
              <div className="fade-in" style={{ padding: '10px 14px', borderRadius: 8, background: msg.includes('❌') ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', color: msg.includes('❌') ? '#ef4444' : '#10b981', fontSize: 13, marginBottom: 16, fontWeight: 600 }}>
                {msg}
              </div>
            )}

            {/* Anexos */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10, letterSpacing: 1 }}>📎 DOCUMENTOS ANEXADOS</p>
              <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                <select className="input-base select-base" value={uploadLabel} onChange={e => setUploadLabel(e.target.value)} style={{ flex: 1, minWidth: 180 }}>
                  {LABEL_OPTIONS.map(l => <option key={l}>{l}</option>)}
                </select>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, border: '2px dashed rgba(59,130,246,0.4)', background: 'rgba(59,130,246,0.06)', color: 'var(--accent-color)', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                  📤 Upload
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadFile} style={{ display: 'none' }} />
                </label>
              </div>

              {selected.attachments?.length === 0 && <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Nenhum documento anexado</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selected.attachments?.map((att: any) => (
                  <div key={att.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', borderRadius: 8, background: 'rgba(0,0,0,0.2)', border: '1px solid var(--card-border)' }}>
                    <span style={{ fontSize: 20 }}>{att.label.includes('Pagamento') ? '💸' : att.label.includes('Anuência') ? '📄' : '📎'}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{att.filename}</p>
                      <p style={{ fontSize: 11, color: 'var(--accent-color)' }}>{att.label}</p>
                    </div>
                    <a href={att.filepath} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-color)', fontSize: 12, textDecoration: 'none' }}>🔗 Ver</a>
                    <button onClick={() => removeAttachment(att.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 13 }}>🗑</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: 40, marginBottom: 16 }}>⚖</p>
            <p style={{ fontSize: 16, fontWeight: 600 }}>Selecione um Protesto</p>
            <p style={{ fontSize: 13, marginTop: 8 }}>Clique em um item à esquerda para abrir a ficha de negociação</p>
          </div>
        )}
      </div>
    </div>
  );
}
