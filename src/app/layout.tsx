import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "SaaS Financeiro | Advocacia",
  description: "Sistema de gestão financeira para escritório de advocacia",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="app-layout">
          <aside className="sidebar" style={{ borderRight: '1px solid var(--card-border)', background: 'rgba(15,17,21,0.9)', backdropFilter: 'blur(16px)', display:'flex', flexDirection:'column', padding:'28px 20px' }}>
            <h1 style={{ fontSize:'18px', fontWeight:700, background:'-webkit-linear-gradient(45deg,#fff,#3b82f6)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', marginBottom:'36px', letterSpacing:'-0.5px' }}>
              ⚖ Gestor Financeiro
            </h1>

            <nav style={{ display:'flex', flexDirection:'column', gap:'4px' }}>
              <p style={{ fontSize:'10px', letterSpacing:2, color:'var(--text-secondary)', fontWeight:600, padding:'8px 12px 4px', marginTop:4 }}>DASHBOARD</p>
              <Link href="/" className="nav-link">📊 Dashboard de Crise</Link>

              <p style={{ fontSize:'10px', letterSpacing:2, color:'var(--text-secondary)', fontWeight:600, padding:'12px 12px 4px' }}>CENTRAIS ESPECIALIZADAS</p>
              <Link href="/contas-fixas" className="nav-link" style={{ color: '#10b981' }}>🟢 Contas Fixas (Operacional)</Link>
              <Link href="/protestos" className="nav-link" style={{ color: '#ef4444' }}>🔴 Protestos (Crise Jurídica)</Link>
              <Link href="/veiculos" className="nav-link" style={{ color: '#3b82f6' }}>🔵 Veículos (Patrimônio)</Link>
              <Link href="/compras" className="nav-link" style={{ color: '#eab308' }}>🟡 Compras (Planejamento)</Link>

              <p style={{ fontSize:'10px', letterSpacing:2, color:'var(--text-secondary)', fontWeight:600, padding:'12px 12px 4px' }}>ADMINISTRAÇÃO</p>
              <Link href="/configuracoes" className="nav-link">⚙ Configurações / Cadastros</Link>
              <Link href="/relatorios" className="nav-link" style={{ opacity: 0.6 }}>📈 Relatórios & OCR</Link>
            </nav>

            <div style={{ marginTop:'auto', padding:'16px', borderRadius:'12px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)' }}>
              <p style={{ fontSize:'11px', color:'#ef4444', fontWeight:700, letterSpacing:1 }}>⚠ MONITORAMENTO ATIVO</p>
              <p style={{ fontSize:'10px', color:'var(--text-secondary)', marginTop:'4px' }}>Rastreando Protestos &amp; SISBAJUD</p>
            </div>
          </aside>

          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
