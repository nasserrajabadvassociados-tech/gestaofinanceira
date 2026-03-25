import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SaaS Financeiro | Advocacia",
  description: "Sistema de gestão financeira para escritório de advocacia",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} bg-[#0B0E14] text-white antialiased overflow-hidden`}>
        <div className="flex h-screen w-screen bg-[#0B0E14]">
          <Sidebar />
          <main className="flex-1 p-8 overflow-y-auto custom-scrollbar relative bg-[#0B0E14] text-white">
            {/* Background Glow (Adjusted for Dark Theme) */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/[0.02] blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
            <div className="relative z-10 h-full">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
