'use client';
import { useState, useEffect } from 'react';

export default function EntradaRapidaManager() {
  const [items, setItems] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]); // Para auxiliar na seleção de categorias existentes
  const [form, setForm] = useState({
    unitKey: 'Escritorio_A', typeKey: 'Fixo', groupLabel: '', 
    label: '', emoji: '', categoryName: '', categoryGroup: 'ESCRITORIO', 
    categoryType: 'Fixa', categorySubcategory: '', impactRisk: 3, 
    isRecurrency: false, riskType: ''
  });
  const [saving, setSaving] = useState(false);

  const loadItems = () => fetch('/api/cascade/items').then(r => r.json()).then(setItems);
  const loadCats = () => fetch('/api/categories').then(r => r.json()).then(setCats);

  useEffect(() => { loadItems(); loadCats(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/cascade/items', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (res.ok) {
      setForm({ ...form, label: '', emoji: '', riskType: '', impactRisk: 1 }); // Limpa básicos
      loadItems();
    }
    setSaving(false);
  };

  const del = async (id: string) => {
    if (!confirm('Excluir este botão?')) return;
    await fetch(`/api/cascade/items/${id}`, { method: 'DELETE' });
    loadItems();
  };

  return (
    <div className="fade-in">
      <form onSubmit={submit} className="glass-panel" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>+ Novo Botão de Entrada Rápida</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div>
            <label>1. Unidade (Destino)</label>
            <select className="input-base select-base" value={form.unitKey} onChange={e => setForm({ ...form, unitKey: e.target.value })}>
              <option value="Escritorio_A">Escritório A</option>
              <option value="Escritorio_B">Escritório B</option>
              <option value="Pessoal_Socio">Pessoal do Sócio</option>
            </select>
          </div>
          <div>
            <label>2. Tipo</label>
            <select className="input-base select-base" value={form.typeKey} onChange={e => setForm({ ...form, typeKey: e.target.value })}>
              <option value="Fixo">Custo Fixo</option>
              <option value="Variavel">Custo Variável</option>
              <option value="Risco_Critico">Risco Crítico🚨</option>
            </select>
          </div>
          <div>
            <label>3. Grupo *</label>
            <input required className="input-base" placeholder="Ex: Operacional, Sistemas" value={form.groupLabel} onChange={e => setForm({ ...form, groupLabel: e.target.value })} />
          </div>
          <div>
            <label>4. Nome do Botão *</label>
            <input required className="input-base" placeholder="Ex: Internet" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} />
          </div>
          <div style={{ maxWidth: 80 }}>
            <label>Emoji</label>
            <input className="input-base" placeholder="💡" value={form.emoji} onChange={e => setForm({ ...form, emoji: e.target.value })} style={{ textAlign: 'center' }} />
          </div>
        </div>

        <p style={{ fontSize: 11, color: 'var(--accent-color)', marginBottom: 8, fontWeight: 600 }}>🔗 VINCULAR COM QUAL CATEGORIA NO RELATÓRIO?</p>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
          <div>
            <label>Nome da Categoria *</label>
            <input required className="input-base" placeholder="Ex: Conta de Luz" value={form.categoryName} onChange={e => setForm({ ...form, categoryName: e.target.value })} />
          </div>
          <div>
            <label>Grupo Categoria</label>
            <select className="input-base select-base" value={form.categoryGroup} onChange={e => setForm({ ...form, categoryGroup: e.target.value })}>
              <option value="ESCRITORIO">ESCRITÓRIO</option>
              <option value="PESSOAL">PESSOAL</option>
              <option value="COMPARTILHADO">COMPARTILHADO</option>
            </select>
          </div>
          <div>
            <label>Tipo Categoria</label>
            <select className="input-base select-base" value={form.categoryType} onChange={e => setForm({ ...form, categoryType: e.target.value })}>
              <option value="Fixa">Fixa</option>
              <option value="Variavel_Fixa">Variável Fixa</option>
              <option value="Variavel_Risco">Variável Risco</option>
            </select>
          </div>
          <div>
            <label>Subcategoria</label>
            <input required className="input-base" placeholder="Ex: Consumo" value={form.categorySubcategory} onChange={e => setForm({ ...form, categorySubcategory: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <label>Escala de Risco (1 a 5)</label>
            <input type="number" min="1" max="5" className="input-base" style={{ width: 80 }} value={form.impactRisk} onChange={e => setForm({ ...form, impactRisk: Number(e.target.value) })} />
          </div>
          <div>
            <label>Tipo de Risco Especial</label>
            <select className="input-base select-base" value={form.riskType} onChange={e => setForm({ ...form, riskType: e.target.value })}>
              <option value="">Nenhum (Comum)</option>
              <option value="fine">Multa de Trânsito 🚗</option>
              <option value="protest">Protesto em Cartório ⚖</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 18 }}>
            <input type="checkbox" checked={form.isRecurrency} onChange={e => setForm({ ...form, isRecurrency: e.target.checked })} />
            <label style={{ margin: 0, fontSize: 13 }}>Aceita Recorrência?</label>
          </div>
          <button type="submit" disabled={saving} className="btn-primary" style={{ width: 'auto', padding: '12px 24px', marginLeft: 'auto', alignSelf: 'flex-end' }}>
            {saving ? '⏳ Salvando...' : '+ Criar Botão'}
          </button>
        </div>
      </form>

      {/* Lista de Itens */}
      <div className="glass-panel">
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'var(--accent-color)' }}>Botões Cadastrados</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--card-border)' }}>
              {['Emoji', 'Botão', 'Caminho (Unidade > Tipo > Grupo)', 'Vínculo Categoria', 'Ações'].map(h => (
                <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: 12, color: 'var(--text-secondary)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map(i => (
              <tr key={i.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <td style={{ padding: '12px', fontSize: 18 }}>{i.emoji || '📂'}</td>
                <td style={{ padding: '12px', fontSize: 13, fontWeight: 600 }}>{i.label}</td>
                <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span style={{ color: '#fff' }}>{i.unitKey.replace('Escritorio_A', 'Escritório A').replace('Escritorio_B', 'Escritório B').replace('Pessoal_Socio', 'Pessoal')}</span> › {i.typeKey} › {i.groupLabel}
                </td>
                <td style={{ padding: '12px', fontSize: 12, color: 'var(--accent-color)' }}>{i.categoryName} ({i.categorySubcategory})</td>
                <td style={{ padding: '12px' }}>
                  <button onClick={() => del(i.id)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: 11 }}>🗑</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
