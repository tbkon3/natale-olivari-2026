@echo off
setlocal
title OLIVARI SHOW - Guida rapida - Lascia aperta questa finestra
cd /d "%~dp0" || exit /b 1
set "MUU_PORT=3000"
set "MUU_DATA="
echo   OLIVARI SHOW!    Tieni acceso il PC e lascia aperta questa finestra.
echo   Collega PC, TV e telefoni alla stessa rete. Nei link includi :%MUU_PORT%
if not exist "server.js" (
  echo(
  echo   Estrai tutto lo ZIP e avvia AVVIA.bat dalla cartella estratta.
  pause
  exit /b 1
)
node --no-warnings -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo(
  echo   Su questo PC installa Node.js 22.20 o piu recente con SQLite.
  echo   Poi riapri AVVIA.bat. Sulla TV e sui telefoni basta il browser.
  pause
  exit /b 1
)
echo   La regia si apre sul PC. Usa il PIN indicato sotto e premi "Entra".
rem Il gioco mostra i link della rete attuale e apre solo la regia sul PC.
node --no-warnings server.js --open
if errorlevel 1 (
  pause
  exit /b 1
)
