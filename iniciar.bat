@echo off
cd /d "%~dp0"
echo Instalando (so demora na primeira vez)...
call npm install
echo.
echo Iniciando o site em http://localhost:3000
start "" http://localhost:3000
call npm start
pause
