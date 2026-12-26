@echo off
start "Backend" cmd /k "cd /d %~dp0backend-node && npm install && npm run dev"
start "Frontend" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"
