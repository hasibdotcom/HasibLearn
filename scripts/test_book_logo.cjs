const fs = require('fs');
const { execSync } = require('child_process');

const svg = `<?xml version="1.0" encoding="UTF-8"?>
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
    <!-- Left folio shadow -->
    <path d="M 256,260 C 218,228 162,216 102,234 C 92,237 86,248 88,258 L 100,346 C 102,356 110,364 120,364 C 168,364 216,380 256,412 Z" fill="#010a08" />
    <!-- Right folio shadow -->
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

fs.writeFileSync('public/assets/branding/test_book_logo.svg', svg);
execSync('rsvg-convert -w 512 -h 512 public/assets/branding/test_book_logo.svg -o public/assets/branding/test_book_logo.png');
console.log('Book logo PNG generated successfully. Size:', fs.statSync('public/assets/branding/test_book_logo.png').size);
