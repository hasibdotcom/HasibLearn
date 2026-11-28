const fs = require('fs');
const { execSync } = require('child_process');

// Master Realistic Institutional Education Logo SVG
// Open Book with classical parchment pages, realistic book binding, and dignified Flame of Learning
const realisticSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Master Dark Obsidian-Emerald Background matching Login/Signup -->
    <radialGradient id="hlBgGrad" cx="50%" cy="40%" r="75%">
      <stop offset="0%" stop-color="#0a261f" />
      <stop offset="50%" stop-color="#061813" />
      <stop offset="100%" stop-color="#030c0a" />
    </radialGradient>

    <!-- Refined Institutional Metallic Edge -->
    <linearGradient id="hlBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.8" />
      <stop offset="40%" stop-color="#10b981" stop-opacity="0.5" />
      <stop offset="80%" stop-color="#047857" stop-opacity="0.3" />
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.7" />
    </linearGradient>

    <!-- Classical Parchment Left Folio -->
    <linearGradient id="hlParchmentLeft" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#d1fae5" />
      <stop offset="70%" stop-color="#ecfdf5" />
      <stop offset="100%" stop-color="#a7f3d0" />
    </linearGradient>

    <!-- Classical Parchment Right Folio -->
    <linearGradient id="hlParchmentRight" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a7f3d0" />
      <stop offset="30%" stop-color="#ecfdf5" />
      <stop offset="100%" stop-color="#d1fae5" />
    </linearGradient>

    <!-- Outer Book Cover Base: Institutional Deep Emerald -->
    <linearGradient id="hlCoverLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#064e3b" />
      <stop offset="100%" stop-color="#022c22" />
    </linearGradient>
    <linearGradient id="hlCoverRight" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#047857" />
      <stop offset="100%" stop-color="#064e3b" />
    </linearGradient>

    <!-- Classical Flame of Knowledge & Learning -->
    <linearGradient id="hlTorchFlame" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="35%" stop-color="#34d399" />
      <stop offset="75%" stop-color="#fef08a" />
      <stop offset="100%" stop-color="#ffffff" />
    </linearGradient>
  </defs>

  <!-- 1. Master Squircle Background Card (Clean, Symmetrical, Institutional) -->
  <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="url(#hlBgGrad)" />
  <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="none" stroke="url(#hlBorderGrad)" stroke-width="4" />

  <!-- 2. Realistic Open Book Emblem (বাস্তবসম্মত উন্মুক্ত শিক্ষাগ্রন্থ) -->
  <g transform="translate(0, 16)">
    <!-- Book Shadow for Grounded Physical Realism -->
    <path d="M 256,380 
             C 214,354 156,346 88,362 
             C 78,364 72,374 74,384 
             C 146,396 210,412 256,432 
             C 302,412 366,396 438,384 
             C 440,374 434,364 424,362 
             C 356,346 298,354 256,380 Z" 
          fill="#010806" opacity="0.65" />

    <!-- A. Hardcover Binding (Book Base Spine & Outer Cover) -->
    <!-- Left Cover Flap -->
    <path d="M 256,356 
             C 212,328 150,320 84,338 
             C 76,340 70,348 72,356 
             L 80,374 
             C 82,382 90,386 98,384 
             C 158,368 214,374 256,398 Z" 
          fill="url(#hlCoverLeft)" />

    <!-- Right Cover Flap -->
    <path d="M 256,356 
             C 300,328 362,320 428,338 
             C 436,340 442,348 440,356 
             L 432,374 
             C 430,382 422,386 414,384 
             C 354,368 298,374 256,398 Z" 
          fill="url(#hlCoverRight)" />

    <!-- B. Layered Book Pages (Parchment Folios) -->
    <!-- Lower Page Leaves (Depth/Page-Block) -->
    <path d="M 256,348 
             C 214,324 156,316 92,332 
             L 96,354 
             C 160,338 216,346 256,372 
             C 296,346 352,338 416,354 
             L 420,332 
             C 356,316 298,324 256,348 Z" 
          fill="#065f46" opacity="0.8" />

    <!-- Left Main Parchment Page (Curved Open Folio) -->
    <path d="M 256,236 
             C 212,204 148,198 84,218 
             C 76,220 70,228 72,236 
             L 86,334 
             C 88,342 96,346 104,344 
             C 162,328 216,334 256,358 Z" 
          fill="url(#hlParchmentLeft)" />

    <!-- Left Page Subtle Line Rulings (Realistic Page Structure) -->
    <path d="M 112,252 C 154,238 196,242 232,258" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />
    <path d="M 116,274 C 156,260 198,264 232,280" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />
    <path d="M 120,296 C 158,282 200,286 232,302" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />
    <path d="M 124,318 C 160,304 202,308 232,324" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />

    <!-- Right Main Parchment Page (Curved Open Folio) -->
    <path d="M 256,236 
             C 300,204 364,198 428,218 
             C 436,220 442,228 440,236 
             L 426,334 
             C 424,342 416,346 408,344 
             C 350,328 296,334 256,358 Z" 
          fill="url(#hlParchmentRight)" />

    <!-- Right Page Subtle Line Rulings -->
    <path d="M 280,258 C 316,242 358,238 400,252" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />
    <path d="M 280,280 C 314,264 356,260 396,274" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />
    <path d="M 280,302 C 312,286 354,282 392,296" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />
    <path d="M 280,324 C 310,308 352,304 388,318" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />

    <!-- Center Fold Crease & Bookmark Ribbon (Book Spine) -->
    <path d="M 254,234 L 258,234 L 258,360 L 254,360 Z" fill="#047857" />
    <line x1="256" y1="234" x2="256" y2="360" stroke="#064e3b" stroke-width="1.5" />

    <!-- Silk Bookmark Ribbon extending downward -->
    <path d="M 253,358 L 259,358 L 261,392 L 256,386 L 251,392 Z" fill="#10b981" />

    <!-- C. The Classical Flame of Enlightenment & Wisdom (ঐতিহ্যবাহী প্রজ্ঞার আলোকবর্তিকা) -->
    <!-- Warm Ambient Light Glow -->
    <circle cx="256" cy="150" r="56" fill="#10b981" opacity="0.2" />

    <!-- Flame Base / Torch Mount -->
    <path d="M 248,228 
             C 248,222 264,222 264,228 
             L 262,234 
             L 250,234 Z" 
          fill="#34d399" />

    <!-- Outer Flame Body (Dignified Classical Knowledge Flame) -->
    <path d="M 256,76 
             C 272,118 284,154 278,186 
             C 274,204 266,218 256,226 
             C 246,218 238,204 234,186 
             C 228,154 240,118 256,76 Z" 
          fill="url(#hlTorchFlame)" />

    <!-- Inner Core Flame (Luminous White Center) -->
    <path d="M 256,108 
             C 264,136 270,162 266,182 
             C 264,194 260,204 256,210 
             C 252,204 248,194 246,182 
             C 242,162 248,136 256,108 Z" 
          fill="#ffffff" opacity="0.9" />

    <!-- Pure Radiance Spark at the Peak of Knowledge -->
    <circle cx="256" cy="74" r="3.5" fill="#ffffff" />
  </g>
</svg>`;

fs.writeFileSync('public/assets/branding/test_realistic_logo.svg', realisticSvg);
execSync('rsvg-convert -w 512 -h 512 public/assets/branding/test_realistic_logo.svg -o public/assets/branding/test_realistic_logo.png');
console.log('Realistic Education logo PNG generated successfully.');
