'use client';
import { useState, useEffect, useCallback } from 'react';

const PAYER_UNITS = ['Escritorio_A', 'Escritorio_B', 'Pessoal_Socio'];
const PAYER_LABELS: Record<string, string> = { Escritorio_A: 'Escritório A', Escritorio_B: 'Escritório B', Pessoal_Socio: 'Pessoal do Sócio' };
const LEGAL_TYPES = ['Custas_Processuais', 'Assinaturas_Tokens', 'OAB', 'Protestos_Cartorio', 'Operacional_Escritorio'];
const STATUS_OPTS = ['Aberto', 'Vencido', 'Negociado', 'Pago'];
const CRITICALITY_COLORS: Record<string, string> = { CRÍTICO: '#ef4444', ALTO: '#f97316', MÉDIO: '#eab308', BAIXO: '#3b82f6', PAGO: '#6b7280' };

const emptyForm = {
  description: '', originalValue: '', dueDate: '', status: 'Aberto',
  unitId: '', categoryId: '', payerUnit: '', fundSource: '', legalType: '',
  impactRisk: '1', contactHistory: '', isShared: false, sharePercent: '50',
  protestRegistry: '', protestTitle: '', isRisk: '',
};

export default function PassivosPage() {
  const [liabilities, setLiabilities] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [filterUnit, setFilterUnit] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [contactEdit, setContactEdit] = useState<{ id: string; value: string } | null>(null);

  const loadData = useCallback(() => {
    const qs = new URLSearchParams();
    if (filterUnit) qs.set('payerUnit', filterUnit);
    if (filterStatus) qs.set('status', filterStatus);
    fetch(`/api/liabilities?${qs}`).then(r => r.json()).then(setLiabilities);
  }, [filterUnit, filterStatus]);

  useEffect(() => {
    fetch('/api/units').then(r => r.json()).then(setUnits);
    fetch('/api/categories').then(r => r.json()).then(setCategories);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const f = (k: string, v: unknown) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const payload: Record<string, unknown> = {
      description: form.description, originalValue: form.originalValue, dueDate: form.dueDate,
      status: form.status, unitId: form.unitId, categoryId: form.categoryId,
      payerUnit: form.payerUnit, fundSource: form.fundSource, legalType: form.legalType,
      impactRisk: form.impactRisk, contactHistory: form.contactHistory,
      isShared: form.isShared, sharePercent: form.isShared ? form.sharePercent : null,
    };
    if (form.isRisk === 'protest') payload.protest = { registry: form.protestRegistry, titleNumber: form.protestTitle };

    const url = editId ? `/api/liabilities/${editId}` : '/api/liabilities';
    const method = editId ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    setForm({ ...emptyForm }); setEditId(null); setShowForm(false); setLoading(false); loadData();
  };

  const handleDelete = async (id: string, contactHistory?: string) => {
    let restore = false;
    if (contactHistory && contactHistory.includes('[QUOTE_IDS:')) {
      const ask = confirm('Este passivo foi gerado pela Central de Compras.\nDeseja DEVOLVER os itens para a aba de Pendentes?\n\n[OK] = Devolver p/ Compras\n[Cancelar] = Apenas Apagar Passivo');
      restore = ask;
    } else {
      if (!confirm('Tem certeza que deseja excluir permanentemente este Passivo?')) return;
    }
    
    await fetch(`/api/liabilities/${id}?restoreCompras=${restore}`, { method: 'DELETE' });
    loadData();
  };

  const handleDuplicate = (item: any) => {
    setForm({
      ...emptyForm, description: item.description, originalValue: String(item.originalValue),
      unitId: item.unitId, categoryId: item.categoryId, payerUnit: item.payerUnit,
      fundSource: item.fundSource || '', legalType: item.legalType || '',
      impactRisk: String(item.impactRisk), isShared: item.isShared, sharePercent: String(item.sharePercent || '50'),
      isRisk: '', dueDate: '',
    });
    setEditId(null); setShowForm(true);
  };

  const handleEdit = (item: any) => {
    setForm({
      description: item.description, originalValue: String(item.originalValue), dueDate: item.dueDate?.slice(0, 10),
      status: item.status, unitId: item.unitId, categoryId: item.categoryId,
      payerUnit: item.payerUnit, fundSource: item.fundSource || '', legalType: item.legalType || '',
      impactRisk: String(item.impactRisk), contactHistory: item.contactHistory || '',
      isShared: item.isShared, sharePercent: String(item.sharePercent || '50'),
      protestRegistry: '', protestTitle: '', isRisk: '',
    });
    setEditId(item.id); setShowForm(true);
  };

  const saveContact = async (id: string) => {
    if (!contactEdit) return;
    await fetch(`/api/liabilities/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contactHistory: contactEdit.value }) });
    setContactEdit(null); loadData();
  };

  const groupedCats = categories.reduce((acc: Record<string, any[]>, cat: any) => {
    acc[cat.subcategory] = [...(acc[cat.subcategory] || []), cat];
    return acc;
  }, {});

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 700 }}>Passivos / Despesas</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>CRUD completo com duplicação e histórico de negociação</p>
        </div>
        <button className="btn-primary" style={{ width: 'auto', padding: '12px 24px' }} onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ ...emptyForm }); }}>
          {showForm ? '✕ Fechar' : '+ Novo Passivo'}
        </button>
      </div>

      {/* FILTROS */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        <select className="input-base select-base" style={{ maxWidth: 200 }} value={filterUnit} onChange={e => setFilterUnit(e.target.value)}>
          <option value="">Todas as Unidades</option>
          {PAYER_UNITS.map(u => <option key={u} value={u}>{PAYER_LABELS[u]}</option>)}
        </select>
        <select className="input-base select-base" style={{ maxWidth: 160 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Qualquer Status</option>
          {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={loadData} style={{ padding: '10px 18px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>↺ Atualizar</button>
      </div>

      {/* FORMULÁRIO */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel fade-in" style={{ marginBottom: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h3 style={{ fontWeight: 600 }}>{editId ? 'Editar Passivo' : 'Novo Passivo'}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 16 }}>
            <div><label>Descrição *</label><input required className="input-base" placeholder="Ex: NF 1234 – Aluguel" value={form.description} onChange={e => f('description', e.target.value)} /></div>
            <div><label>Valor Original (R$) *</label><input required type="number" step="0.01" className="input-base" value={form.originalValue} onChange={e => f('originalValue', e.target.value)} /></div>
            <div><label>Vencimento *</label><input required type="date" className="input-base" value={form.dueDate} onChange={e => f('dueDate', e.target.value)} /></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 16 }}>
            <div><label>Unidade Vinculada *</label>
              <select required className="input-base select-base" value={form.unitId} onChange={e => f('unitId', e.target.value)}>
                <option value="">Selecione</option>
                {units.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div><label>Unidade Pagadora *</label>
              <select required className="input-base select-base" value={form.payerUnit} onChange={e => f('payerUnit', e.target.value)}>
                <option value="">Selecione</option>
                {PAYER_UNITS.map(u => <option key={u} value={u}>{PAYER_LABELS[u]}</option>)}
              </select>
            </div>
            <div><label>Categoria *</label>
              <select required className="input-base select-base" value={form.categoryId} onChange={e => f('categoryId', e.target.value)}>
                <option value="">Selecione</option>
                {Object.entries(groupedCats).map(([sub, cats]) => (
                  <optgroup key={sub} label={`── ${sub}`}>
                    {(cats as any[]).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div><label>Status</label>
              <select className="input-base select-base" value={form.status} onChange={e => f('status', e.target.value)}>
                {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 16 }}>
            <div><label>Tipo Jurídico</label>
              <select className="input-base select-base" value={form.legalType} onChange={e => f('legalType', e.target.value)}>
                <option value="">Nenhum</option>
                {LEGAL_TYPES.map(t => <option key={t} value={t}>{t.replaceAll('_', ' ')}</option>)}
              </select>
            </div>
            <div><label>Origem do Recurso</label><input className="input-base" placeholder="Ex: Conta PJ, Cartão" value={form.fundSource} onChange={e => f('fundSource', e.target.value)} /></div>
            <div><label>Risco de Impacto (1-5)</label>
              <input type="number" min={1} max={5} className="input-base" value={form.impactRisk} onChange={e => f('impactRisk', e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.isShared} onChange={e => f('isShared', e.target.checked)} style={{ accentColor: 'var(--accent-color)' }} />
                Rateio A + B
              </label>
              {form.isShared && <input type="number" min={0} max={100} className="input-base" placeholder="% para A (ex: 50)" value={form.sharePercent} onChange={e => f('sharePercent', e.target.value)} style={{ marginTop: 8 }} />}
            </div>
          </div>
          {/* Risco */}
          <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: 16 }}>
            <label style={{ display: 'flex', gap: 8, cursor: 'pointer', color: 'var(--danger-color)', fontWeight: 600, marginBottom: 12 }}>
              <input type="checkbox" checked={form.isRisk === 'protest'} onChange={e => f('isRisk', e.target.checked ? 'protest' : '')} style={{ accentColor: '#ef4444' }} />
              RISCO SISBAJUD (Protesto em Cartório)
            </label>
            {form.isRisk === 'protest' && (
              <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <input className="input-base" placeholder="Cartório / Ofício" value={form.protestRegistry} onChange={e => f('protestRegistry', e.target.value)} />
                  <input className="input-base" placeholder="Número do Título" value={form.protestTitle} onChange={e => f('protestTitle', e.target.value)} />
                </div>
              </div>
            )}
          </div>
          <div><label>Histórico de Negociação / Contato</label>
            <textarea className="input-base" rows={2} placeholder="Ex: Falei com João do cartório X em 20/03, proposta de desconto de 20%..." value={form.contactHistory} onChange={e => f('contactHistory', e.target.value)} style={{ resize: 'vertical' }} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary" style={{ marginTop: 4 }}>
            {loading ? 'Salvando...' : editId ? '✓ Salvar Alterações' : '+ Lançar Passivo'}
          </button>
        </form>
      )}

      {/* TABELA */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--card-border)', background: 'rgba(0,0,0,0.3)' }}>
              {['Descrição', 'Valor', 'Vencimento', 'Dias', 'Unidade', 'Risco', 'Status', 'Ações'].map(h => (
                <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {liabilities.length === 0 && (
              <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>Nenhum passivo cadastrado ainda. Clique em "+ Novo Passivo" para começar.</td></tr>
            )}
            {liabilities.map((item: any) => {
              const critColor = CRITICALITY_COLORS[item.criticality?.level] || '#6b7280';
              return (
                <>
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--card-border)', transition: 'background 0.2s' }} onMouseEnter={e => (e.currentTarget.style.background='rgba(255,255,255,0.03)')} onMouseLeave={e => (e.currentTarget.style.background='transparent')}>
                    <td style={{ padding: '12px 16px' }}>
                      <p style={{ fontWeight: 500, fontSize: 13 }}>{item.description}</p>
                      {item.trafficTicket?.vehicle?.plate && <span style={{ fontSize: 10, color: '#f97316' }}>🚗 Placa: {item.trafficTicket.vehicle.plate}</span>}
                      {item.protest && <span style={{ fontSize: 10, color: '#ef4444' }}>⚖ Protestado</span>}
                      {item.isShared && <span style={{ fontSize: 10, color: 'var(--accent-color)', marginLeft: 6 }}>⚖ Rateio {item.sharePercent*100}%</span>}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>R$ {item.updatedValue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12 }}>{new Date(item.dueDate).toLocaleDateString('pt-BR')}</td>
                    <td style={{ padding: '12px 16px', color: item.daysOverdue > 0 ? '#ef4444' : '#10b981', fontWeight: 600, fontSize: 13 }}>{item.daysOverdue}d</td>
                    <td style={{ padding: '12px 16px', fontSize: 12 }}>{PAYER_LABELS[item.payerUnit] || item.payerUnit}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 4, background: `${critColor}20`, color: critColor, fontWeight: 600 }}>
                        {item.criticality?.level}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 4, background: item.status === 'Pago' ? 'rgba(16,185,129,0.2)' : item.status === 'Vencido' ? 'rgba(239,68,68,0.2)' : 'rgba(59,130,246,0.2)', color: item.status === 'Pago' ? '#10b981' : item.status === 'Vencido' ? '#ef4444' : 'var(--accent-color)' }}>
                        {item.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => handleEdit(item)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 11 }}>✏</button>
                        <button onClick={() => handleDuplicate(item)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--accent-color)', cursor: 'pointer', fontSize: 11 }} title="Duplicar lancamento">⧉</button>
                        <button onClick={() => handleDelete(item.id, item.contactHistory)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: 11 }}>🗑</button>
                        <button onClick={() => setContactEdit(contactEdit?.id === item.id ? null : { id: item.id, value: item.contactHistory || '' })} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--card-border)', background: 'transparent', color: '#eab308', cursor: 'pointer', fontSize: 11 }} title="Histórico de Negociação">💬</button>
                      </div>
                    </td>
                  </tr>
                  {contactEdit?.id === item.id && (
                    <tr key={`contact-${item.id}`} style={{ background: 'rgba(234,179,8,0.05)' }}>
                      <td colSpan={8} style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <textarea className="input-base" style={{ flex: 1, resize: 'vertical' }} rows={2} value={contactEdit?.value ?? ''} onChange={e => contactEdit && setContactEdit({ ...contactEdit, value: e.target.value })} placeholder="Registre aqui o histórico de negociação, cartório, proposta de desconto..." />
                          <button className="btn-primary" style={{ width: 'auto', padding: '0 20px' }} onClick={() => saveContact(item.id)}>Salvar</button>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
