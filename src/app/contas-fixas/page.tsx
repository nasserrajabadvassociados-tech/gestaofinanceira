'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { 
  Building2, 
  User as UserIcon, 
  Stethoscope, 
  Home, 
  Car, 
  Palmtree, 
  Utensils, 
  Settings, 
  Handshake, 
  Package, 
  Flag,
  CheckCircle2, 
  X,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Plus,
  Tag,
  Calendar,
  DollarSign,
  AlertCircle,
  Clock,
  RefreshCw
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, any> = {
  Saúde: Stethoscope, Condomínio: Building2, Moradia: Home, Automotivo: Car,
  Lazer: Palmtree, Alimentação: Utensils, Operacional: Settings, Convenção: Handshake,
  Pessoal: UserIcon, Outros: Package
};

export default function ContasFixasPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);

  // Wizard Steps
  const [step, setStep] = useState(1);

  // Form Data
  const [unidade, setUnidade] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [selectedSubCat, setSelectedSubCat] = useState<any>(null);
  const [supplierName, setSupplierName] = useState('');
  const [valor, setValor] = useState('');
  const [dataVenc, setDataVenc] = useState(new Date().toISOString().slice(0, 10));
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState('');

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories);
    fetch('/api/suppliers').then(r => r.json()).then(setSuppliers);
    fetch('/api/units').then(r => r.json()).then(setUnits);
  }, []);

  // Agrupar categorias únicas por Nome para o Passo 2, filtrando Multas e Protestos
  const uniqueCategoryNames = Array.from(new Set(categories.map((c: any) => c.name)))
    .filter(n => n !== 'Multas' && n !== 'Protestos');

  // Filtrar subcategorias (Tipos) baseado no Passo 2
  const filteredSubCats = categories.filter((c: any) => c.name === categoryName);

  // Filtrar fornecedores baseados na categoria de Passo 2
  const filteredSuppliers = suppliers.filter((s: any) => 
    !s.categoryId || filteredSubCats.some((c: any) => c.id === s.categoryId)
  );

  // Automatização Inteligente
  useEffect(() => {
    if (categoryName === 'Saúde') {
      const personalUnit = units.find((u: any) => u.type === 'PF');
      if (personalUnit) setUnidade(personalUnit.id);
    }
  }, [categoryName, units]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unidade || !selectedSubCat || !valor || !dataVenc) return;
    if (isRecurring && !recurrenceType) return;
    setLoading(true);

    const desc = supplierName 
      ? `${selectedSubCat.subcategory} - ${supplierName}` 
      : `${selectedSubCat.subcategory}`;

    const selectedUnitObj = units.find((u: any) => u.id === unidade);

    const payload = {
      description: desc,
      originalValue: Number(valor),
      updatedValue: Number(valor),
      dueDate: new Date(dataVenc),
      status: 'Aberto',
      payerUnit: selectedUnitObj?.name || 'Unidade',
      unitId: unidade,
      categoryId: selectedSubCat.id,
      impactRisk: 1,
      isRecurring,
      recurrenceType: isRecurring ? recurrenceType : null,
    };

    const res = await fetch('/api/liabilities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      setMsg('✅ Lançamento realizado com sucesso!');
      reset();
    } else {
      setMsg('❌ Erro no lançamento.');
    }
    setLoading(false);
  };

  const reset = () => {
    setStep(1);
    setUnidade('');
    setCategoryName('');
    setSelectedSubCat(null);
    setSupplierName('');
    setValor('');
    setIsRecurring(false);
    setRecurrenceType('');
  };

  return (
    <div className="fade-in max-w-[900px] mx-auto pb-12 text-white">
      {/* HEADER */}
      <div className="text-center mb-16">
        <h2 className="title-hc !text-4xl md:!text-5xl flex items-center justify-center gap-3 font-black tracking-tighter uppercase italic"><Flag className="text-emerald-500 fill-emerald-500/10" size={48} /> Lançamento Rápido</h2>
        <p className="data-hc mt-3 lowercase text-slate-500 font-medium tracking-widest">Gestão de Contas Recorrentes · Fluxo Simplificado de Lançamento</p>
      </div>

      {msg && (
        <div className={cn(
          "px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center mb-8 animate-in slide-in-from-top-2 border flex items-center justify-center gap-2",
          msg.includes('✅') ? 'bg-emerald-900/20 border-emerald-500/20 text-emerald-400' : 'bg-red-900/20 border-red-500/20 text-red-400'
        )}>
          {msg.includes('✅') ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {msg}
        </div>
      )}

      {/* PROGRESS BAR */}
      <div className="flex justify-between items-center mb-16 px-4 relative max-w-2xl mx-auto">
        <div className="absolute top-1/2 left-0 w-full h-1.5 bg-white/5 -translate-y-1/2 rounded-full"></div>
        <div 
          className="absolute top-1/2 left-0 h-1.5 bg-emerald-500 -translate-y-1/2 rounded-full transition-all duration-700 ease-out shadow-[0_0_20px_rgba(16,185,129,0.5)]" 
          style={{ width: `${(step - 1) * 33.3}%` }}
        ></div>
        {[1, 2, 3, 4].map(s => (
          <button 
            key={s} 
            className={cn(
               "relative z-10 w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-xs md:text-sm font-black transition-all duration-500",
               step >= s 
                ? 'bg-emerald-600 text-white shadow-2xl shadow-emerald-600/40 scale-110' 
                : 'bg-[#0F172A] text-slate-600 border border-white/10'
            )}
            onClick={() => step > s && setStep(s)}
            disabled={step < s}
          >
            {s}
          </button>
        ))}
      </div>

      {/* WIZARD CONTENT */}
      <div className="card-hc !p-12 border-white/5 min-h-[500px] flex flex-col items-center justify-center animate-in zoom-in-95 duration-300 relative overflow-hidden group glow-info">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110 opacity-30"></div>
        
        {/* PASSO 1: UNIDADE */}
        {step === 1 && (
          <div className="w-full animate-in fade-in slide-in-from-bottom-4 relative z-10">
            <h3 className="subtitle-hc mb-8 text-center uppercase tracking-tight italic text-emerald-400">Definir Unidade de Gasto</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {units.map((u: any) => (
                <button 
                  key={u.id} 
                  onClick={() => { setUnidade(u.id); setStep(2); }} 
                  className={cn(
                    "group p-8 rounded-xl border-2 transition-all flex flex-col items-center gap-6",
                    unidade === u.id 
                      ? 'border-emerald-500 bg-emerald-500/10 shadow-2xl shadow-emerald-500/20 scale-[1.02]' 
                      : 'border-white/5 bg-white/5 hover:border-white/20 hover:bg-white/[0.08] hover:shadow-xl'
                  )}
                >
                  <span className={cn("inline-flex items-center justify-center w-20 h-20 rounded-xl bg-white/5 transition-all duration-300 group-hover:scale-110", unidade === u.id ? 'opacity-100 text-emerald-400 bg-emerald-400/10' : 'opacity-40 text-emerald-500')}>
                    {u.type === 'PJ' ? <Building2 size={48} /> : <UserIcon size={48} />}
                  </span>
                  <span className={cn("font-black text-xs uppercase tracking-[0.2em] transition-colors", unidade === u.id ? 'text-white' : 'text-slate-500')}>{u.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PASSO 2: CATEGORIA */}
        {step === 2 && (
          <div className="w-full animate-in fade-in slide-in-from-bottom-4 relative z-10">
            <h3 className="subtitle-hc mb-8 text-center uppercase tracking-tight italic text-emerald-400">Selecionar Categoria</h3>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {uniqueCategoryNames.map((cat: any) => (
                <button 
                  key={cat} 
                  onClick={() => { setCategoryName(cat); setStep(3); }} 
                  className={cn(
                    "group p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-4",
                    categoryName === cat 
                      ? 'border-emerald-500 bg-emerald-500/10 shadow-2xl shadow-emerald-500/20 scale-[1.02]' 
                      : 'border-white/5 bg-white/5 hover:border-white/20 hover:bg-white/[0.08] hover:shadow-xl'
                  )}
                >
                  <span className={cn("inline-flex items-center justify-center w-16 h-16 rounded-xl bg-white/5 transition-all duration-300 group-hover:scale-110", categoryName === cat ? 'opacity-100 text-emerald-400 bg-emerald-400/10' : 'opacity-40 text-emerald-500')}>
                    {(() => { const Icon = CATEGORY_ICONS[cat as string] || Package; return <Icon size={32} />; })()}
                  </span>
                  <span className={cn("font-black text-[10px] uppercase tracking-widest text-center transition-colors", categoryName === cat ? 'text-white' : 'text-slate-500')}>{cat}</span>
                </button>
              ))}
            </div>
            <div className="mt-10 flex justify-center">
              <button onClick={() => setStep(1)} className="px-6 py-2.5 rounded-xl bg-white/5 text-slate-500 hover:bg-white/10 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2"><ChevronLeft size={14} /> Voltar p/ Unidades</button>
            </div>
          </div>
        )}

        {/* PASSO 3: TIPO E FORNECEDOR */}
        {step === 3 && (
          <div className="w-full animate-in fade-in slide-in-from-bottom-4 relative z-10">
            <h3 className="subtitle-hc mb-8 text-center uppercase tracking-tight italic text-emerald-400">Detalhamento do Gasto</h3>
            
            <div className="mb-8">
              <label className="data-hc ml-1 mb-3 block">Subcategoria / Serviço</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSubCats.map((sub: any) => (
                  <button 
                    key={sub.id} 
                    onClick={() => setSelectedSubCat(sub)} 
                    className={cn(
                      "p-4 rounded-xl border-2 text-left transition-all",
                      selectedSubCat?.id === sub.id 
                        ? 'border-emerald-500 bg-emerald-500/10 text-white shadow-xl glow-success' 
                        : 'border-white/5 bg-white/5 hover:bg-white/[0.08]'
                    )}
                  >
                    <span className={cn("font-bold text-[11px] uppercase tracking-tight flex items-center gap-3", selectedSubCat?.id === sub.id ? 'text-white' : 'text-slate-500')}>
                      <ChevronRight size={16} className={cn(selectedSubCat?.id === sub.id ? 'text-emerald-400' : 'text-slate-700')} /> {sub.subcategory}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="data-hc ml-1 mb-3 block">Fornecedor Principal (Opcional)</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                {filteredSuppliers.map((s: any) => (
                  <button 
                    key={s.id} 
                    onClick={() => setSupplierName(s.name === supplierName ? '' : s.name)} 
                    className={cn(
                      "p-4 rounded-xl border-2 transition-all",
                      supplierName === s.name 
                        ? 'border-emerald-500 bg-emerald-500/10 text-white shadow-lg' 
                        : 'border-white/5 bg-white/5 hover:bg-white/[0.08]'
                    )}
                  >
                    <span className={cn("font-black text-[10px] uppercase truncate flex items-center gap-3 tracking-widest", supplierName === s.name ? 'text-white' : 'text-slate-500')}>
                      <Building2 size={14} /> {s.name}
                    </span>
                  </button>
                ))}
              </div>
              <input 
                className="input-hc h-11 text-xs" 
                placeholder="Ou digite o nome do fornecedor aqui..." 
                value={supplierName} 
                onChange={e => setSupplierName(e.target.value)} 
              />
            </div>

            <div className="flex justify-between items-center pt-8 border-t border-white/5 mt-8">
              <button onClick={() => setStep(2)} className="px-6 py-2.5 rounded-xl bg-white/5 text-slate-500 hover:bg-white/10 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2"><ChevronLeft size={14} /> Voltar</button>
              {selectedSubCat && (
                <button onClick={() => setStep(4)} className="btn-hc-md px-8 gap-2">Próximo <ChevronRight size={16} /></button>
              )}
            </div>
          </div>
        )}

        {/* PASSO 4: VALOR E DATA */}
        {step === 4 && (
          <form onSubmit={handleSubmit} className="w-full animate-in fade-in slide-in-from-bottom-4 relative z-10">
            <h3 className="subtitle-hc mb-8 text-center uppercase tracking-tight italic text-emerald-400">Finalizar Lançamento</h3>
            
            {/* Resumo */}
            <div className="bg-white/5 rounded-xl p-10 border border-white/5 mb-12 relative overflow-hidden group shadow-inner">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110 opacity-30"></div>
              <p className="data-hc mb-6 uppercase tracking-[0.2em] text-emerald-500/60 font-black text-[9px]">Confirmação de Dados</p>
              <div className="space-y-5">
                 <div className="flex items-center gap-4">
                   <div className="w-10 h-10 bg-white/5 rounded-lg border border-white/5 flex items-center justify-center shadow-sm text-blue-400">
                     {units.find((u: any) => u.id === unidade)?.type === 'PJ' ? <Building2 size={20} /> : <UserIcon size={20} />}
                   </div>
                   <p className="text-base font-black text-white uppercase italic tracking-tight">{units.find((u: any) => u.id === unidade)?.name || 'Unidade'}</p>
                 </div>
                 <div className="flex items-center gap-4">
                   <div className="w-10 h-10 bg-white/5 rounded-lg border border-white/5 flex items-center justify-center shadow-sm text-slate-500">
                     <Tag size={20} />
                   </div>
                   <div className="flex flex-col">
                      <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest leading-none mb-1">Categoria / Serviço</p>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">{categoryName} <span className="mx-1 text-slate-700">›</span> <span className="text-white font-black">{selectedSubCat?.subcategory}</span></p>
                   </div>
                 </div>
                 <div className="flex items-center gap-4 text-emerald-500">
                   <div className="w-10 h-10 bg-emerald-500/10 rounded-lg border border-emerald-500/20 flex items-center justify-center shadow-sm">
                     <Handshake size={20} />
                   </div>
                   <div className="flex flex-col">
                      <p className="text-[10px] font-black text-emerald-900/40 uppercase tracking-widest leading-none mb-1">Fornecedor</p>
                      <p className="text-sm font-black uppercase tracking-[0.1em]">{supplierName || 'PAGAMENTO DIRETO'}</p>
                   </div>
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12">
              <div className="space-y-4">
                <label className="data-hc ml-1 font-black text-[10px] tracking-widest text-slate-500 uppercase">Valor do Gasto (R$)</label>
                <div className="relative">
                  <input required type="number" step="0.01" className="w-full h-20 px-10 bg-white/5 border-2 border-emerald-500/20 rounded-xl focus:ring-8 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all text-4xl font-black text-emerald-500 shadow-2xl shadow-emerald-500/10 placeholder:text-emerald-950/20" placeholder="0,00" value={valor} onChange={e => setValor(e.target.value)} />
                  <div className="absolute right-10 top-1/2 -translate-y-1/2 text-emerald-950 font-black text-[11px] uppercase tracking-[0.2em]">BRL</div>
                </div>
              </div>
              <div className="space-y-4">
                <label className="data-hc ml-1 font-black text-[10px] tracking-widest text-slate-500 uppercase">Data de Vencimento</label>
                <input required type="date" className="w-full h-20 px-10 bg-white/5 border border-white/10 rounded-xl focus:ring-8 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all text-base font-black uppercase tracking-widest text-white cursor-pointer" value={dataVenc} onChange={e => setDataVenc(e.target.value)} />
              </div>
            </div>

            <div className="mb-12 p-6 bg-white/5 rounded-xl border border-white/10">
              <div className="flex items-center gap-3 mb-6">
                <RefreshCw size={18} className="text-purple-400" />
                <label className="data-hc font-black text-[10px] tracking-widest text-slate-500 uppercase">Conta Recorrente?</label>
              </div>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => { setIsRecurring(false); setRecurrenceType(''); }}
                  className={cn(
                    "flex-1 py-4 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all",
                    !isRecurring 
                      ? 'border-purple-500 bg-purple-500/10 text-white' 
                      : 'border-white/10 bg-white/5 text-slate-500 hover:border-white/20'
                  )}
                >
                  Não Recorrente
                </button>
                <button
                  type="button"
                  onClick={() => setIsRecurring(true)}
                  className={cn(
                    "flex-1 py-4 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all",
                    isRecurring 
                      ? 'border-purple-500 bg-purple-500/10 text-white' 
                      : 'border-white/10 bg-white/5 text-slate-500 hover:border-white/20'
                  )}
                >
                  Recorrente
                </button>
              </div>
              
              {isRecurring && (
                <div className="mt-6 flex gap-4 animate-in fade-in slide-in-from-top-2">
                  <button
                    type="button"
                    onClick={() => setRecurrenceType('Mensal')}
                    className={cn(
                      "flex-1 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all",
                      recurrenceType === 'Mensal' 
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' 
                        : 'border-white/10 bg-white/5 text-slate-500 hover:border-white/20'
                    )}
                  >
                    Mensal
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecurrenceType('Anual')}
                    className={cn(
                      "flex-1 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all",
                      recurrenceType === 'Anual' 
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400' 
                        : 'border-white/10 bg-white/5 text-slate-500 hover:border-white/20'
                    )}
                  >
                    Anual
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-8 border-t border-white/5 mt-10">
              <button type="button" onClick={() => setStep(3)} className="px-6 py-2.5 rounded-xl bg-white/5 text-slate-500 hover:bg-white/10 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2"><ChevronLeft size={14} /> Corrigir</button>
              <button type="submit" disabled={loading} className="btn-hc-md bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xl shadow-emerald-600/30 px-10 gap-2">
                {loading ? <Clock size={18} className="animate-spin" /> : <Plus size={18} />} 
                {loading ? 'Sincronizando...' : 'Finalizar Lançamento'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
