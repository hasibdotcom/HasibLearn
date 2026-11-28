const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BRANDING_DIR = path.join(ROOT, 'public', 'assets', 'branding');
const RES_DIR = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const RAW_EMERALD_LOGO = path.join(BRANDING_DIR, 'hasiblearn-logo-emerald.png');
const BASE_ICON_1024 = path.join(BRANDING_DIR, 'hasiblearn-logo-icon-1024.png');
const BASE_ICON_512 = path.join(BRANDING_DIR, 'hasiblearn-logo-icon.png');
const BASE_ICON_192 = path.join(BRANDING_DIR, 'hasiblearn-logo-icon-192.png');
const BASE_ICON_64 = path.join(BRANDING_DIR, 'hasiblearn-logo-icon-64.png');
const FAVICON = path.join(BRANDING_DIR, 'favicon.png');

console.log('Generating Emerald theme brand assets from:', RAW_EMERALD_LOGO);

// Generate 1024x1024 centered base
execSync(`convert -size 1024x1024 xc:transparent \\( "${RAW_EMERALD_LOGO}" -resize 980x980 \\) -gravity center -composite "${BASE_ICON_1024}"`);
// Generate 512x512, 192x192, 64x64, 32x32
execSync(`convert "${BASE_ICON_1024}" -resize 512x512 "${BASE_ICON_512}"`);
execSync(`convert "${BASE_ICON_1024}" -resize 192x192 "${BASE_ICON_192}"`);
execSync(`convert "${BASE_ICON_1024}" -resize 64x64 "${BASE_ICON_64}"`);
execSync(`convert "${BASE_ICON_1024}" -resize 32x32 "${FAVICON}"`);

// Sync favicon to public root
fs.copyFileSync(FAVICON, path.join(ROOT, 'public', 'favicon.ico'));
fs.copyFileSync(FAVICON, path.join(ROOT, 'public', 'favicon.png'));

// 1. Mipmap launcher icon densities
const iconSizes = [
  { folder: 'mipmap-mdpi', size: 48, fgSize: 108 },
  { folder: 'mipmap-hdpi', size: 72, fgSize: 162 },
  { folder: 'mipmap-xhdpi', size: 96, fgSize: 216 },
  { folder: 'mipmap-xxhdpi', size: 144, fgSize: 324 },
  { folder: 'mipmap-xxxhdpi', size: 192, fgSize: 432 },
];

iconSizes.forEach(({ folder, size, fgSize }) => {
  const dir = path.join(RES_DIR, folder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const iconPath = path.join(dir, 'ic_launcher.png');
  const roundIconPath = path.join(dir, 'ic_launcher_round.png');
  const fgIconPath = path.join(dir, 'ic_launcher_foreground.png');

  // Standard square/squircle icon
  execSync(`convert "${BASE_ICON_1024}" -resize ${size}x${size} "${iconPath}"`);

  // Round icon with circular alpha mask
  execSync(`convert "${BASE_ICON_1024}" -resize ${size}x${size} \\( -size ${size}x${size} xc:none -fill white -draw "circle ${size/2},${size/2} ${size/2},1" \\) -compose DstIn -composite "${roundIconPath}"`);

  // Adaptive Foreground icon (centered inside 108dp canvas with safe zone ~66%)
  const safeInner = Math.round(fgSize * 0.68);
  execSync(`convert -size ${fgSize}x${fgSize} xc:transparent \\( "${BASE_ICON_1024}" -resize ${safeInner}x${safeInner} \\) -gravity center -composite "${fgIconPath}"`);

  console.log(`✓ Generated ${folder} icons (${size}x${size}, fg: ${fgSize}x${fgSize})`);
});

// 2. Splash screens with smooth white-to-light-mint gradient (#ffffff to #d1fae5)
const splashTargets = [
  { file: 'drawable/splash.png', w: 480, h: 800, iconW: 180 },
  { file: 'drawable-port-mdpi/splash.png', w: 320, h: 480, iconW: 130 },
  { file: 'drawable-port-hdpi/splash.png', w: 480, h: 800, iconW: 180 },
  { file: 'drawable-port-xhdpi/splash.png', w: 720, h: 1280, iconW: 240 },
  { file: 'drawable-port-xxhdpi/splash.png', w: 1080, h: 1920, iconW: 340 },
  { file: 'drawable-port-xxxhdpi/splash.png', w: 1440, h: 2560, iconW: 460 },
  { file: 'drawable-land-mdpi/splash.png', w: 480, h: 320, iconW: 120 },
  { file: 'drawable-land-hdpi/splash.png', w: 800, h: 480, iconW: 160 },
  { file: 'drawable-land-xhdpi/splash.png', w: 1280, h: 720, iconW: 220 },
  { file: 'drawable-land-xxhdpi/splash.png', w: 1920, h: 1080, iconW: 300 },
  { file: 'drawable-land-xxxhdpi/splash.png', w: 2560, h: 1440, iconW: 400 },
];

splashTargets.forEach(({ file, w, h, iconW }) => {
  const targetPath = path.join(RES_DIR, file);
  const targetDir = path.dirname(targetPath);
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

  execSync(`convert -size ${w}x${h} gradient:"#ffffff-#d1fae5" \\( "${BASE_ICON_1024}" -resize ${iconW}x${iconW} \\) -gravity center -composite "${targetPath}"`);

  console.log(`✓ Generated splash screen: ${file} (${w}x${h})`);
});

// Also copy branding assets into src/assets/branding
const srcBrandingDir = path.join(ROOT, 'src', 'assets', 'branding');
if (!fs.existsSync(srcBrandingDir)) fs.mkdirSync(srcBrandingDir, { recursive: true });
fs.cpSync(BRANDING_DIR, srcBrandingDir, { recursive: true });

console.log('✓ All Emerald theme Android assets and branding files successfully generated!');
