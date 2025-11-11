const fs = require('fs');
const path = require('path');

// Copy logo.png to create favicon variants
const logoPath = path.join(__dirname, 'public', 'logo.png');
const favicon16Path = path.join(__dirname, 'public', 'favicon-16x16.png');
const favicon32Path = path.join(__dirname, 'public', 'favicon-32x32.png');
const appleIconPath = path.join(__dirname, 'public', 'apple-touch-icon.png');
const android192Path = path.join(__dirname, 'public', 'android-chrome-192x192.png');
const android512Path = path.join(__dirname, 'public', 'android-chrome-512x512.png');

try {
  // Copy logo to favicon variants
  fs.copyFileSync(logoPath, favicon16Path);
  fs.copyFileSync(logoPath, favicon32Path);
  fs.copyFileSync(logoPath, appleIconPath);
  fs.copyFileSync(logoPath, android192Path);
  fs.copyFileSync(logoPath, android512Path);
  
  console.log('✅ Successfully copied logo.png to all PWA icon variants');
} catch (error) {
  console.error('❌ Error copying files:', error);
}

// Install next-pwa
const { exec } = require('child_process');

exec('npm install', (error, stdout, stderr) => {
  if (error) {
    console.error(`❌ Installation error: ${error}`);
    return;
  }
  console.log('✅ Dependencies installed successfully');
  console.log('🚀 PWA setup complete! Restart your dev server.');
});
