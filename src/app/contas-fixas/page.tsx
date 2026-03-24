'use client';
import { useEffect, useState } from 'react';


const CATEGORY_ICONS: Record<string, string> = {
  Saúde: '🏥', Condomínio: '🏢', Moradia: '🏠', Automotivo: '🚗',
  Lazer: '🏖', Alimentação: '🍕', Operacional: '⚙', Convenção: '🤝',
  Pessoal: '👤', Outros: '📦'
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
  }, [categoryName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unidade || !selectedSubCat || !valor || !dataVenc) return;
    setLoading(true);

    const desc = supplierName 
      ? `${selectedSubCat.subcategory} - ${supplierName}` 
      : `${selectedSubCat.subcategory}`;

    // Encontrar unitId correspondente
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
  };

  return (
    <div className="fade-in" style={{ maxWidth: 800, margin: '0 auto', paddingBottom: 60 }}>
      {/* HEADER */}
      <div style={{ marginBottom: 32, textAlign: 'center' }}>
        <h2 style={{ fontSize: 28, fontWeight: 700 }}>🖱 Central de Lançamento Rápido</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Contas fixas e recorrentes em 4 passos</p>
      </div>

      {msg && (
        <div style={{ padding: '12px 16px', borderRadius: 8, background: 'rgba(16,185,129,0.15)', color: '#10b981', marginBottom: 20, textAlign: 'center', fontWeight: 600 }}>
          {msg}
        </div>
      )}

      {/* PROGRESS BAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 32, position: 'relative' }}>
        <div style={{ position: 'absolute', top: 12, left: 0, right: 0, height: 2, background: 'var(--card-border)', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: 12, left: 0, width: `${(step - 1) * 33.3}%`, height: 2, background: 'var(--accent-color)', transition: 'all 0.3s', zIndex: 1 }} />
        {[1, 2, 3, 4].map(s => (
          <div key={s} style={{ zIndex: 2, width: 24, height: 24, borderRadius: '50%', background: step >= s ? 'var(--accent-color)' : 'var(--bg-panel)', border: `2px solid ${step >= s ? 'var(--accent-color)' : 'var(--card-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: step >= s ? '#fff' : 'var(--text-secondary)', cursor: step > s ? 'pointer' : 'default' }} onClick={() => step > s && setStep(s)}>
            {s}
          </div>
        ))}
      </div>

      {/* WIZARD CONTENT */}
      <div className="glass-panel" style={{ padding: 24, minHeight: 400 }}>
        
        {/* PASSO 1: UNIDADE */}
        {step === 1 && (
          <div className="fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20, textAlign: 'center' }}>Passo 1: Para quem é a conta?</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {units.map((u: any) => (
                <button key={u.id} onClick={() => { setUnidade(u.id); setStep(2); }} style={{ padding: '24px 16px', borderRadius: 12, border: `2px solid ${unidade === u.id ? 'var(--accent-color)' : 'var(--card-border)'}`, background: unidade === u.id ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, transition: 'all 0.15s' }}>
                  <span style={{ fontSize: 32 }}>{u.type === 'PJ' ? '🏢' : '🏠'}</span>
                  <span style={{ fontWeight: 700, fontSize: 13, color: '#ffffff' }}>{u.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PASSO 2: CATEGORIA */}
        {step === 2 && (
          <div className="fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20, textAlign: 'center' }}>Passo 2: Escolha a Categoria</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {uniqueCategoryNames.map((cat: any) => (
                <button key={cat} onClick={() => { setCategoryName(cat); setStep(3); }} style={{ padding: '16px', borderRadius: 12, border: `2px solid ${categoryName === cat ? 'var(--accent-color)' : 'var(--card-border)'}`, background: categoryName === cat ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 24 }}>{CATEGORY_ICONS[cat as string] || '📦'}</span>
                  <span style={{ fontWeight: 600, fontSize: 14, color: '#ffffff' }}>{cat}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setStep(1)} style={{ marginTop: 24, padding: '10px 16px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>⬅ Voltar</button>
          </div>
        )}

        {/* PASSO 3: TIPO E FORNECEDOR */}
        {step === 3 && (
          <div className="fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20, textAlign: 'center' }}>Passo 3: Tipo e Fornecedor</h3>
            
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Tipo de Despesa</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 8 }}>
                {filteredSubCats.map((sub: any) => (
                  <button key={sub.id} onClick={() => setSelectedSubCat(sub)} style={{ padding: '12px', borderRadius: 8, border: `2px solid ${selectedSubCat?.id === sub.id ? 'var(--accent-color)' : 'var(--card-border)'}`, background: selectedSubCat?.id === sub.id ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    🔹 {sub.subcategory}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Fornecedor (Opcional)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 8 }}>
                {filteredSuppliers.map((s: any) => (
                  <button key={s.id} onClick={() => setSupplierName(s.name === supplierName ? '' : s.name)} style={{ padding: '12px', borderRadius: 8, border: `2px solid ${supplierName === s.name ? 'var(--accent-color)' : 'var(--card-border)'}`, background: supplierName === s.name ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', fontSize: 13 }}>
                    🏢 {s.name}
                  </button>
                ))}
              </div>
              <input className="input-base" style={{ marginTop: 10 }} placeholder="Ou digite Outro Fornecedor..." value={supplierName} onChange={e => setSupplierName(e.target.value)} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
              <button onClick={() => setStep(2)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>⬅ Voltar</button>
              {selectedSubCat && (
                <button onClick={() => setStep(4)} className="btn-primary" style={{ padding: '10px 24px' }}>Avançar ➡</button>
              )}
            </div>
          </div>
        )}

        {/* PASSO 4: VALOR E DATA */}
        {step === 4 && (
          <form onSubmit={handleSubmit} className="fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20, textAlign: 'center' }}>Passo 4: Confirmar Lançamento</h3>
            
            {/* Resumo */}
            <div style={{ padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid var(--card-border)', marginBottom: 20 }}>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Resumo do Lançamento</p>
              <p style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>
                📍 {units.find((u: any) => u.id === unidade)?.name || 'Unidade'} <br />
                🎯 {categoryName} › {selectedSubCat?.subcategory} <br />
                🏢 {supplierName || 'Nenhum fornecedor especificado'}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>💸 Valor (R$)</label>
                <input required type="number" step="0.01" className="input-base" placeholder="0,00" value={valor} onChange={e => setValor(e.target.value)} style={{ fontSize: 20, fontWeight: 800 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>📅 Vencimento</label>
                <input required type="date" className="input-base" value={dataVenc} onChange={e => setDataVenc(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
              <button type="button" onClick={() => setStep(3)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>⬅ Voltar</button>
              <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '12px 32px', background: 'linear-gradient(135deg,#10b981,#059669)', fontSize: 15 }}>
                {loading ? 'Lançando...' : '✓ Confirmar e Salvar'}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
