@echo off
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8080 :5173" ^| findstr LISTENING') do taskkill /f /pid %%p >nul 2>&1
echo Da dung backend va frontend
