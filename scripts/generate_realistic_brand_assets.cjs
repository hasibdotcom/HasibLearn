const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

// Master Exact Reference Open Book SVG (HasibLearn Obsidian-Emerald-Teal Master Theme)
const exactRefSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Master Dark Obsidian Background matching Login & Signup (#091316 to #05090C) -->
    <radialGradient id="hlBgGrad" cx="50%" cy="40%" r="75%">
      <stop offset="0%" stop-color="#0c2328" />
      <stop offset="45%" stop-color="#091316" />
      <stop offset="80%" stop-color="#05090c" />
      <stop offset="100%" stop-color="#020406" />
    </radialGradient>

    <!-- Metallic Emerald & Teal Border Gradient for the Squircle -->
    <linearGradient id="hlBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.9" />
      <stop offset="40%" stop-color="#10b981" stop-opacity="0.55" />
      <stop offset="70%" stop-color="#0d9488" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.9" />
    </linearGradient>

    <!-- Outer Book Frame White/Silver Gradient -->
    <linearGradient id="hlOuterFrameGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="65%" stop-color="#f8fafc" />
      <stop offset="100%" stop-color="#e2e8f0" />
    </linearGradient>

    <!-- Subtle Emerald-Teal Ambient Backlight behind book -->
    <radialGradient id="hlBookBackdropGlow" cx="50%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.30" />
      <stop offset="50%" stop-color="#2dd4bf" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#091316" stop-opacity="0" />
    </radialGradient>

    <!-- Left Page Subtle Shading Gradient (Pristine White to Soft Pearl) -->
    <linearGradient id="hlPageLeftGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="35%" stop-color="#fcfdfd" />
      <stop offset="75%" stop-color="#f1f5f9" />
      <stop offset="100%" stop-color="#e2e8f0" />
    </linearGradient>

    <!-- Right Page Subtle Shading Gradient -->
    <linearGradient id="hlPageRightGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#e2e8f0" />
      <stop offset="25%" stop-color="#f1f5f9" />
      <stop offset="65%" stop-color="#fcfdfd" />
      <stop offset="100%" stop-color="#ffffff" />
    </linearGradient>

    <!-- Under-page Layer Depth (Lower Folios Soft Shadow) -->
    <linearGradient id="hlUnderleafGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#cbd5e1" stop-opacity="0.75" />
      <stop offset="100%" stop-color="#94a3b8" stop-opacity="0.9" />
    </linearGradient>

    <!-- Soft Drop Shadow for Depth -->
    <filter id="hlSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000000" flood-opacity="0.45" />
    </filter>

    <filter id="hlPageDrop" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.30" />
    </filter>
  </defs>

  <!-- 1. Master Squircle Icon Background (matching Login/Signup theme) -->
  <rect x="24" y="24" width="464" height="464" rx="124" ry="124" fill="url(#hlBgGrad)" />
  <rect x="24" y="24" width="464" height="464" rx="124" ry="124" fill="none" stroke="url(#hlBorderGrad)" stroke-width="4.5" />

  <!-- 2. Ambient Emerald-Teal Light Aura behind Book -->
  <circle cx="256" cy="260" r="150" fill="url(#hlBookBackdropGlow)" />

  <!-- 3. Exact Reference Open Book Emblem -->
  <g id="hlReferenceOpenBook" transform="translate(0, 10)">
    
    <!-- A. Outer Thick Open Book Contour Frame (Exact Reference Shape) -->
    <path d="M 256, 404
             C 245, 391 228, 372 178, 359
             C 126, 345 104, 342 96, 329
             C 90, 318 90, 302 90, 260
             L 90, 188
             C 90, 150 114, 126 152, 126
             C 190, 126 226, 144 256, 178
             C 286, 144 322, 126 360, 126
             C 398, 126 422, 150 422, 188
             L 422, 260
             C 422, 302 422, 318 416, 329
             C 408, 342 386, 345 334, 359
             C 284, 372 267, 391 256, 404 Z

             M 256, 372
             C 264, 361 280, 345 328, 332
             C 374, 320 394, 316 398, 306
             C 402, 296 402, 286 402, 255
             L 402, 192
             C 402, 164 384, 146 356, 146
             C 324, 146 292, 162 266, 190
             C 261, 196 251, 196 246, 190
             C 220, 162 188, 146 156, 146
             C 128, 146 110, 164 110, 192
             L 110, 255
             C 110, 286 110, 296 114, 306
             C 118, 316 138, 320 184, 332
             C 232, 345 248, 361 256, 372 Z"
          fill="url(#hlOuterFrameGrad)"
          fill-rule="evenodd"
          filter="url(#hlSoftShadow)" />

    <!-- B. Underleaf Shadows & Depth Layer (Lower Folios at Bottom Corners) -->
    <!-- Left Underleaf -->
    <path d="M 134, 318
             C 132, 328 138, 336 146, 339
             C 178, 328 216, 336 248, 358
             L 248, 346
             C 214, 324 172, 316 134, 318 Z"
          fill="url(#hlUnderleafGrad)" />

    <!-- Right Underleaf -->
    <path d="M 378, 318
             C 380, 328 374, 336 366, 339
             C 334, 328 296, 336 264, 358
             L 264, 346
             C 298, 324 340, 316 378, 318 Z"
          fill="url(#hlUnderleafGrad)" />

    <!-- C. Left Open Page (Exact Reference Curved Folio) -->
    <path d="M 248, 194
             C 218, 166 182, 154 150, 158
             C 138, 160 130, 170 130, 182
             L 130, 300
             C 130, 310 138, 318 148, 317
             C 182, 308 218, 318 248, 346 Z"
          fill="url(#hlPageLeftGrad)"
          filter="url(#hlPageDrop)" />

    <!-- D. Right Open Page (Exact Reference Curved Folio) -->
    <path d="M 264, 194
             C 294, 166 330, 154 362, 158
             C 374, 160 382, 170 382, 182
             L 382, 300
             C 382, 310 374, 318 364, 317
             C 330, 308 294, 318 264, 346 Z"
          fill="url(#hlPageRightGrad)"
          filter="url(#hlPageDrop)" />

    <!-- E. Center Spine Crease & Depth Divider -->
    <line x1="256" y1="184" x2="256" y2="368" stroke="#10b981" stroke-width="2" opacity="0.35" stroke-linecap="round" />
  </g>
</svg>`;

// Master 1080x1920 Splash Screen SVG (Zero-Clipping, Safe Margins, Dark Obsidian-Emerald Canvas)
const splashSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
  <defs>
    <radialGradient id="spBgGrad" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#0c2328" />
      <stop offset="40%" stop-color="#091316" />
      <stop offset="80%" stop-color="#05090c" />
      <stop offset="100%" stop-color="#020406" />
    </radialGradient>
  </defs>

  <!-- Deep Canvas -->
  <rect width="1080" height="1920" fill="url(#spBgGrad)" />

  <!-- Centered Logo Group at Safe Proportions (Zero Clipping, 420x420 emblem) -->
  <g transform="translate(330, 680)">
    <image href="data:image/svg+xml;utf8,${encodeURIComponent(exactRefSvg)}" width="420" height="420" />
  </g>

  <!-- Typographic Branding -->
  <g transform="translate(540, 1180)" text-anchor="middle">
    <text font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="54" font-weight="900" fill="#ffffff" letter-spacing="1">
      Hasib<tspan fill="#34d399">Learn</tspan>
    </text>
    <text y="48" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="19" font-weight="700" fill="#a7f3d0" letter-spacing="5">
      LEARN • GROW • SUCCEED
    </text>
  </g>

  <!-- Bottom Institutional Tag -->
  <g transform="translate(540, 1820)" text-anchor="middle">
    <text font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="600" fill="#10b981" letter-spacing="3">
      PREMIUM DIGITAL EDUCATION PLATFORM
    </text>
  </g>
</svg>`;

async function renderSvgToPng(svgStr, width, height, outputPath) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const resvg = new Resvg(svgStr, {
    fitTo: {
      mode: 'width',
      value: width,
    },
  });
  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();
  fs.writeFileSync(outputPath, pngBuffer);
  console.log(`Rendered: ${outputPath} (${width}x${height || width})`);
}

async function run() {
  console.log('Generating Official Reference Open Book Brand Assets in HasibLearn Theme...');

  const brandingDir = path.join(__dirname, '../public/assets/branding');
  if (!fs.existsSync(brandingDir)) fs.mkdirSync(brandingDir, { recursive: true });

  // 1. Write SVGs
  fs.writeFileSync(path.join(brandingDir, 'hasiblearn-logo.svg'), exactRefSvg);
  fs.writeFileSync(path.join(brandingDir, 'hasiblearn-logo-full.svg'), exactRefSvg);
  fs.writeFileSync(path.join(brandingDir, 'hasiblearn-logo-transparent.svg'), exactRefSvg);
  fs.writeFileSync(path.join(brandingDir, 'splash.svg'), splashSvg);

  // 2. Render Web and App Assets (Every standard resolution)
  await renderSvgToPng(exactRefSvg, 1024, 1024, path.join(brandingDir, 'hasiblearn-logo.png'));
  await renderSvgToPng(exactRefSvg, 1024, 1024, path.join(brandingDir, 'hasiblearn-logo-1024.png'));
  await renderSvgToPng(exactRefSvg, 1024, 1024, path.join(brandingDir, 'hasiblearn-logo-icon-1024.png'));
  await renderSvgToPng(exactRefSvg, 512, 512, path.join(brandingDir, 'hasiblearn-logo-512.png'));
  await renderSvgToPng(exactRefSvg, 512, 512, path.join(brandingDir, 'hasiblearn-logo-icon.png'));
  await renderSvgToPng(exactRefSvg, 512, 512, path.join(brandingDir, 'hasiblearn-logo-transparent.png'));
  await renderSvgToPng(exactRefSvg, 192, 192, path.join(brandingDir, 'hasiblearn-logo-192.png'));
  await renderSvgToPng(exactRefSvg, 192, 192, path.join(brandingDir, 'hasiblearn-logo-icon-192.png'));
  await renderSvgToPng(exactRefSvg, 64, 64, path.join(brandingDir, 'hasiblearn-logo-64.png'));
  await renderSvgToPng(exactRefSvg, 64, 64, path.join(brandingDir, 'hasiblearn-logo-icon-64.png'));
  await renderSvgToPng(exactRefSvg, 64, 64, path.join(brandingDir, 'favicon.png'));
  await renderSvgToPng(exactRefSvg, 32, 32, path.join(__dirname, '../public/favicon.ico'));

  // 3. Render 1080x1920 Splash
  await renderSvgToPng(splashSvg, 1080, 1920, path.join(brandingDir, 'splash.png'));

  // 4. Android App Launcher Mipmaps and Drawables
  const androidResDir = path.join(__dirname, '../android/app/src/main/res');
  if (fs.existsSync(androidResDir)) {
    const mipmapSizes = [
      { folder: 'mipmap-mdpi', size: 48 },
      { folder: 'mipmap-hdpi', size: 72 },
      { folder: 'mipmap-xhdpi', size: 96 },
      { folder: 'mipmap-xxhdpi', size: 144 },
      { folder: 'mipmap-xxxhdpi', size: 192 },
    ];

    for (const m of mipmapSizes) {
      const outDir = path.join(androidResDir, m.folder);
      await renderSvgToPng(exactRefSvg, m.size, m.size, path.join(outDir, 'ic_launcher.png'));
      await renderSvgToPng(exactRefSvg, m.size, m.size, path.join(outDir, 'ic_launcher_round.png'));
      await renderSvgToPng(exactRefSvg, m.size, m.size, path.join(outDir, 'ic_launcher_foreground.png'));
    }

    // Android Splash drawables
    const drawableDir = path.join(androidResDir, 'drawable');
    await renderSvgToPng(splashSvg, 1080, 1920, path.join(drawableDir, 'splash.png'));
    const portDir = path.join(androidResDir, 'drawable-port-xxhdpi');
    if (fs.existsSync(portDir)) {
      await renderSvgToPng(splashSvg, 1080, 1920, path.join(portDir, 'splash.png'));
    }
  }

  console.log('All Official Reference Brand Assets in HasibLearn Theme Generated Successfully!');
}

run().catch((err) => {
  console.error('Asset generation failed:', err);
  process.exit(1);
});
