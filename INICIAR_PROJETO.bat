@echo off
title Saas Financeiro - Dev Server
cd %~dp0
echo ==========================================
echo   REINICIANDO SERVIDOR LOCAL
echo ==========================================

echo [1/2] Limpando porta 3000...
node scripts/kill-port.mjs

echo [2/2] Iniciando Next.js...
echo Pressione Ctrl+C para parar o servidor.
echo.
npm run dev

pause
