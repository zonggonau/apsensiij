@echo off
copy "public\logo.png" "public\favicon-16x16.png"
copy "public\logo.png" "public\favicon-32x32.png"
copy "public\logo.png" "public\apple-touch-icon.png"
echo Icons copied successfully!
npm install next-pwa
