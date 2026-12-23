@echo off
cd /d "%~dp0"
docker network inspect music_net >nul 2>&1 || docker network create music_net || exit /b 1
docker compose up -d --build || exit /b 1
echo http://localhost:8082/
