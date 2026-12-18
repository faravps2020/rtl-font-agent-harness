@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
    echo Node.js 20 or later is required. Download it from https://nodejs.org
    pause
    exit /b 1
)
node.exe -e "process.exit(Number(process.versions.node.split('.')[0]) < 20 ? 1 : 0)"
if errorlevel 1 (
    echo Node.js 20 or later is required. Download it from https://nodejs.org
    pause
    exit /b 1
)
node "%~dp0app\server\server.mjs" %*
if errorlevel 1 pause
