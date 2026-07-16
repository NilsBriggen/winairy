# PWA Assets Setup

## Quick Setup

La Cave is now set up as a Progressive Web App (PWA)! To complete the setup, you need to generate the icon and splash screen assets.

### Option 1: Use PWA Asset Generator (Recommended)

Install and run the PWA Asset Generator:

```bash
npx pwa-asset-generator icons/icon.svg icons --background "#8b1a2e" --splash-only false --portrait-only
npx pwa-asset-generator icons/icon.svg splash --background "#0f0c09" --splash-only true --portrait-only
```

### Option 2: Use ImageMagick

If you have ImageMagick installed:

```bash
# Generate icons
for size in 72 96 128 144 152 192 384 512; do
  convert icons/icon.svg -resize ${size}x${size} icons/icon-${size}x${size}.png
done

# Generate splash screens (basic versions)
convert -size 640x1136 xc:"#0f0c09" -gravity center icons/icon.svg -composite splash/launch-640x1136.png
convert -size 750x1334 xc:"#0f0c09" -gravity center icons/icon.svg -composite splash/launch-750x1334.png
convert -size 1242x2208 xc:"#0f0c09" -gravity center icons/icon.svg -composite splash/launch-1242x2208.png
convert -size 1125x2436 xc:"#0f0c09" -gravity center icons/icon.svg -composite splash/launch-1125x2436.png
convert -size 1242x2688 xc:"#0f0c09" -gravity center icons/icon.svg -composite splash/launch-1242x2688.png
```

### Option 3: Use Online Tools

1. Upload `icons/icon.svg` to [RealFaviconGenerator](https://realfavicongenerator.net/)
2. Or use [PWA Builder](https://www.pwabuilder.com/) to generate all assets

### Option 4: Manual Creation

Create PNG files with the following dimensions and save them in the `icons/` directory:
- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png
- icon-384x384.png
- icon-512x512.png

## Testing the PWA

### Desktop (Chrome/Edge)
1. Visit your site in Chrome or Edge
2. Look for the install icon in the address bar
3. Click it to install as an app

### Android
1. Visit your site in Chrome
2. Tap the menu (⋮) and select "Install app" or "Add to Home Screen"
3. The app will appear on your home screen

### iOS (Safari)
1. Visit your site in Safari
2. Tap the Share button
3. Select "Add to Home Screen"
4. The app will appear on your home screen

## Features Added

### Progressive Web App
- ✅ Installable on all platforms (iOS, Android, Desktop)
- ✅ Offline support via Service Worker
- ✅ App-like experience in standalone mode
- ✅ Automatic updates

### UI Enhancements
- ✅ Smooth animations and transitions
- ✅ Elegant hover effects with shimmer
- ✅ Icon pulse animation
- ✅ Card elevation and shadows
- ✅ Improved button interactions

### Mobile Optimization
- ✅ Touch-friendly tap targets (minimum 44px)
- ✅ Larger fonts on mobile for better readability
- ✅ Enhanced bottom navigation with active indicators
- ✅ Safe area support for notched devices
- ✅ Viewport fit for full-screen experience
- ✅ Disabled tap highlight for native feel
- ✅ Optimized grid layouts for smaller screens

### Performance
- ✅ Hardware acceleration for animations
- ✅ Smooth transitions using CSS cubic-bezier
- ✅ Backdrop filters for modern glass effects
- ✅ Optimized shadow rendering

## Customization

Edit the SVG icon in `icons/icon.svg` to customize your app icon, then regenerate the assets using one of the methods above.

## Service Worker

The service worker (`sw.js`) provides:
- Offline functionality
- Fast loading (cached assets)
- Background sync support
- Push notification support (ready for future use)

To disable the service worker, remove the registration script from `index.html`.
