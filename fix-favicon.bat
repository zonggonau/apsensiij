@echo off
echo Removing conflicting favicon files...
del "src\app\favicon.ico" 2>nul
del "public\manifest.json" 2>nul
del "public\sw.js" 2>nul
del "public\favicon-16x16.png" 2>nul
del "public\favicon-32x32.png" 2>nul
del "public\apple-touch-icon.png" 2>nul
del "setup-pwa.js" 2>nul
del "copy-icons.bat" 2>nul
del "PWA_SETUP_INSTRUCTIONS.md" 2>nul
del "cleanup-pwa.bat" 2>nul
del "fix-favicon.bat" 2>nul
echo Favicon conflict fixed!
pause
