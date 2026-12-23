@echo off
start "Evolution" /d C:\girofy\evolution-api cmd /k node dist\main
timeout /t 30 >nul
start "Painel Girofy" /d C:\girofy\Prospect cmd /k node --env-file=.env server.js
timeout /t 8 >nul
start http://localhost:3000
