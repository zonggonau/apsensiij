# PWA Setup Instructions

## What has been configured:

1. ✅ **next-pwa package** added to package.json
2. ✅ **manifest.json** created in public folder with logo.png as app icon
3. ✅ **next.config.ts** updated with PWA configuration
4. ✅ **layout.tsx** updated with PWA meta tags and favicon references

## Remaining steps to complete:

### 1. Install dependencies
Run this command in your terminal:
```bash
npm install
```

### 2. Copy logo to favicon variants
Run the batch file (Windows) or copy manually:
```bash
# Run the batch file
copy-icons.bat

# Or copy manually:
copy public\logo.png public\favicon-16x16.png
copy public\logo.png public\favicon-32x32.png  
copy public\logo.png public\apple-touch-icon.png
```

### 3. Build and test
```bash
npm run build
npm start
```

## PWA Features Enabled:

- **Offline Support**: Service worker will cache the app
- **App Icon**: Uses logo.png for all icon sizes
- **Install Prompt**: Users can install as native app
- **Apple Touch Icon**: Configured for iOS devices
- **Standalone Display**: App opens without browser UI
- **Theme Color**: Blue theme (#3b82f6)

## Files Created/Modified:

- `public/manifest.json` - PWA manifest
- `public/favicon-16x16.png` - Small favicon (copy of logo)
- `public/favicon-32x32.png` - Large favicon (copy of logo)
- `public/apple-touch-icon.png` - iOS icon (copy of logo)
- `next.config.ts` - PWA configuration added
- `src/app/layout.tsx` - Meta tags and icons added
- `package.json` - next-pwa dependency added

Your PWA is now ready! After running npm install and building, users will be able to install your app as a native application on their devices.
