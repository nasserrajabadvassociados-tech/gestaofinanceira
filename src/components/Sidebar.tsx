"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  FileText, 
  AlertCircle, 
  Car, 
  ShoppingCart, 
  Settings, 
  BarChart3,
  ChevronLeft,
  ChevronRight,
  User,
  Building2
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
  {
    category: "DASHBOARD",
    items: [
      { name: "Dashboard de Crise", href: "/", icon: LayoutDashboard },
    ]
  },
  {
    category: "CENTRAIS ESPECIALIZADAS",
    items: [
      { name: "Contas Fixas", href: "/contas-fixas", icon: FileText },
      { name: "Protestos", href: "/protestos", icon: AlertCircle },
      { name: "Veículos", href: "/veiculos", icon: Car },
      { name: "Compras", href: "/compras", icon: ShoppingCart },
    ]
  },
  {
    category: "ADMINISTRAÇÃO",
    items: [
      { name: "Categorias", href: "/cadastros/categorias", icon: Settings },
      { name: "Unidades", href: "/cadastros/unidades", icon: Building2 },
      { name: "Folha", href: "/cadastros/folha", icon: User },
      { name: "Relatórios & OCR", href: "/relatorios", icon: BarChart3, disabled: true },
    ]
  }
];

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside 
      className={cn(
        "relative flex flex-col h-[calc(100vh-24px)] m-3 rounded-xl transition-all duration-300 ease-in-out z-50 overflow-hidden",
        "bg-[#0F172A] border border-white/5 shadow-2xl shadow-black/80",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Toggle Button */}
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className={cn(
          "absolute -right-4 top-12 bg-[#1e293b] hover:bg-blue-600 text-white border border-white/10 rounded-full w-8 h-8 flex items-center justify-center transition-all shadow-xl z-[100] group/toggle",
          isCollapsed ? "rotate-180" : ""
        )}
      >
        <ChevronLeft size={16} />
      </button>

      {/* Header / Logo */}
      <div className={cn("p-6 mb-4 flex items-center", isCollapsed ? "justify-center" : "gap-3")}>
        <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-blue-400 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20">
          <span className="text-xl">⚖</span>
        </div>
        {!isCollapsed && (
          <h1 className="font-bold text-xs text-white uppercase tracking-[0.2em] whitespace-nowrap overflow-hidden">
            Gestor Financeiro
          </h1>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-8 flex flex-col overflow-y-auto no-scrollbar">
        {menuItems.map((group, idx) => (
          <div key={idx} className="flex flex-col space-y-2">
            {!isCollapsed && (
              <p className="px-4 text-[9px] font-bold tracking-[0.25em] text-slate-500 uppercase">
                {group.category}
              </p>
            )}
            <div className="flex flex-col space-y-1">
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.disabled ? "#" : item.href}
                    className={cn(
                      "group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 relative",
                      isActive 
                        ? "bg-blue-500/10 text-white shadow-sm" 
                        : "text-slate-400 hover:text-white hover:bg-white/5",
                      isCollapsed && "justify-center",
                      item.disabled && "opacity-40 cursor-not-allowed"
                    )}
                  >
                    <item.icon 
                      size={18} 
                      className={cn(
                        "shrink-0 transition-colors",
                        isActive ? "text-blue-500" : "group-hover:text-blue-400"
                      )}
                    />
                    {!isCollapsed && (
                      <span className="text-[13px] font-medium tracking-wide">
                        {item.name}
                      </span>
                    )}
                    
                    {/* Active Indicator Dot */}
                    {isActive && !isCollapsed && (
                      <div className="absolute left-0 w-1 h-4 rounded-r-full bg-blue-500" />
                    )}

                    {/* Tooltip for Collapsed State */}
                    {isCollapsed && (
                      <div className="absolute left-full ml-4 px-2 py-1 bg-slate-900 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-[100] border border-white/10 shadow-xl">
                        {item.name}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Monitoring Alert */}
      {!isCollapsed && (
        <div className="mx-6 mb-6 p-4 rounded-2xl bg-red-500/5 border border-red-500/10">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1 h-1 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[9px] font-bold text-red-500 tracking-wider uppercase">Monitoramento Ativo</span>
          </div>
          <p className="text-[9px] text-slate-500">Rastreando Protestos & SISBAJUD</p>
        </div>
      )}

      {/* User Profile Footer */}
      <div className={cn(
        "p-4 border-t border-white/5 mt-auto bg-black/20",
        isCollapsed ? "flex justify-center" : "px-6"
      )}>
        <div className={cn(
          "flex items-center gap-3 p-2 rounded-2xl transition-colors cursor-pointer group",
          isCollapsed ? "justify-center w-12 h-12" : "w-full"
        )}>
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center overflow-hidden">
              <User size={14} className="text-slate-400 group-hover:text-white transition-colors" />
            </div>
            <div className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border-2 border-[#0F172A] rounded-full" />
          </div>
          {!isCollapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-[11px] font-bold text-white truncate">Nasser Saas</p>
              <p className="text-[9px] text-slate-500 truncate">Administrador</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
