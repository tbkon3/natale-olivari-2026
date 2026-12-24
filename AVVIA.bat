@echo off
setlocal
title OLIVARI SHOW - Lascia aperta la regia
cd /d "%~dp0"
set "MUU_PORT=3000"
set "MUU_DATA="
node --no-warnings -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo Serve Node.js 22.20 o piu recente con SQLite.
  echo Su questo PC Node.js era presente al momento del collaudo.
  pause
  exit /b 1
)
node --no-warnings server.js --open
if errorlevel 1 pause
