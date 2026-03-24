'use client';
import { useEffect, useState } from 'react';

const GROUPS = ['PESSOAL', 'ESCRITORIO', 'COMPARTILHADO'];
const TYPES = ['Fixa', 'Variavel_Fixa', 'Variavel_Risco', 'Operacional'];

export default function ConfiguracoesPage() {
  const [activeTab, setActiveTab] = useState('categorias');

  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  
  // Form Categoria
  const [catName, setCatName] = useState('');
  const [catSub, setCatSub] = useState('');
  const [catGroup, setCatGroup] = useState(GROUPS[1]); // ESCRITORIO
  const [catType, setCatType] = useState(TYPES[0]); // Fixa
  
  // Form Fornecedor
  const [supName, setSupName] = useState('');
  const [supCatId, setSupCatId] = useState('');

  // Form Unidade
  const [unitName, setUnitName] = useState('');
  const [unitType, setUnitType] = useState('PJ'); // PJ | PF
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editUnitName, setEditUnitName] = useState('');

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    loadCategories();
    loadSuppliers();
    loadUnits();
  }, []);

  const loadCategories = () => fetch('/api/categories').then(r => r.json()).then(setCategories);
  const loadSuppliers = () => fetch('/api/suppliers').then(r => r.json()).then(setSuppliers);
  const loadUnits = () => fetch('/api/units').then(r => r.json()).then(setUnits);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName || !catSub) return;
    setLoading(true);
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: catName, subcategory: catSub, group: catGroup, type: catType }),
    });
    if (res.ok) { setMsg('✅ Categoria criada!'); setCatSub(''); loadCategories(); }
    else setMsg('❌ Erro ao criar categoria.');
    setLoading(false);
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Excluir esta categoria?')) return;
    const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
    if (res.ok) loadCategories();
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName) return;
    setLoading(true);
    const res = await fetch('/api/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: supName, categoryId: supCatId || null }),
    });
    if (res.ok) { setMsg('✅ Fornecedor cadastrado!'); setSupName(''); loadSuppliers(); }
    else setMsg('❌ Erro ao cadastrar fornecedor.');
    setLoading(false);
  };

  const handleDeleteSupplier = async (id: string) => {
    if (!confirm('Excluir este fornecedor?')) return;
    const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
    if (res.ok) loadSuppliers();
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName) return;
    setLoading(true);
    const res = await fetch('/api/units', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: unitName, type: unitType }),
    });
    if (res.ok) { setMsg('✅ Unidade criada!'); setUnitName(''); loadUnits(); }
    else setMsg('❌ Erro ao criar unidade.');
    setLoading(false);
  };

  const handleDeleteUnit = async (id: string) => {
    if (!confirm('Excluir esta unidade? Todos os passivos vinculados podem ser afetados!')) return;
    const res = await fetch(`/api/units/${id}`, { method: 'DELETE' });
    if (res.ok) loadUnits();
  };

  const handleUpdateUnit = async (id: string) => {
    if (!editUnitName.trim()) return;
    setLoading(true);
    const res = await fetch(`/api/units/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editUnitName }),
    });
    if (res.ok) { setMsg('✅ Unidade atualizada!'); setEditingUnitId(null); loadUnits(); }
    else setMsg('❌ Erro ao atualizar unidade.');
    setLoading(false);
  };

  const groupedCats = categories.reduce((acc: Record<string, any[]>, cat: any) => {
    if (!acc[cat.name]) acc[cat.name] = [];
    acc[cat.name].push(cat);
    return acc;
  }, {});

  return (
    <div className="fade-in" style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 28, fontWeight: 700 }}>⚙ Configurações e Cadastros</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Gerencie Categorias de Gasto, Fornecedores e Unidades</p>
      </div>

      {msg && (
        <div style={{ padding: '12px 16px', borderRadius: 8, background: 'rgba(59,130,246,0.1)', color: 'var(--accent-color)', marginBottom: 20, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, borderBottom: '1px solid var(--card-border)', paddingBottom: 12 }}>
        {[
          { id: 'categorias', label: '📁 Categorias', color: '#3b82f6' },
          { id: 'fornecedores', label: '🤝 Fornecedores', color: '#10b981' },
          { id: 'unidades', label: '🏢 Unidades', color: '#8b5cf6' }
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{ padding: '10px 18px', background: activeTab === t.id ? t.color : 'transparent', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: activeTab === t.id ? 700 : 500, fontSize: 13, transition: 'all 0.15s' }}>
            {t.label}
          </button>
        ))}
      </div>

      <div>
        {/* PANEL 1: CATEGORIAS */}
        {activeTab === 'categorias' && (
          <div className="glass-panel fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>📋 Categorias e Tipos de Despesa</h3>
            
            <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24, padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid var(--card-border)', maxWidth: 600 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>+ Novo Tipo de Despesa</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Categoria (Mestre)</label>
                  <input className="input-base" placeholder="Ex: Automotivo, Saúde" value={catName} onChange={e => setCatName(e.target.value)} required />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Tipo/Subcategoria</label>
                  <input className="input-base" placeholder="Ex: Manutenção, Lavagem" value={catSub} onChange={e => setCatSub(e.target.value)} required />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Grupo</label>
                  <select className="input-base select-base" value={catGroup} onChange={e => setCatGroup(e.target.value)}>
                    {GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Tipo</label>
                  <select className="input-base select-base" value={catType} onChange={e => setCatType(e.target.value)}>
                    {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '10px' }}>Adicionar</button>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
              {Object.entries(groupedCats).map(([catName, items]: any) => (
                <div key={catName} style={{ padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--card-border)' }}>
                  <p style={{ fontWeight: 800, fontSize: 14, color: 'var(--accent-color)', marginBottom: 8 }}>📁 {catName}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 12 }}>
                    {items.map((c: any) => (
                      <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'rgba(0,0,0,0.15)', borderRadius: 6 }}>
                        <span style={{ fontSize: 13, color: '#fff' }}>🔹 {c.subcategory} <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>({c.group})</span></span>
                        <button onClick={() => handleDeleteCategory(c.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 12 }}>🗑</button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PANEL 2: FORNECEDORES */}
        {activeTab === 'fornecedores' && (
          <div className="glass-panel fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>🤝 Fornecedores Recorrentes</h3>

            <form onSubmit={handleCreateSupplier} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24, padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid var(--card-border)', maxWidth: 500 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>+ Novo Fornecedor</p>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Nome do Fornecedor</label>
                <input className="input-base" placeholder="Ex: Clínica Santê, Posto Ipiranga" value={supName} onChange={e => setSupName(e.target.value)} required />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Vincular a uma Categoria (Opcional)</label>
                <select className="input-base select-base" value={supCatId} onChange={e => setSupCatId(e.target.value)}>
                  <option value="">Nenhuma</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name} - {c.subcategory}</option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '10px' }}>Cadastrar</button>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {suppliers.map((s: any) => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--card-border)' }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>🏢 {s.name}</p>
                    {s.category && (
                      <p style={{ fontSize: 11, color: 'var(--accent-color)', marginTop: 2 }}>🎯 {s.category.name} ({s.category.subcategory})</p>
                    )}
                  </div>
                  <button onClick={() => handleDeleteSupplier(s.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}>🗑</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PANEL 3: UNIDADES */}
        {activeTab === 'unidades' && (
          <div className="glass-panel fade-in">
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>🏢 Gerenciar Unidades / Escritórios</h3>

            <form onSubmit={handleCreateUnit} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24, padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid var(--card-border)', maxWidth: 500 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>+ Adicionar Unidade</p>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Nome da Unidade</label>
                <input className="input-base" placeholder="Ex: Escritório C, Unidade Rural" value={unitName} onChange={e => setUnitName(e.target.value)} required />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Tipo</label>
                <select className="input-base select-base" value={unitType} onChange={e => setUnitType(e.target.value)}>
                  <option value="PJ">🏛 Pessoa Jurídica (PJ)</option>
                  <option value="PF">👤 Pessoa Física (PF)</option>
                </select>
              </div>
              <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '10px' }}>Salvar Unidade</button>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {units.map((u: any) => (
                <div key={u.id} style={{ padding: '12px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    {editingUnitId === u.id ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input className="input-base" style={{ padding: '4px 8px', fontSize: 13 }} value={editUnitName} onChange={e => setEditUnitName(e.target.value)} />
                        <button onClick={() => handleUpdateUnit(u.id)} style={{ padding: '4px 8px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>Ok</button>
                        <button onClick={() => setEditingUnitId(null)} style={{ padding: '4px 8px', background: 'transparent', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 11 }}>X</button>
                      </div>
                    ) : (
                      <>
                        <p style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>{u.type === 'PJ' ? '🏛' : '👤'} {u.name}</p>
                        <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>ID: {u.id.slice(0, 8)}...</p>
                      </>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {!editingUnitId && (
                      <button onClick={() => { setEditingUnitId(u.id); setEditUnitName(u.name); }} style={{ background: 'transparent', border: 'none', color: 'var(--accent-color)', cursor: 'pointer', fontSize: 13 }}>✏️</button>
                    )}
                    <button onClick={() => handleDeleteUnit(u.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 13 }}>🗑</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
