'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';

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
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all cursor-pointer min-w-[100px]",
        selected
          ? (danger ? "border-red-500 bg-red-50 text-red-600 scale-105 shadow-lg shadow-red-500/10" : "border-blue-500 bg-blue-50 text-blue-600 scale-105 shadow-lg shadow-blue-500/10")
          : "border-slate-100 bg-slate-50/50 text-slate-500 hover:bg-slate-50 hover:border-slate-200"
      )}
    >
      {emoji && <span className="text-xl">{emoji}</span>}
      <span className="text-xs font-bold uppercase tracking-wider text-center leading-tight">{label}</span>
    </button>
  );
}

function StepLabel({ step, label }: { step: number; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black flex-shrink-0">
        {step}
      </span>
      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
        {label}
      </span>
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
    <div className="fade-in max-w-[900px] mx-auto pb-12">
      {/* Header */}
      <div className="flex justify-between items-start mb-10">
        <div>
          <h2 className="title-hc">⚡ Entrada Rápida</h2>
          <p className="data-hc mt-1 lowercase">Selecione com cliques · Campos inteligentes por contexto</p>
        </div>
        <button
          type="button"
          onClick={() => setShowOcr(!showOcr)}
          className="btn-hc-md border-2 border-red-100 bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-2 shadow-sm"
        >
          📄 {showOcr ? 'Fechar Importação' : 'Carregar PDF de Protesto'}
        </button>
      </div>

      {showOcr && (
        <div className="card-hc mb-8 fade-in">
          <OcrUpload onResult={handleOcr} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* STEP 1 */}
        <div className="card-hc">
          <StepLabel step={1} label="QUEM VAI PAGAR?" />
          <div className="flex gap-3 flex-wrap">
            {units.map((u: any) => (
              <Chip key={u.id} label={u.name} emoji={u.type === 'PJ' ? '🏛' : '👤'} selected={unit?.id === u.id} onClick={() => selectUnit(u)} />
            ))}
          </div>
        </div>

        {/* STEP 2 */}
        {unit && (
          <div className="card-hc fade-in">
            <StepLabel step={2} label="QUAL O TIPO?" />
            <div className="flex gap-3 flex-wrap">
              {types.map(t => {
                const info = cascadeTree[treeKey!][t];
                return <Chip key={t} label={info.label} emoji={info.emoji} selected={type === t} danger={t === 'Risco_Critico'} onClick={() => selectType(t)} />;
              })}
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {unit && type && (
          <div className="card-hc fade-in">
            <StepLabel step={3} label="QUAL O GRUPO?" />
            <div className="flex gap-3 flex-wrap">
              {groups.map(g => {
                const info = cascadeTree[treeKey!][type].groups[g];
                return <Chip key={g} label={info.label} emoji={info.emoji} selected={group === g} danger={type === 'Risco_Critico'} onClick={() => selectGroup(g)} />;
              })}
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {unit && type && group && (
          <div className="card-hc fade-in">
            <StepLabel step={4} label="QUAL O ITEM?" />
            <div className="flex gap-3 flex-wrap">
              {items.map((i: any) => (
                <Chip key={i.id} label={i.label} emoji={i.emoji} selected={item?.id === i.id} danger={i.impactRisk >= 4} onClick={() => selectItem(i)} />
              ))}
            </div>
            {item && (
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs">📁</span>
                  <strong className="text-xs font-black text-slate-700 uppercase">{item.categoryName}</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs">🔖</span>
                  <span className="text-xs font-bold text-slate-500">{item.categoryType}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs">⚡</span>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">Risco: </span>
                  <strong className={cn("text-xs font-black", item.impactRisk >= 4 ? "text-red-600" : item.impactRisk === 3 ? "text-orange-500" : "text-emerald-500")}>
                    {item.impactRisk}/5
                  </strong>
                </div>
                {item.legalType && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs">⚖</span>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{item.legalType.replaceAll('_', ' ')}</span>
                  </div>
                )}
                {item.isRecurrency && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-blue-500">🔄</span>
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Aceita recorrência</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 5 — VALORES */}
        {item && (
          <div className="card-hc fade-in">
            <StepLabel step={5} label="VALOR & DATA" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="data-hc ml-1">Valor {isProtest ? 'Protestado (Original)' : '(R$)'} *</label>
                <input
                  required
                  autoFocus
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input-hc !py-4 text-lg font-bold"
                  placeholder="0,00"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="data-hc ml-1">Data de Vencimento *</label>
                <input
                  required
                  type="date"
                  className="input-hc !py-4 text-base font-semibold"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {/* ===== CAMPOS CONDICIONAIS: PROTESTO ===== */}
            {isProtest && (
              <div className="mt-8 p-6 rounded-3xl bg-red-50/30 border border-red-100 fade-in">
                <div className="flex justify-between items-center mb-6">
                  <p className="text-[10px] font-black text-red-600 uppercase tracking-[0.2em]">⚖ Dados do Protesto em Cartório</p>
                  <a
                    href="https://www.protestosp.com.br/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-hc-sm bg-white border border-red-100 text-red-600 hover:bg-red-50 flex items-center gap-1.5 shadow-sm"
                  >
                    <span>🔍</span> Abrir CENPROT-SP
                  </a>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Cartório / Ofício *</label>
                    <input required={isProtest} className="input-hc !py-2.5 text-sm" placeholder="Ex: 1º Tabelião de Protestos de SP" value={protestFields.registry} onChange={e => setProtestFields(f => ({ ...f, registry: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Protocolo / Título</label>
                    <input className="input-hc !py-2.5 text-sm" placeholder="Ex: 00123456" value={protestFields.titleNumber} onChange={e => setProtestFields(f => ({ ...f, titleNumber: e.target.value }))} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Emissão do Título</label>
                    <input type="date" className="input-hc !py-2.5 text-sm" value={protestFields.dataEmissao} onChange={e => setProtestFields(f => ({ ...f, dataEmissao: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Lavratura do Protesto</label>
                    <input type="date" className="input-hc !py-2.5 text-sm" value={protestFields.dataLavratura} onChange={e => setProtestFields(f => ({ ...f, dataLavratura: e.target.value }))} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Nome do Credor</label>
                    <input className="input-hc !py-2.5 text-sm" placeholder="Ex: Banco Bradesco S/A" value={protestFields.nomeCredor} onChange={e => setProtestFields(f => ({ ...f, nomeCredor: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">CNPJ/CPF</label>
                    <div className="flex gap-2">
                      <input className="input-hc !py-2.5 text-sm" placeholder="00.000..." value={protestFields.cnpjCredor} onChange={e => setProtestFields(f => ({ ...f, cnpjCredor: e.target.value }))} />
                      <button type="button" onClick={() => { if (protestFields.cnpjCredor) navigator.clipboard.writeText(protestFields.cnpjCredor); }} className="p-2 transition-colors text-slate-400 hover:text-slate-600">📋</button>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-red-100">
                  <p className="text-[10px] font-black text-orange-600 uppercase tracking-[0.2em] mb-4">💰 Negociação (Opcional)</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Pago ao Credor</label>
                      <input type="number" step="0.01" className="input-hc !py-2.5 text-sm font-bold" placeholder="0,00" value={protestFields.valorPagoCredor} onChange={e => setProtestFields(f => ({ ...f, valorPagoCredor: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Custas de Cartório</label>
                      <input type="number" step="0.01" className="input-hc !py-2.5 text-sm font-bold" placeholder="0,00" value={protestFields.valorCustas} onChange={e => setProtestFields(f => ({ ...f, valorCustas: e.target.value }))} />
                    </div>
                  </div>

                  {totalBaixa > 0 && (
                    <div className={cn(
                      "flex justify-between items-center p-4 rounded-2xl border fade-in",
                      haircut !== null && haircut > 0 ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-red-50 border-red-100 text-red-700"
                    )}>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Economia Estimada (Haircut)</p>
                        <p className="text-[10px] font-bold mt-1 opacity-60 uppercase tracking-wide">
                          {fmt(totalBaixa)} total · Base: {fmt(valorOriginal)}
                        </p>
                      </div>
                      <p className="text-xl font-black tracking-tight leading-none">
                        {haircut !== null ? (haircut > 0 ? `-${fmt(haircut)}` : `+${fmt(Math.abs(haircut))}`) : '—'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-red-100">
                  {[
                    { label: '💸 Comprovante Pagto', file: filePagamento, setFile: setFilePagamento, ref: fileRefPag },
                    { label: '📄 Carta de Anuência', file: fileAnuencia, setFile: setFileAnuencia, ref: fileRefAnu },
                  ].map(({ label, file, setFile, ref }) => (
                    <div key={label} className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">{label}</label>
                      <button
                        type="button"
                        onClick={() => ref.current?.click()}
                        className={cn(
                          "w-full p-4 rounded-2xl border-2 border-dashed transition-all text-xs font-bold",
                          file ? "border-emerald-200 bg-emerald-50 text-emerald-600" : "border-slate-100 b-slate-50 text-slate-400 hover:border-slate-200"
                        )}
                      >
                        {file ? `✅ ${file.name}` : '📤 Clique para anexar'}
                        <input ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isFine && (
              <div className="mt-8 p-6 rounded-3xl bg-blue-50/30 border border-blue-100 fade-in">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-6">🚗 Dados da Multa de Trânsito</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Veículo *</label>
                    <select required={isFine} className="input-hc !py-2.5 text-sm font-semibold select-base" value={selectedVehicleId} onChange={e => setSelectedVehicleId(e.target.value)}>
                      <option value="">Selecione um veículo</option>
                      {vehicles.map((v: any) => (
                        <option key={v.id} value={v.id}>{v.plate} - {v.brandModel}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Auto de Infração</label>
                    <input className="input-hc !py-2.5 text-sm" placeholder="Nº do AIT" value={infraction} onChange={e => setInfraction(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {item?.id === 'multa_ab' && (
              <div className="mt-8 p-6 rounded-3xl bg-orange-50/30 border border-orange-100 fade-in">
                <p className="text-[10px] font-black text-orange-600 uppercase tracking-[0.2em] mb-2">🚗 Multa Compartilhada (Simplificada)</p>
                <p className="text-[11px] font-medium text-slate-500 leading-relaxed uppercase tracking-wide">
                  Rateio 50/50 aplicado automaticamente entre Escritório A e B. <br/>
                  Para detalhes como placa, use a <strong>Central de Veículos</strong>.
                </p>
              </div>
            )}

            {/* RECORRÊNCIA */}
            {item?.isRecurrency && (
              <div className="mt-8 pt-8 border-t border-slate-100 fade-in">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">🔄 Repetir este lançamento?</p>
                <div className="flex gap-2 flex-wrap">
                  {RECURRENCE_OPTS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRecurrence(opt.value)}
                      className={cn(
                        "btn-hc-sm border-2",
                        recurrence === opt.value
                          ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20"
                          : "bg-white border-slate-100 text-slate-500 hover:border-slate-200"
                      )}
                    >
                      {opt.emoji} {opt.label}
                    </button>
                  ))}
                </div>
                {recurrence !== 'none' && (
                  <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-4 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                    Serão gerados lançamentos até Dezembro/{new Date().getFullYear()}.
                  </p>
                )}
              </div>
            )}

            {/* OBSERVAÇÕES */}
            <div className="mt-8 space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Observações / Número da NF (opcional)</label>
              <input className="input-hc !py-3 text-sm" placeholder="Ex: NF 4521, referente a reparo no ar condicionado..." value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
        )}

        {/* BOTÕES DE AÇÃO */}
        {item && (
          <div className="flex gap-4 pt-4 fade-in">
            <button
              type="submit"
              disabled={!canSubmit || saving}
              className={cn(
                "flex-2 py-5 rounded-[22px] text-white font-black text-xs uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95 disabled:opacity-50",
                item?.impactRisk >= 4 ? "bg-red-600 shadow-red-600/30 hover:bg-red-700" : "bg-blue-600 shadow-blue-600/30 hover:bg-blue-700"
              )}
            >
              {saving ? '⏳ SALVANDO...' : '⚡ Lançar Passivo'}
            </button>
            <button
              type="button"
              disabled={!canSubmit || saving}
              onClick={handleSaveAndNext}
              className="flex-1 py-5 rounded-[22px] border-2 border-slate-200 text-slate-600 font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50"
            >
              💾 Salvar e Próximo
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="px-8 py-5 rounded-[22px] border-2 border-transparent text-slate-400 font-black text-xs uppercase tracking-[0.2em] hover:text-slate-600 transition-all"
            >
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
