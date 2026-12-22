@echo off
cd /d "%~dp0"
node -e "require('esbuild');require('sharp')" >nul 2>&1
if errorlevel 1 (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run build
if errorlevel 1 goto failed
echo Ready: dist\index.html
exit /b 0
:failed
echo Build failed.
pause
exit /b 1
