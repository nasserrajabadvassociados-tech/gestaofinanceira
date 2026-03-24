'use client';
import { useEffect, useState, useRef } from 'react';

const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    Aberta: ['#ef4444', '⚠ Aberto'],
    Recurso: ['#f97316', '⚖ Em Recurso'],
    Paga: ['#10b981', '✅ Paga'],
  };
  const [color, label] = map[status] || ['#6b7280', status];
  return (
    <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: `${color}20`, color, fontWeight: 700, border: `1px solid ${color}40` }}>
      {label}
    </span>
  );
}

export default function VeiculosPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Modal states
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  
  // Forms
  const [vForm, setVForm] = useState({ plate: '', brandModel: '', year: '', ownerUnit: 'Escritorio_A', renavam: '' });
  const [tForm, setTForm] = useState({ infractionCode: '', infractionDate: '', amount: '', points: '', status: 'Aberta' });
  
  // OCR states
  const [ocrLoading, setOcrLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => {
    fetch('/api/vehicles').then(r => r.json()).then(d => {
      setVehicles(d);
      if (selected) setSelected(d.find((v: any) => v.id === selected.id) || null);
    });
  };

  useEffect(() => { load(); }, []);

  const saveVehicle = async () => {
    const method = editingId ? 'PATCH' : 'POST';
    const url = editingId ? `/api/vehicles/${editingId}` : '/api/vehicles';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(vForm) });
    if (res.ok) { 
      setShowVehicleModal(false); 
      setVForm({ plate: '', brandModel: '', year: '', ownerUnit: 'Escritorio_A', renavam: '' }); 
      setEditingId(null);
      load(); 
    }
    else { const e = await res.json(); alert(e.error); }
  };

  const deleteVehicle = async (id: string) => {
    if (!confirm('Deseja realmente excluir este veículo e TODAS as suas multas? Esta ação é irreversível.')) return;
    await fetch(`/api/vehicles/${id}`, { method: 'DELETE' });
    if (selected?.id === id) setSelected(null);
    load();
  };

  const saveTicket = async () => {
    if (!selected) return;
    const res = await fetch('/api/tickets', { 
      method: 'POST', headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ ...tForm, vehicleId: selected.id }) 
    });
    if (res.ok) { setShowTicketModal(false); setTForm({ infractionCode: '', infractionDate: '', amount: '', points: '', status: 'Aberta' }); load(); }
    else { const e = await res.json(); alert(e.error); }
  };

  const handleOcr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setOcrLoading(true); setMsg('');
    const fd = new FormData(); fd.append('file', file);
    try {
      const res = await fetch('/api/ocr/ticket', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        // Set forms with extracted data
        setMsg('✅ Auto de Infração lido com sucesso!');
        if (data.plate && !selected) {
           // Find vehicle or prefill vehicle form if not found
           const found = vehicles.find(v => v.plate === data.plate);
           if (found) setSelected(found);
           else { setVForm(f => ({ ...f, plate: data.plate })); setMsg('⚠ Placa encontrada no OCR, selecione ou crie um novo veículo.'); }
        }
        setTForm(f => ({
          ...f,
          infractionCode: data.infractionCode || f.infractionCode,
          amount: data.amount || f.amount,
          infractionDate: data.infractionDate || f.infractionDate,
        }));
        setTimeout(() => setMsg(''), 5000);
      } else {
        setMsg('❌ Erro ao ler PDF');
      }
    } catch(err) {
      setMsg('❌ Erro no processamento do OCR.');
    } finally {
      setOcrLoading(false);
    }
    e.target.value = ''; // reset
  };

  const getOwnerLabel = (owner: string) => {
    if (owner === 'Escritorio_A') return '🏛 Escritório A';
    if (owner === 'Escritorio_B') return '🏢 Escritório B';
    return '👤 Pessoal Sócio';
  };

  const totalEmAberto = vehicles.reduce((sum, v) => 
    sum + v.tickets.filter((t: any) => t.status !== 'Paga').reduce((ts: number, t: any) => ts + t.amount, 0), 0
  );
  
  const veiculosComMulta = vehicles.filter(v => 
    v.tickets.some((t: any) => t.status !== 'Paga')
  ).length;

  const filteredVehicles = vehicles.filter(v => {
    const term = search.toLowerCase();
    return v.plate.toLowerCase().includes(term) || v.brandModel.toLowerCase().includes(term);
  });

  return (
    <div className="fade-in" style={{ maxWidth: 1300, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 26, fontWeight: 700 }}>🚗 Central de Veículos & Frota</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Gerencie automóveis, IPVA e lance multas com extração OCR</p>
        </div>
        <button onClick={() => setShowVehicleModal(true)} className="btn-primary" style={{ padding: '10px 16px', background: 'var(--accent-color)' }}>
          ➕ Novo Veículo
        </button>
      </div>

      {/* Cards de Resumo */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="glass-panel" style={{ borderTop: '3px solid #3b82f6' }}>
          <p style={{ fontSize: 11, color: 'var(--accent-color)', fontWeight: 700, letterSpacing: 1 }}>FROTA ATIVA</p>
          <p style={{ fontSize: 28, fontWeight: 800, margin: '8px 0' }}>{vehicles.length}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>veículo(s) cadastrado(s)</p>
        </div>
        <div className="glass-panel" style={{ borderTop: '3px solid #ef4444' }}>
          <p style={{ fontSize: 11, color: '#ef4444', fontWeight: 700, letterSpacing: 1 }}>DEVEDORES (COM MULTA)</p>
          <p style={{ fontSize: 28, fontWeight: 800, margin: '8px 0', color: '#ef4444' }}>{veiculosComMulta}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>veículo(s) pendente(s)</p>
        </div>
        <div className="glass-panel" style={{ borderTop: '3px solid #f97316' }}>
          <p style={{ fontSize: 11, color: '#f97316', fontWeight: 700, letterSpacing: 1 }}>MONITÓRIA DE PONTOS</p>
          <p style={{ fontSize: 28, fontWeight: 800, margin: '8px 0' }}>
            {vehicles.reduce((acc, v) => acc + v.tickets.reduce((pts: number, t: any) => pts + (t.points || 0), 0), 0)}
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>pontos aplicados</p>
        </div>
        <div className="glass-panel" style={{ borderTop: '3px solid #ef4444' }}>
          <p style={{ fontSize: 11, color: '#ef4444', fontWeight: 700, letterSpacing: 1 }}>TOTAL EM INFRAÇÕES ABERTO</p>
          <p style={{ fontSize: 22, fontWeight: 800, margin: '8px 0', color: '#ef4444' }}>{fmt(totalEmAberto)}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>dívida ativa detran</p>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input className="input-base" placeholder="🔍 Pesquisar por placa, marca ou modelo..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%', maxWidth: 400 }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: 20 }}>
        {/* LISTA */}
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 680, overflowY: 'auto' }}>
            {filteredVehicles.length === 0 && <p style={{ color: 'var(--text-secondary)', fontSize: 13, padding: 16 }}>Nenhum veículo encontrado.</p>}
            {filteredVehicles.map((v: any) => {
              const pendentes = v.tickets.filter((t: any) => t.status !== 'Paga').length;
              return (
              <div key={v.id} onClick={() => setSelected(v)}
                style={{ padding: '14px 16px', borderRadius: 10, cursor: 'pointer', border: `2px solid ${selected?.id === v.id ? 'var(--accent-color)' : pendentes > 0 ? 'rgba(239,68,68,0.3)' : 'var(--card-border)'}`, background: selected?.id === v.id ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.03)', transition: 'all 0.15s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <p style={{ fontWeight: 800, fontSize: 16 }}>{v.brandModel} {v.year ? `- ${v.year}` : ''}</p>
                  {pendentes > 0 ? <StatusBadge status={'Aberta'} /> : <StatusBadge status={'Paga'} />}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'rgba(255,255,255,0.1)', color: '#fff', letterSpacing: 1 }}>{v.plate}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{getOwnerLabel(v.ownerUnit)}</span>
                </div>
              </div>
            )})}
          </div>
        </div>

        {/* PAINEL DE DETALHE */}
        {selected ? (
          <div className="glass-panel" style={{ border: '2px solid rgba(59,130,246,0.3)', position: 'relative' }}>
            {/* Header do Painel */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: 24, fontWeight: 800 }}>🚗 {selected.brandModel}</p>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, padding: '4px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.1)', letterSpacing: 1 }}>{selected.plate}</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Ano: {selected.year || '-'} · Renavam: {selected.renavam || 'Não informado'} · {getOwnerLabel(selected.ownerUnit)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                 <button onClick={() => {
                    setEditingId(selected.id);
                    setVForm({ plate: selected.plate, brandModel: selected.brandModel, year: selected.year || '', ownerUnit: selected.ownerUnit, renavam: selected.renavam || '' });
                    setShowVehicleModal(true);
                 }} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>✏ Editar</button>
                 <button onClick={() => deleteVehicle(selected.id)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>🗑 Excluir</button>
                 <button onClick={() => setShowTicketModal(true)} className="btn-primary" style={{ padding: '8px 16px', fontSize: 12, background: 'linear-gradient(135deg,#7f1d1d,#ef4444)' }}>
                    🚨 Lançar Multa
                 </button>
              </div>
            </div>

            {/* Listagem de Multas do Veículo */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12, letterSpacing: 1 }}>HISTÓRICO DE INFRAÇÕES</p>
              {selected.tickets.length === 0 && <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>O veículo não possui multas registradas.</p>}
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                 {selected.tickets.map((t: any) => (
                    <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 8, background: 'rgba(0,0,0,0.2)', border: '1px solid var(--card-border)' }}>
                       <div>
                          <p style={{ fontSize: 13, fontWeight: 700 }}>Auto: {t.infractionCode}</p>
                          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>Infração em: {new Date(t.infractionDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} {t.points ? `· ${t.points} pts` : ''}</p>
                       </div>
                       <div style={{ textAlign: 'right' }}>
                          <p style={{ fontSize: 14, fontWeight: 800, color: t.status === 'Paga' ? '#10b981' : '#ef4444', marginBottom: 4 }}>{fmt(t.amount)}</p>
                          <StatusBadge status={t.status} />
                       </div>
                    </div>
                 ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: 40, marginBottom: 16 }}>🚗</p>
            <p style={{ fontSize: 16, fontWeight: 600 }}>Selecione um Veículo</p>
            <p style={{ fontSize: 13, marginTop: 8 }}>Clique em um item à esquerda para abrir o dossiê da frota</p>
          </div>
        )}
      </div>

      {/* MODAL NOVO VEÍCULO */}
      {showVehicleModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="glass-panel fade-in" style={{ width: 500, padding: 32 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20 }}>{editingId ? 'Editar Veículo' : 'Adicionar Novo Veículo'}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Placa (Obrigatório)*</label>
                <input required className="input-base" style={{ textTransform: 'uppercase' }} placeholder="ABC1234" value={vForm.plate} onChange={e => setVForm(f => ({ ...f, plate: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Marca / Modelo*</label>
                  <input required className="input-base" placeholder="Ex: Toyota Corolla" value={vForm.brandModel} onChange={e => setVForm(f => ({ ...f, brandModel: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Ano</label>
                  <input className="input-base" placeholder="2023" value={vForm.year} onChange={e => setVForm(f => ({ ...f, year: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Unidade Proprietária</label>
                  <select className="input-base select-base" value={vForm.ownerUnit} onChange={e => setVForm(f => ({ ...f, ownerUnit: e.target.value }))}>
                    <option value="Escritorio_A">Escritório A</option>
                    <option value="Escritorio_B">Escritório B</option>
                    <option value="Pessoal_Socio">Pessoal do Sócio</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>RENAVAM</label>
                  <input className="input-base" placeholder="0000000000" value={vForm.renavam} onChange={e => setVForm(f => ({ ...f, renavam: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                <button onClick={saveVehicle} className="btn-primary" style={{ flex: 1, padding: '12px' }}>{editingId ? 'Salvar Edição' : 'Salvar Veículo'}</button>
                <button onClick={() => { setShowVehicleModal(false); setEditingId(null); setVForm({ plate: '', brandModel: '', year: '', ownerUnit: 'Escritorio_A', renavam: '' }); }} style={{ flex: 1, padding: '12px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVA MULTA + OCR */}
      {showTicketModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="glass-panel fade-in" style={{ width: 500, padding: 32 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20 }}>Lançar Multa: {selected?.plate}</h3>
            
            {/* OCR Button */}
            <div style={{ marginBottom: 20, padding: 16, background: 'rgba(239,68,68,0.06)', borderRadius: 12, border: '1px dashed rgba(239,68,68,0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#ef4444' }}>Leitura Inteligente</p>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Extraia do PDF do Detran</p>
              </div>
              <button disabled={ocrLoading} onClick={() => fileRef.current?.click()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.5)', background: 'rgba(239,68,68,0.15)', color: '#ef4444', fontWeight: 600, fontSize: 12, cursor: ocrLoading ? 'not-allowed' : 'pointer' }}>
                 {ocrLoading ? 'Lendo...' : '📄 Carregar PDF'}
              </button>
              <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={handleOcr} />
            </div>

            {msg && <div style={{ fontSize: 12, padding: 12, borderRadius: 8, background: msg.includes('❌') ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', color: msg.includes('❌') ? '#ef4444' : '#10b981', marginBottom: 16 }}>{msg}</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Auto de Infração*</label>
                  <input required className="input-base" placeholder="Nº do AIT" value={tForm.infractionCode} onChange={e => setTForm(f => ({ ...f, infractionCode: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Data da Infração*</label>
                  <input required type="date" className="input-base" value={tForm.infractionDate} onChange={e => setTForm(f => ({ ...f, infractionDate: e.target.value }))} />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Valor (R$)*</label>
                  <input required type="number" step="0.01" className="input-base" placeholder="130,16" value={tForm.amount} onChange={e => setTForm(f => ({ ...f, amount: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Pontos</label>
                  <input type="number" className="input-base" placeholder="4" value={tForm.points} onChange={e => setTForm(f => ({ ...f, points: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Status</label>
                   <select className="input-base select-base" value={tForm.status} onChange={e => setTForm(f => ({ ...f, status: e.target.value }))}>
                    <option value="Aberta">Aberta</option>
                    <option value="Recurso">Recurso</option>
                    <option value="Paga">Paga</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                <button onClick={saveTicket} className="btn-primary" style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#7f1d1d,#ef4444)' }}>Salvar e Lançar</button>
                <button onClick={() => setShowTicketModal(false)} style={{ flex: 1, padding: '12px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
