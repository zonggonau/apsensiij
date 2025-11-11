@echo off
echo Final PWA cleanup...
del "public\android-chrome-192x192.png" 2>nul
del "public\android-chrome-512x512.png" 2>nul
del "public\apple-touch-icon.png" 2>nul
del "public\favicon-16x16.png" 2>nul
del "public\favicon-32x32.png" 2>nul
del "public\sw.js" 2>nul
del "clear-cache.bat" 2>nul
del "final-cleanup.bat" 2>nul
rmdir /s /q ".next" 2>nul
echo All PWA files removed! Clear browser cache and restart dev server.
pause
