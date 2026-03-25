import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg-color)",
        foreground: "var(--text-primary)",
        sidebar: {
          DEFAULT: "var(--bg-color-glass)",
          border: "var(--card-border)",
        },
        central: {
          contas: "#10b981",
          protestos: "#ef4444",
          veiculos: "#3b82f6",
          compras: "#eab308",
        },
      },
      borderRadius: {
        'pill': '100px',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
};
export default config;
