'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';

const OcrUpload = dynamic(() => import('@/components/OcrUpload'), { ssr: false });

/* ======================== HELPERS ======================== */
const fmt = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const RECURRENCE_OPTS = [
  { value: 'none', label: 'Não repetir', emoji: '1️⃣' },
  { value: 'monthly', label: 'Mensal', emoji: '📅' },
  { value: 'quarterly', label: 'Trimestral', emoji: '🗓' },
  { value: 'annual', label: 'Anual', emoji: '📆' },
];

/* ======================== CHIPS ======================== */
function Chip({ label, emoji, selected, danger, onClick }: { label: string; emoji?: string; selected?: boolean; danger?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{
      padding: '14px 20px', borderRadius: 12,
      border: `2px solid ${selected ? (danger ? '#ef4444' : 'var(--accent-color)') : 'var(--card-border)'}`,
      background: selected ? (danger ? 'rgba(239,68,68,0.18)' : 'rgba(59,130,246,0.18)') : 'rgba(255,255,255,0.03)',
      color: selected ? (danger ? '#ef4444' : '#fff') : 'var(--text-secondary)',
      cursor: 'pointer', fontSize: 14, fontWeight: selected ? 700 : 400, transition: 'all 0.15s',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 110,
      transform: selected ? 'scale(1.04)' : 'scale(1)',
      boxShadow: selected ? `0 0 16px ${danger ? 'rgba(239,68,68,0.3)' : 'rgba(59,130,246,0.3)'}` : 'none',
    }}>
      {emoji && <span style={{ fontSize: 24 }}>{emoji}</span>}
      <span style={{ lineHeight: 1.2, textAlign: 'center' }}>{label}</span>
    </button>
  );
}

function StepLabel({ step, label }: { step: number; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{step}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: 0.5 }}>{label}</span>
    </div>
  );
}

interface OcrResult { value?: string; dueDate?: string; registry?: string; creditor?: string; titleNumber?: string; rawText?: string; }

/* ======================== MAIN COMPONENT ======================== */
export default function EntradaRapida() {
  // Cascata
  const [unit, setUnit] = useState<any | null>(null);
  const [units, setUnits] = useState<any[]>([]);
  const [type, setType] = useState<string | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [item, setItem] = useState<any | null>(null);
  const [cascadeTree, setCascadeTree] = useState<any>({});

  // Valores
  const [value, setValue] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [recurrence, setRecurrence] = useState('none');

  // Campos de Protesto
  const [protestFields, setProtestFields] = useState({
    registry: '', titleNumber: '', nomeCredor: '', cnpjCredor: '',
    dataEmissao: '', dataLavratura: '', valorCustas: '',
    valorPagoCredor: '',
  });

  // Upload de documentos de protesto
  const [filePagamento, setFilePagamento] = useState<File | null>(null);
  const [fileAnuencia, setFileAnuencia] = useState<File | null>(null);

  // Multa fields
  const [plate, setPlate] = useState('');
  const [agency, setAgency] = useState('');
  const [infraction, setInfraction] = useState('');
  const [isShared, setIsShared] = useState(false);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');

  // Status
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [showOcr, setShowOcr] = useState(false);

  const fileRefPag = useRef<HTMLInputElement>(null);
  const fileRefAnu = useRef<HTMLInputElement>(null);

  // Load data
  useEffect(() => {
    fetch('/api/units').then((r: any) => r.json()).then(setUnits);
    fetch('/api/vehicles').then((r: any) => r.json()).then(setVehicles);
    fetch('/api/cascade/items')
      .then((r: any) => r.json())
      .then((items: any[]) => {
        const tree: any = {
          Escritorio_A: { Fixo: { label: 'Custo Fixo', emoji: '🏛', groups: {} }, Variavel: { label: 'Custo Variável', emoji: '📈', groups: {} }, Risco_Critico: { label: 'Risco Crítico', emoji: '🚨', groups: {} } },
          Pessoal_Socio: { Fixo: { label: 'Despesa Fixa', emoji: '🏠', groups: {} }, Variavel: { label: 'Despesa Variável', emoji: '📈', groups: {} }, Risco_Critico: { label: 'Risco Crítico', emoji: '🚨', groups: {} } }
        };
        items.forEach(item => {
          const u = item.unitKey; const t = item.typeKey; const g = item.groupLabel;
          if (tree[u]?.[t]) {
            if (!tree[u][t].groups[g]) tree[u][t].groups[g] = { label: g, emoji: item.emoji || '📂', items: [] };
            tree[u][t].groups[g].items.push(item);
          }
        });
        setCascadeTree(tree);
      });
  }, []);

  const treeKey = unit ? (unit.type === 'PJ' ? 'Escritorio_A' : 'Pessoal_Socio') : null;
  const types = treeKey ? Object.keys(cascadeTree[treeKey] || {}) : [];
  const groups = treeKey && type ? Object.keys(cascadeTree[treeKey][type]?.groups || {}) : [];
  const items = treeKey && type && group ? cascadeTree[treeKey][type]?.groups[group]?.items || [] : [];

  const isProtest = item?.riskType === 'protest';
  const isFine = item?.riskType === 'fine';
  const isFixo = type === 'Fixo';

  const selectUnit = (u: any) => { setUnit(u); setType(null); setGroup(null); setItem(null); };
  const selectType = (t: string) => { setType(t); setGroup(null); setItem(null); };
  const selectGroup = (g: string) => { setGroup(g); setItem(null); };
  const selectItem = (i: any) => {
    setItem(i);
    if (i.riskType === 'protest') setProtestFields(f => ({ ...f, registry: '', titleNumber: '' }));
    if (i.riskType === 'fine') { setPlate(''); setAgency(''); setInfraction(''); }
    if (i.id?.includes('multa_ab')) setIsShared(true);
    // Autoprenchimento para Aluguel: sugerir recorrência mensal
    if (i.id?.includes('aluguel') || i.label?.toLowerCase().includes('aluguel')) setRecurrence('monthly');
  };

  const canSubmit = unit && type && group && item && value && dueDate;

  // Haircut calculation (para protestos)
  const valorOriginal = Number(value) || 0;
  const valorPagoNum = Number(protestFields.valorPagoCredor) || 0;
  const valorCustasNum = Number(protestFields.valorCustas) || 0;
  const totalBaixa = valorPagoNum + valorCustasNum;
  const haircut = valorOriginal > 0 && totalBaixa > 0 ? valorOriginal - totalBaixa : null;

  const generateDates = (base: Date, rec: string): Date[] => {
    const dates: Date[] = [base];
    if (rec === 'none') return dates;
    const endOf = new Date(base.getFullYear(), 11, 31);
    let cur = new Date(base);
    while (true) {
      const add = rec === 'monthly' ? 1 : rec === 'quarterly' ? 3 : 12;
      cur = new Date(cur); cur.setMonth(cur.getMonth() + add);
      if (cur > endOf) break;
      dates.push(new Date(cur));
    }
    return dates;
  };

  const doSave = async (): Promise<string | null> => {
    if (!canSubmit || !item || !unit) return null;
    setSaving(true); setError(''); setSuccess('');

    try {
      // 1. Categoria
      const catsRes = await fetch('/api/categories');
      const cats: any[] = await catsRes.json();
      let cat = cats.find((c: any) => c.name === item.categoryName && c.group === item.categoryGroup);
      if (!cat) {
        const r = await fetch('/api/categories', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: item.categoryName, group: item.categoryGroup, type: item.categoryType, subcategory: item.categorySubcategory })
        });
        cat = await r.json();
      }
      if (!cat?.id) { setError(`Erro ao obter categoria: ${item.categoryName}`); setSaving(false); return null; }

      // 2. Enum payerUnit
      let payerEnum = 'Pessoal_Socio';
      const uName = unit.name.toUpperCase();
      if (uName.includes(' A')) payerEnum = 'Escritorio_A';
      else if (uName.includes(' B')) payerEnum = 'Escritorio_B';

      const baseDueDate = new Date(dueDate + 'T12:00:00');
      const dates = generateDates(baseDueDate, recurrence);
      let lastLiabilityId: string | null = null;

      for (const d of dates) {
        const url = isFine ? '/api/tickets' : '/api/liabilities';
        const payload: Record<string, unknown> = isFine ? {
          vehicleId: selectedVehicleId,
          infractionCode: infraction,
          infractionDate: d.toISOString(),
          amount: valorOriginal,
          status: 'Aberta'
        } : {
          description: notes ? `${item.label} — ${notes}` : item.label,
          originalValue: valorOriginal,
          updatedValue: valorOriginal,
          dueDate: d.toISOString(),
          status: 'Aberto',
          unitId: unit.id,
          categoryId: cat!.id,
          payerUnit: payerEnum,
          legalType: item.legalType || null,
          impactRisk: item.impactRisk,
          isShared: isShared || item.id === 'multa_ab',
          sharePercent: isShared ? 0.5 : null,
          contactHistory: null,
          ...(isProtest ? { protest: {
            registry: protestFields.registry,
            titleNumber: protestFields.titleNumber,
            nomeCredor: protestFields.nomeCredor,
            cnpjCredor: protestFields.cnpjCredor,
            valorTaxasCartorio: valorCustasNum || null,
            valorPago: valorPagoNum || null,
            statusBaixa: 'Aberto',
          }} : {})
        };

        const res = await fetch(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Falha ao salvar lançamento');
        const created = await res.json();
        lastLiabilityId = isFine ? created.liability.id : created.id;

      }

      // 3. Upload de anexos do protesto
      if (isProtest && lastLiabilityId) {
        // Precisamos do protestId — re-fetch o liability para pegar o protest.id
        const liabRes = await fetch(`/api/liabilities/${lastLiabilityId}`);
        if (liabRes.ok) {
          const liab = await liabRes.json();
          const protestId = liab.protest?.id;
          if (protestId) {
            for (const [file, label] of [[filePagamento, 'Comprovante de Pagamento'], [fileAnuencia, 'Carta de Anuência']] as [File | null, string][]) {
              if (!file) continue;
              const fd = new FormData();
              fd.append('file', file);
              fd.append('protestId', protestId);
              fd.append('label', label);
              await fetch('/api/protests/attachments', { method: 'POST', body: fd });
            }
          }
        }
      }

      setSaving(false);
      return lastLiabilityId;
    } catch (err: any) {
      setError(`Erro: ${err.message}`);
      setSaving(false);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await doSave();
    if (id) {
      setSuccess('✅ Passivo lançado com sucesso!');
      resetAll();
    }
  };

  const handleSaveAndNext = async () => {
    // Salva mas mantém unit/type
    const savedUnit = unit;
    const id = await doSave();
    if (id) {
      setSuccess('✅ Salvo! Pronto para o próximo lançamento.');
      // Preserva Unidade, limpa o resto
      setUnit(savedUnit);
      setType(null); setGroup(null); setItem(null);
      setValue(''); setDueDate(''); setNotes('');
      setRecurrence('none'); setIsShared(false);
      setProtestFields({ registry: '', titleNumber: '', nomeCredor: '', cnpjCredor: '', dataEmissao: '', dataLavratura: '', valorCustas: '', valorPagoCredor: '' });
      setFilePagamento(null); setFileAnuencia(null);
      setPlate(''); setAgency(''); setInfraction('');
    }
  };

  const resetAll = () => {
    setUnit(null); setType(null); setGroup(null); setItem(null);
    setValue(''); setDueDate(''); setNotes(''); setRecurrence('none');
    setIsShared(false);
    setProtestFields({ registry: '', titleNumber: '', nomeCredor: '', cnpjCredor: '', dataEmissao: '', dataLavratura: '', valorCustas: '', valorPagoCredor: '' });
    setFilePagamento(null); setFileAnuencia(null);
    setPlate(''); setAgency(''); setInfraction('');
  };

  const handleOcr = (result: OcrResult) => {
    setSuccess('✅ Dados extraídos com sucesso! Por favor, revise os campos antes de salvar.');
    setTimeout(() => setSuccess(''), 5000);

    // 1. Forçar seleção da Cascata para Risco Crítico -> Protesto
    if (cascadeTree) {
      const tKey = treeKey || 'Escritorio_A';
      const tNode = cascadeTree[tKey]?.['Risco_Critico'];
      if (tNode) {
        setType('Risco_Critico');
        const gKeys = Object.keys(tNode.groups);
        for (const gk of gKeys) {
          const found = tNode.groups[gk].items.find((i: any) => i.riskType === 'protest');
          if (found) {
            setGroup(gk);
            setItem(found);
            break;
          }
        }
      }
    }

    // 2. Preencher Valores
    if (result.value) setValue(result.value);
    if (result.dueDate) setDueDate(result.dueDate);

    setProtestFields(f => ({
      ...f,
      registry: result.registry || f.registry,
      titleNumber: result.titleNumber || f.titleNumber,
      nomeCredor: result.creditor || f.nomeCredor,
    }));

    // 3. Focar no campo "Valor Pago ao Credor" (Cancelamento)
    setTimeout(() => {
      const el = document.querySelector('input[placeholder="Valor Pago ao Credor"]') as HTMLInputElement;
      if (el) el.focus();
    }, 400);
  };

  /* ======================== RENDER ======================== */
  return (
    <div className="fade-in" style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 700 }}>⚡ Entrada Rápida</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Selecione com cliques · Campos inteligentes por contexto</p>
        </div>
        <button type="button" onClick={() => setShowOcr(!showOcr)} style={{ padding: '12px 20px', borderRadius: 8, border: '2px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          📄 {showOcr ? 'Fechar Importação' : 'Carregar PDF de Protesto'}
        </button>
      </div>

      {showOcr && (
        <div className="glass-panel fade-in" style={{ marginBottom: 24 }}>
          <OcrUpload onResult={handleOcr} />
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* STEP 1 */}
        <div className="glass-panel" style={{ marginBottom: 16 }}>
          <StepLabel step={1} label="QUEM VAI PAGAR?" />
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {units.map((u: any) => (
              <Chip key={u.id} label={u.name} emoji={u.type === 'PJ' ? '🏛' : '👤'} selected={unit?.id === u.id} onClick={() => selectUnit(u)} />
            ))}
          </div>
        </div>

        {/* STEP 2 */}
        {unit && (
          <div className="glass-panel fade-in" style={{ marginBottom: 16 }}>
            <StepLabel step={2} label="QUAL O TIPO?" />
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {types.map(t => {
                const info = cascadeTree[treeKey!][t];
                return <Chip key={t} label={info.label} emoji={info.emoji} selected={type === t} danger={t === 'Risco_Critico'} onClick={() => selectType(t)} />;
              })}
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {unit && type && (
          <div className="glass-panel fade-in" style={{ marginBottom: 16 }}>
            <StepLabel step={3} label="QUAL O GRUPO?" />
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {groups.map(g => {
                const info = cascadeTree[treeKey!][type].groups[g];
                return <Chip key={g} label={info.label} emoji={info.emoji} selected={group === g} danger={type === 'Risco_Critico'} onClick={() => selectGroup(g)} />;
              })}
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {unit && type && group && (
          <div className="glass-panel fade-in" style={{ marginBottom: 16 }}>
            <StepLabel step={4} label="QUAL O ITEM?" />
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {items.map((i: any) => (
                <Chip key={i.id} label={i.label} emoji={i.emoji} selected={item?.id === i.id} danger={i.impactRisk >= 4} onClick={() => selectItem(i)} />
              ))}
            </div>
            {item && (
              <div className="fade-in" style={{ marginTop: 16, padding: '12px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--card-border)', display: 'flex', gap: 24, flexWrap: 'wrap', fontSize: 12 }}>
                <span>📁 <strong>{item.categoryName}</strong></span>
                <span>🔖 {item.categoryType}</span>
                <span>⚡ Risco: <strong style={{ color: item.impactRisk >= 4 ? '#ef4444' : item.impactRisk === 3 ? '#f97316' : '#10b981' }}>{item.impactRisk}/5</strong></span>
                {item.legalType && <span>⚖ {item.legalType.replaceAll('_', ' ')}</span>}
                {item.isRecurrency && <span style={{ color: 'var(--accent-color)' }}>🔄 Aceita recorrência</span>}
              </div>
            )}
          </div>
        )}

        {/* STEP 5 — VALORES */}
        {item && (
          <div className="glass-panel fade-in" style={{ marginBottom: 16 }}>
            <StepLabel step={5} label="VALOR & DATA" />
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
              <div>
                <label>Valor {isProtest ? 'Protestado (Original)' : '(R$)'} *</label>
                <input required autoFocus type="number" step="0.01" min="0.01" className="input-base"
                  style={{ fontSize: 22, fontWeight: 700, padding: '14px 16px' }}
                  placeholder="0,00" value={value} onChange={e => setValue(e.target.value)} />
              </div>
              <div>
                <label>Data de Vencimento *</label>
                <input required type="date" className="input-base" style={{ fontSize: 16, padding: '14px 16px' }}
                  value={dueDate} onChange={e => setDueDate(e.target.value)} />
              </div>
            </div>

            {/* ===== CAMPOS CONDICIONAIS: PROTESTO ===== */}
            {isProtest && (
              <div className="fade-in" style={{ marginTop: 20, padding: 16, borderRadius: 12, background: 'rgba(239,68,68,0.06)', border: '2px solid rgba(239,68,68,0.3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <p style={{ fontSize: 13, color: '#ef4444', fontWeight: 800, letterSpacing: 1 }}>⚖ DADOS DO PROTESTO EM CARTÓRIO</p>
                  <a href="https://www.protestosp.com.br/" target="_blank" rel="noopener noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', textDecoration: 'none', fontWeight: 700, fontSize: 12 }}>
                    🔍 Abrir CENPROT-SP
                  </a>
                </div>

                {/* Cartório e Protocolo */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Cartório / Ofício *</label>
                    <input required={isProtest} className="input-base" placeholder="Ex: 1º Tabelião de Protestos de SP" value={protestFields.registry} onChange={e => setProtestFields(f => ({ ...f, registry: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Nº do Protocolo / Título</label>
                    <input className="input-base" placeholder="Ex: 00123456" value={protestFields.titleNumber} onChange={e => setProtestFields(f => ({ ...f, titleNumber: e.target.value }))} />
                  </div>
                </div>

                {/* Datas */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Data de Emissão do Título</label>
                    <input type="date" className="input-base" value={protestFields.dataEmissao} onChange={e => setProtestFields(f => ({ ...f, dataEmissao: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Data da Lavratura do Protesto</label>
                    <input type="date" className="input-base" value={protestFields.dataLavratura} onChange={e => setProtestFields(f => ({ ...f, dataLavratura: e.target.value }))} />
                  </div>
                </div>

                {/* Credor */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Nome do Credor</label>
                    <input className="input-base" placeholder="Ex: Banco Bradesco S/A" value={protestFields.nomeCredor} onChange={e => setProtestFields(f => ({ ...f, nomeCredor: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>CNPJ/CPF do Credor</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input className="input-base" placeholder="00.000.000/0001-00" value={protestFields.cnpjCredor} onChange={e => setProtestFields(f => ({ ...f, cnpjCredor: e.target.value }))} style={{ flex: 1 }} />
                      <button type="button" onClick={() => { if (protestFields.cnpjCredor) navigator.clipboard.writeText(protestFields.cnpjCredor); }}
                        title="Copiar CNPJ" style={{ padding: '0 12px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)', cursor: 'pointer', color: 'var(--text-secondary)' }}>📋</button>
                    </div>
                  </div>
                </div>

                {/* Negociação Financeira + Haircut */}
                <div style={{ borderTop: '1px solid rgba(239,68,68,0.2)', paddingTop: 14, marginTop: 4 }}>
                  <p style={{ fontSize: 11, color: '#f97316', fontWeight: 700, marginBottom: 10, letterSpacing: 1 }}>💰 NEGOCIAÇÃO (opcional — preencha se já negociado)</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Valor Pago ao Credor</label>
                      <input type="number" step="0.01" className="input-base" placeholder="0,00" value={protestFields.valorPagoCredor} onChange={e => setProtestFields(f => ({ ...f, valorPagoCredor: e.target.value }))} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Custas de Cartório</label>
                      <input type="number" step="0.01" className="input-base" placeholder="0,00" value={protestFields.valorCustas} onChange={e => setProtestFields(f => ({ ...f, valorCustas: e.target.value }))} />
                    </div>
                  </div>

                  {/* Cálculo Haircut em Tempo Real */}
                  {totalBaixa > 0 && (
                    <div className="fade-in" style={{ padding: '14px 16px', borderRadius: 10, background: haircut !== null && haircut > 0 ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)', border: `1px solid ${haircut !== null && haircut > 0 ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <p style={{ fontSize: 12, fontWeight: 700, color: haircut !== null && haircut > 0 ? '#10b981' : '#ef4444' }}>
                          💡 TOTAL PARA BAIXA · ECONOMIA (HAIRCUT)
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3 }}>
                          {fmt(totalBaixa)} a pagar · Base: {fmt(valorOriginal)}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: 22, fontWeight: 800, color: haircut !== null && haircut > 0 ? '#10b981' : '#ef4444' }}>
                          {haircut !== null ? (haircut > 0 ? `-${fmt(haircut)}` : `+${fmt(Math.abs(haircut))} a mais`) : '—'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Uploads específicos */}
                <div style={{ borderTop: '1px solid rgba(239,68,68,0.2)', paddingTop: 14, marginTop: 14 }}>
                  <p style={{ fontSize: 11, color: '#ef4444', fontWeight: 700, marginBottom: 10, letterSpacing: 1 }}>📎 DOCUMENTOS DO PROTESTO</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    {[
                      { label: '💸 Comprovante de Pagamento', file: filePagamento, setFile: setFilePagamento, ref: fileRefPag },
                      { label: '📄 Carta de Anuência', file: fileAnuencia, setFile: setFileAnuencia, ref: fileRefAnu },
                    ].map(({ label, file, setFile, ref }) => (
                      <div key={label}>
                        <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</label>
                        <div onClick={() => ref.current?.click()}
                          style={{ marginTop: 6, padding: '12px', borderRadius: 8, border: `2px dashed ${file ? 'rgba(16,185,129,0.5)' : 'rgba(255,255,255,0.15)'}`, background: file ? 'rgba(16,185,129,0.06)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', textAlign: 'center', fontSize: 12, color: file ? '#10b981' : 'var(--text-secondary)', transition: 'all 0.15s' }}>
                          {file ? `✅ ${file.name}` : '📤 Clique para anexar PDF/Imagem'}
                          <input ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => setFile(e.target.files?.[0] || null)} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {isFine && (
              <div className="fade-in" style={{ marginTop: 16, padding: 16, borderRadius: 12, background: 'rgba(59,130,246,0.06)', border: '2px solid rgba(59,130,246,0.3)' }}>
                <p style={{ fontSize: 13, color: 'var(--accent-color)', fontWeight: 800, letterSpacing: 1, marginBottom: 14 }}>🚗 DADOS DA MULTA DE TRÂNSITO</p>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Veículo *</label>
                    <select required={isFine} className="input-base select-base" value={selectedVehicleId} onChange={e => setSelectedVehicleId(e.target.value)}>
                      <option value="">Selecione um veículo</option>
                      {vehicles.map((v: any) => (
                        <option key={v.id} value={v.id}>{v.plate} - {v.brandModel}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Auto de Infração</label>
                    <input className="input-base" placeholder="Nº do AIT" value={infraction} onChange={e => setInfraction(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {item?.id === 'multa_ab' && (
              <div className="fade-in" style={{ marginTop: 16, padding: 14, borderRadius: 8, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}>
                <p style={{ fontSize: 13, color: 'var(--accent-color)', fontWeight: 700 }}>🚗 Lançamento Simplificado de Multa (Compartilhada)</p>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>Para gerenciar infrações detalhadamente com a placa, acesse a <strong>Central de Veículos</strong> no menu lateral.</p>
                <p style={{ fontSize: 11, color: 'var(--accent-color)', marginTop: 8 }}>⚖ Rateio 50/50 aplicado automaticamente entre Escritório A e B.</p>
              </div>
            )}

            {/* RECORRÊNCIA */}
            {item?.isRecurrency && (
              <div className="fade-in" style={{ marginTop: 16 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>🔄 REPETIR ESTE LANÇAMENTO?</p>
                <div style={{ display: 'flex', gap: 10 }}>
                  {RECURRENCE_OPTS.map(opt => (
                    <button key={opt.value} type="button" onClick={() => setRecurrence(opt.value)}
                      style={{ padding: '10px 16px', borderRadius: 8, border: `1px solid ${recurrence === opt.value ? 'var(--accent-color)' : 'var(--card-border)'}`, background: recurrence === opt.value ? 'rgba(59,130,246,0.15)' : 'transparent', color: recurrence === opt.value ? '#fff' : 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, fontWeight: recurrence === opt.value ? 700 : 400 }}>
                      {opt.emoji} {opt.label}
                    </button>
                  ))}
                </div>
                {recurrence !== 'none' && (
                  <p style={{ fontSize: 11, color: 'var(--accent-color)', marginTop: 8 }}>
                    ✅ Serão gerados lançamentos até Dezembro/{new Date().getFullYear()}.
                  </p>
                )}
              </div>
            )}

            {/* OBSERVAÇÕES */}
            <div style={{ marginTop: 16 }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Observações / Número da NF (opcional)</label>
              <input className="input-base" placeholder="Ex: NF 4521, referente a reparo no ar condicionado..." value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
        )}

        {/* BOTÕES DE AÇÃO */}
        {item && (
          <div className="fade-in" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="submit" disabled={!canSubmit || saving} className="btn-primary"
              style={{ flex: 2, fontSize: 16, padding: '18px', background: item?.impactRisk >= 4 ? 'linear-gradient(135deg,#7f1d1d,#ef4444)' : undefined }}>
              {saving ? '⏳ Salvando...' : '⚡ Lançar Passivo'}
            </button>
            <button type="button" disabled={!canSubmit || saving} onClick={handleSaveAndNext}
              style={{ flex: 1, fontSize: 14, padding: '18px', borderRadius: 12, border: '2px solid var(--accent-color)', background: 'rgba(59,130,246,0.1)', color: 'var(--accent-color)', cursor: 'pointer', fontWeight: 700 }}>
              💾 Salvar e Lançar Outro
            </button>
            <button type="button" onClick={resetAll}
              style={{ padding: '18px 24px', borderRadius: 12, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 14 }}>
              ↺ Reiniciar
            </button>
          </div>
        )}

        {success && (
          <div className="fade-in" style={{ marginTop: 16, padding: 16, borderRadius: 8, background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981', fontWeight: 600 }}>
            {success}
          </div>
        )}
        {error && (
          <div style={{ marginTop: 16, padding: 16, borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
            ⚠ {error}
          </div>
        )}
      </form>

      {/* BREADCRUMB */}
      <div style={{ marginTop: 24, padding: '12px 16px', borderRadius: 8, background: 'rgba(0,0,0,0.2)', fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ color: unit ? '#fff' : 'inherit' }}>{unit ? unit.name : '...'}</span>
        <span>›</span>
        <span style={{ color: type ? '#fff' : 'inherit' }}>
          {type ? (cascadeTree[treeKey!]?.[type]?.label || type) : '...'}
        </span>
        <span>›</span>
        <span style={{ color: group ? '#fff' : 'inherit' }}>{group || '...'}</span>
        <span>›</span>
        <span style={{ color: item ? 'var(--accent-color)' : 'inherit', fontWeight: item ? 700 : 400 }}>{item?.label || '...'}</span>
      </div>
    </div>
  );
}
