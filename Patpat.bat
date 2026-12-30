@echo off
cd /d "D:\Projects\acer\Claude\patpat"
start "Patpat sunucu" /min "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -m http.server 8773 --bind 127.0.0.1
timeout /t 2 /nobreak >nul
start "" "http://localhost:8773/"
