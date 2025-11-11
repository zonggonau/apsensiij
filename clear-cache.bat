@echo off
echo Clearing Next.js cache and PWA remnants...
rmdir /s /q ".next" 2>nul
del "public\favicon-16x16.png" 2>nul
del "public\favicon-32x32.png" 2>nul
del "public\apple-touch-icon.png" 2>nul
del "remove-favicon.js" 2>nul
del "fix-favicon.bat" 2>nul
del "fix-conflict.ps1" 2>nul
del "clear-cache.bat" 2>nul
echo Cache cleared! Restart your dev server.
pause
