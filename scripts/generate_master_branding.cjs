const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BRANDING_PUB = path.join(ROOT, 'public', 'assets', 'branding');
const BRANDING_SRC = path.join(ROOT, 'src', 'assets', 'branding');
const RES_DIR = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

[BRANDING_PUB, BRANDING_SRC].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ============================================================================
// BRAND-NEW LOGO: "THE RADIANT OPEN BOOK & BEACON OF KNOWLEDGE"
// Unmistakably Education-Based: Open Folio of Learning + Light of Wisdom
// Strictly matches Login & Signup Master Color Palette:
// Canvas #05090c, Deep Obsidian #0a241e, Electric Emerald #10b981, Mint #34d399, Cyan #22d3ee
// ============================================================================

const masterSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Master Dark Obsidian-Emerald Background matching Login/Signup -->
    <radialGradient id="hlBgGrad" cx="35%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#0a241e" />
      <stop offset="45%" stop-color="#061814" />
      <stop offset="85%" stop-color="#040e0c" />
      <stop offset="100%" stop-color="#020706" />
    </radialGradient>

    <!-- Outer Rim Metallic Glass Bevel -->
    <linearGradient id="hlRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.9" />
      <stop offset="35%" stop-color="#2dd4bf" stop-opacity="0.5" />
      <stop offset="70%" stop-color="#064e3b" stop-opacity="0.4" />
      <stop offset="100%" stop-color="#10b981" stop-opacity="0.85" />
    </linearGradient>

    <!-- Book Left Main Folio: Deep Forest to Vivid Emerald -->
    <linearGradient id="hlBookLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="60%" stop-color="#059669" />
      <stop offset="100%" stop-color="#044e39" />
    </linearGradient>

    <!-- Book Left Inner Page Layer -->
    <linearGradient id="hlBookLeftInner" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="65%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#065f46" />
    </linearGradient>

    <!-- Book Right Main Folio: Vibrant Emerald to Bright Mint -->
    <linearGradient id="hlBookRight" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="55%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#047857" />
    </linearGradient>

    <!-- Book Right Inner Page Layer -->
    <linearGradient id="hlBookRightInner" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6ee7b7" />
      <stop offset="60%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>

    <!-- Center Spine & Binding -->
    <linearGradient id="hlSpineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#22d3ee" />
      <stop offset="40%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#022c22" />
    </linearGradient>

    <!-- Center Light of Knowledge (Radiant Ascending Beacon) -->
    <linearGradient id="hlLightCenter" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#22d3ee" />
      <stop offset="40%" stop-color="#a7f3d0" />
      <stop offset="100%" stop-color="#ffffff" />
    </linearGradient>
    <linearGradient id="hlLightLeft" x1="50%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="60%" stop-color="#22d3ee" />
      <stop offset="100%" stop-color="#cffafe" />
    </linearGradient>
    <linearGradient id="hlLightRight" x1="50%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="60%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#e0f2fe" />
    </linearGradient>
  </defs>

  <!-- 1. Master Squircle Obsidian-Emerald Base Container -->
  <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="url(#hlBgGrad)" />
  <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="none" stroke="url(#hlRimGrad)" stroke-width="4.5" />
  <rect x="28" y="28" width="456" height="456" rx="112" ry="112" fill="none" stroke="#000000" stroke-width="3" opacity="0.3" />

  <!-- 2. Ambient Shadow under the Open Book -->
  <g transform="translate(0, 12)" opacity="0.65">
    <path d="M 256,260 C 218,228 162,216 102,234 C 92,237 86,248 88,258 L 100,346 C 102,356 110,364 120,364 C 168,364 216,380 256,412 Z" fill="#010a08" />
    <path d="M 256,260 C 294,228 350,216 410,234 C 420,237 426,248 424,258 L 412,346 C 410,356 402,364 392,364 C 344,364 296,380 256,412 Z" fill="#010a08" />
  </g>

  <!-- 3. The Open Book (জ্ঞান ও শিক্ষার উন্মুক্ত গ্রন্থ) -->
  <!-- Left Outer Page Folio -->
  <path d="M 256,260 
           C 214,226 156,214 96,232 
           C 86,235 80,246 82,256 
           L 96,346 
           C 98,356 106,364 116,364 
           C 164,364 212,382 256,412 Z" 
        fill="url(#hlBookLeft)" />

  <!-- Left Inner Page Layer (Page Thickness / 3D Page Turn) -->
  <path d="M 256,268 
           C 218,238 166,228 112,244 
           L 122,336 
           C 168,340 216,358 256,388 Z" 
        fill="url(#hlBookLeftInner)" opacity="0.9" />

  <!-- Left Page Top Rim Lighting Line -->
  <path d="M 256,260 C 214,226 156,214 96,232" 
        fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
  <path d="M 256,268 C 218,238 166,228 112,244" 
        fill="none" stroke="#6ee7b7" stroke-width="1.5" stroke-linecap="round" opacity="0.75" />

  <!-- Right Outer Page Folio -->
  <path d="M 256,260 
           C 298,226 356,214 416,232 
           C 426,235 432,246 430,256 
           L 416,346 
           C 414,356 406,364 396,364 
           C 348,364 300,382 256,412 Z" 
        fill="url(#hlBookRight)" />

  <!-- Right Inner Page Layer (Page Thickness / 3D Page Turn) -->
  <path d="M 256,268 
           C 294,238 346,228 400,244 
           L 390,336 
           C 344,340 296,358 256,388 Z" 
        fill="url(#hlBookRightInner)" opacity="0.9" />

  <!-- Right Page Top Rim Lighting Line -->
  <path d="M 256,260 C 298,226 356,214 416,232" 
        fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
  <path d="M 256,268 C 294,238 346,228 400,244" 
        fill="none" stroke="#6ee7b7" stroke-width="1.5" stroke-linecap="round" opacity="0.75" />

  <!-- Book Center Spine (Fold) -->
  <path d="M 254,258 L 258,258 L 258,414 L 254,414 Z" fill="url(#hlSpineGrad)" />
  <line x1="256" y1="258" x2="256" y2="414" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.9" />

  <!-- 4. The Light of Knowledge & Enlightenment (বইয়ের ভেতর থেকে উদ্ভাসিত প্রজ্ঞার আলোকবর্তিকা) -->
  <!-- Ambient Glow Behind the Light -->
  <circle cx="256" cy="180" r="76" fill="#10b981" opacity="0.18" />
  <circle cx="256" cy="170" r="46" fill="#22d3ee" opacity="0.25" />

  <!-- Left Angled Light Beam -->
  <path d="M 256,252 
           C 252,216 236,170 196,128 
           C 214,158 238,206 250,252 Z" 
        fill="url(#hlLightLeft)" />

  <!-- Right Angled Light Beam -->
  <path d="M 256,252 
           C 260,216 276,170 316,128 
           C 298,158 274,206 262,252 Z" 
        fill="url(#hlLightRight)" />

  <!-- Center Ascending Beacon of Knowledge (Main Flame / Torch Beam) -->
  <path d="M 256,86 
           C 268,142 278,198 266,252 
           L 246,252 
           C 234,198 244,142 256,86 Z" 
        fill="url(#hlLightCenter)" />

  <!-- Diamond Spark at the Apex of Enlightenment -->
  <polygon points="256,76 266,94 256,112 246,94" fill="#FFFFFF" />
  <circle cx="256" cy="94" r="3" fill="#a7f3d0" />
</svg>`;

// Transparent SVG for dark overlays
const transparentSvg = masterSvg.replace(
  /<rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="url\(#hlBgGrad\)" \/>\s*<rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="none" stroke="url\(#hlRimGrad\)" stroke-width="4.5" \/>\s*<rect x="28" y="28" width="456" height="456" rx="112" ry="112" fill="none" stroke="#000000" stroke-width="3" opacity="0.3" \/>/,
  ''
);

// Full Horizontal Brand Logo with Typography (540x140)
const fullBrandSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 140" width="540" height="140">
  <defs>
    <radialGradient id="hlBgGrad" cx="35%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#0a241e" />
      <stop offset="100%" stop-color="#020706" />
    </radialGradient>
    <linearGradient id="hlRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
    <linearGradient id="hlBookLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#044e39" />
    </linearGradient>
    <linearGradient id="hlBookRight" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#047857" />
    </linearGradient>
    <linearGradient id="hlLightCenter" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#22d3ee" />
      <stop offset="100%" stop-color="#ffffff" />
    </linearGradient>
    <linearGradient id="hlBrandGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="50%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#22d3ee" />
    </linearGradient>
  </defs>

  <!-- Open Book Icon scaled to 110x110 at (15, 15) -->
  <g transform="translate(15, 15) scale(0.215)">
    <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="url(#hlBgGrad)" />
    <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="none" stroke="url(#hlRimGrad)" stroke-width="6" />
    <path d="M 256,260 C 214,226 156,214 96,232 C 86,235 80,246 82,256 L 96,346 C 98,356 106,364 116,364 C 164,364 212,382 256,412 Z" fill="url(#hlBookLeft)" />
    <path d="M 256,260 C 298,226 356,214 416,232 C 426,235 432,246 430,256 L 416,346 C 414,356 406,364 396,364 C 348,364 300,382 256,412 Z" fill="url(#hlBookRight)" />
    <path d="M 256,86 C 268,142 278,198 266,252 L 246,252 C 234,198 244,142 256,86 Z" fill="url(#hlLightCenter)" />
    <polygon points="256,76 266,94 256,112 246,94" fill="#FFFFFF" />
  </g>

  <!-- Typography -->
  <text x="145" y="74" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="44" fill="#FFFFFF" letter-spacing="-0.5">
    Hasib<tspan fill="url(#hlBrandGrad)">Learn</tspan>
  </text>
  <text x="147" y="102" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="13" fill="#34d399" letter-spacing="4" opacity="0.9">
    LEARN • GROW • SUCCEED
  </text>
</svg>`;

// Portrait Splash Screen SVG (1080x1920) with Safe Margins
const splashPortraitSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
  <defs>
    <radialGradient id="spGlow" cx="50%" cy="42%" r="45%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.25" />
      <stop offset="50%" stop-color="#064e3b" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#05090c" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="hlBrandGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="50%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#22d3ee" />
    </linearGradient>
  </defs>

  <rect width="1080" height="1920" fill="#05090c" />
  <circle cx="540" cy="800" r="560" fill="url(#spGlow)" />

  <!-- Center Logo Emblem scaled with generous safe margins (360x360) -->
  <g transform="translate(360, 620) scale(0.70)">
    ${masterSvg.replace(/<\?xml.*?\?>/, '').replace(/<svg.*?>/, '').replace(/<\/svg>/, '')}
  </g>

  <!-- Brand Typography -->
  <text x="540" y="1120" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="64" fill="#FFFFFF" letter-spacing="-1">
    Hasib<tspan fill="url(#hlBrandGrad)">Learn</tspan>
  </text>
  <text x="540" y="1175" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="18" fill="#34d399" letter-spacing="6" opacity="0.95">
    LEARN • GROW • SUCCEED
  </text>

  <rect x="420" y="1740" width="240" height="42" rx="21" ry="21" fill="#091815" stroke="#10b981" stroke-width="1.5" stroke-opacity="0.4" />
  <text x="540" y="1767" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="13" fill="#a7f3d0" letter-spacing="2">
    PRO LEARNING PLATFORM
  </text>
</svg>`;

// Landscape Splash Screen SVG (1920x1080)
const splashLandSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <radialGradient id="spGlowL" cx="50%" cy="45%" r="45%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#05090c" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="hlBrandGradL" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="50%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#22d3ee" />
    </linearGradient>
  </defs>

  <rect width="1920" height="1080" fill="#05090c" />
  <circle cx="960" cy="480" r="500" fill="url(#spGlowL)" />

  <g transform="translate(830, 260) scale(0.52)">
    ${masterSvg.replace(/<\?xml.*?\?>/, '').replace(/<svg.*?>/, '').replace(/<\/svg>/, '')}
  </g>

  <text x="960" y="660" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="52" fill="#FFFFFF">
    Hasib<tspan fill="url(#hlBrandGradL)">Learn</tspan>
  </text>
  <text x="960" y="705" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="16" fill="#34d399" letter-spacing="6">
    LEARN • GROW • SUCCEED
  </text>
</svg>`;

console.log('[Branding Generator] Writing Master Education SVGs...');
fs.writeFileSync(path.join(BRANDING_PUB, 'hasiblearn-logo.svg'), masterSvg);
fs.writeFileSync(path.join(BRANDING_PUB, 'hasiblearn-logo-transparent.svg'), transparentSvg);
fs.writeFileSync(path.join(BRANDING_PUB, 'hasiblearn-logo-full.svg'), fullBrandSvg);

fs.writeFileSync(path.join(BRANDING_SRC, 'hasiblearn-logo.svg'), masterSvg);
fs.writeFileSync(path.join(BRANDING_SRC, 'hasiblearn-logo-transparent.svg'), transparentSvg);

// Safe cleanup of temporary test files
['test_book_logo.svg', 'test_book_logo.png'].forEach((f) => {
  const p = path.join(BRANDING_PUB, f);
  if (fs.existsSync(p)) fs.unlinkSync(p);
});

console.log('[Branding Generator] Rasterizing multi-resolution PNG assets...');
const render = (svgPath, pngPath, w, h) => {
  execSync(`rsvg-convert -w ${w} -h ${h} "${svgPath}" -o "${pngPath}"`);
};

const masterSvgPath = path.join(BRANDING_PUB, 'hasiblearn-logo.svg');
const transparentSvgPath = path.join(BRANDING_PUB, 'hasiblearn-logo-transparent.svg');

render(masterSvgPath, path.join(BRANDING_PUB, 'hasiblearn-logo-icon-1024.png'), 1024, 1024);
render(masterSvgPath, path.join(BRANDING_PUB, 'hasiblearn-logo-icon.png'), 512, 512);
render(masterSvgPath, path.join(BRANDING_PUB, 'hasiblearn-logo-icon-192.png'), 192, 192);
render(masterSvgPath, path.join(BRANDING_PUB, 'hasiblearn-logo-icon-64.png'), 64, 64);
render(masterSvgPath, path.join(BRANDING_PUB, 'favicon.png'), 32, 32);
render(transparentSvgPath, path.join(BRANDING_PUB, 'hasiblearn-logo-transparent.png'), 512, 512);

// Public root favicon
fs.copyFileSync(path.join(BRANDING_PUB, 'favicon.png'), path.join(ROOT, 'public', 'favicon.png'));
fs.copyFileSync(path.join(BRANDING_PUB, 'favicon.png'), path.join(ROOT, 'public', 'favicon.ico'));

// Sync to src/assets/branding
const webIcons = [
  'hasiblearn-logo-icon-1024.png',
  'hasiblearn-logo-icon.png',
  'hasiblearn-logo-icon-192.png',
  'hasiblearn-logo-icon-64.png',
  'hasiblearn-logo-transparent.png',
  'favicon.png',
];
webIcons.forEach((f) => {
  fs.copyFileSync(path.join(BRANDING_PUB, f), path.join(BRANDING_SRC, f));
});

console.log('[Branding Generator] Updating Android Launcher Icons (mipmap)...');
const mipmaps = [
  { folder: 'mipmap-mdpi', size: 48 },
  { folder: 'mipmap-hdpi', size: 72 },
  { folder: 'mipmap-xhdpi', size: 96 },
  { folder: 'mipmap-xxhdpi', size: 144 },
  { folder: 'mipmap-xxxhdpi', size: 192 },
];

mipmaps.forEach(({ folder, size }) => {
  const dir = path.join(RES_DIR, folder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const launcherPng = path.join(dir, 'ic_launcher.png');
  const roundPng = path.join(dir, 'ic_launcher_round.png');
  const fgPng = path.join(dir, 'ic_launcher_foreground.png');

  render(masterSvgPath, launcherPng, size, size);
  render(masterSvgPath, roundPng, size, size);
  render(masterSvgPath, fgPng, size, size);
});

console.log('[Branding Generator] Generating Android Native Splash Screens...');
const tmpPortSvg = '/tmp/hl_splash_port.svg';
const tmpLandSvg = '/tmp/hl_splash_land.svg';
fs.writeFileSync(tmpPortSvg, splashPortraitSvg);
fs.writeFileSync(tmpLandSvg, splashLandSvg);

render(tmpPortSvg, path.join(RES_DIR, 'drawable', 'splash.png'), 1080, 1920);

const portResolutions = [
  { folder: 'drawable-port-mdpi', w: 320, h: 480 },
  { folder: 'drawable-port-hdpi', w: 480, h: 800 },
  { folder: 'drawable-port-xhdpi', w: 720, h: 1280 },
  { folder: 'drawable-port-xxhdpi', w: 960, h: 1600 },
  { folder: 'drawable-port-xxxhdpi', w: 1080, h: 1920 },
];
portResolutions.forEach(({ folder, w, h }) => {
  const d = path.join(RES_DIR, folder);
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  render(tmpPortSvg, path.join(d, 'splash.png'), w, h);
});

const landResolutions = [
  { folder: 'drawable-land-mdpi', w: 480, h: 320 },
  { folder: 'drawable-land-hdpi', w: 800, h: 480 },
  { folder: 'drawable-land-xhdpi', w: 1280, h: 720 },
  { folder: 'drawable-land-xxhdpi', w: 1600, h: 960 },
  { folder: 'drawable-land-xxxhdpi', w: 1920, h: 1080 },
];
landResolutions.forEach(({ folder, w, h }) => {
  const d = path.join(RES_DIR, folder);
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  render(tmpLandSvg, path.join(d, 'splash.png'), w, h);
});

if (fs.existsSync(tmpPortSvg)) fs.unlinkSync(tmpPortSvg);
if (fs.existsSync(tmpLandSvg)) fs.unlinkSync(tmpLandSvg);

console.log('[Branding Generator] Education-Based Master Branding Assets Generated Successfully!');
