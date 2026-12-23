@echo off
setlocal
cd /d "%~dp0"
docker network inspect music_net >nul 2>&1 || docker network create music_net || exit /b 1
docker build -t music-cli-backend ./backend || exit /b 1
docker build -t music-cli-frontend ./frontend || exit /b 1
docker container inspect music-cli-redis >nul 2>&1
if errorlevel 1 (
  docker run -d --name music-cli-redis --network music_net redis:7-alpine redis-server --save "" --appendonly no --maxmemory 32mb --maxmemory-policy allkeys-lru || exit /b 1
) else (
  docker start music-cli-redis || exit /b 1
)
docker container inspect music-cli-backend >nul 2>&1
if errorlevel 1 (
  docker run -d --name music-cli-backend --network music_net -e REDIS_URL=redis://music-cli-redis:6379 -e CACHE_TTL_SECONDS=300 music-cli-backend || exit /b 1
) else (
  docker start music-cli-backend || exit /b 1
)
docker container inspect music-cli-frontend >nul 2>&1
if errorlevel 1 (
  docker run -d --name music-cli-frontend --network music_net -p 127.0.0.1:8081:80 music-cli-frontend || exit /b 1
) else (
  docker start music-cli-frontend || exit /b 1
)
echo http://localhost:8081/
