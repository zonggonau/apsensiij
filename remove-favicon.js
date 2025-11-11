const fs = require('fs');
const path = require('path');

try {
  // Remove the conflicting favicon.ico from src/app
  const faviconPath = path.join(__dirname, 'src', 'app', 'favicon.ico');
  if (fs.existsSync(faviconPath)) {
    fs.unlinkSync(faviconPath);
    console.log('Removed conflicting favicon.ico from src/app/');
  }
  
  // Also clean up PWA files
  const publicDir = path.join(__dirname, 'public');
  const filesToRemove = ['manifest.json', 'sw.js', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png'];
  
  filesToRemove.forEach(file => {
    const filePath = path.join(publicDir, file);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`Removed ${file} from public/`);
    }
  });
  
  console.log('Favicon conflict and PWA files cleaned up successfully!');
} catch (error) {
  console.error('Error:', error);
}
