const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Background Card: Master Deep Midnight Obsidian-Emerald -->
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

    <!-- Top Apex Diamond: Radiant Cyan to Electric Teal -->
    <linearGradient id="hlApexLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#67e8f9" />
      <stop offset="45%" stop-color="#22d3ee" />
      <stop offset="100%" stop-color="#0891b2" />
    </linearGradient>
    <linearGradient id="hlApexRight" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#cffafe" />
      <stop offset="50%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>

    <!-- Left Wing (Codex Facet): Deep Forest to Vivid Emerald -->
    <linearGradient id="hlWingLeftOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="40%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#065f46" />
    </linearGradient>
    <linearGradient id="hlWingLeftInner" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#047857" />
      <stop offset="60%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#34d399" />
    </linearGradient>

    <!-- Right Wing (Codex Facet): Bright Neon Emerald to Mint -->
    <linearGradient id="hlWingRightOuter" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6ee7b7" />
      <stop offset="45%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
    <linearGradient id="hlWingRightInner" x1="100%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#059669" />
      <stop offset="55%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#2dd4bf" />
    </linearGradient>

    <!-- Central Diamond Arrow / Spine -->
    <linearGradient id="hlSpineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="35%" stop-color="#a7f3d0" />
      <stop offset="70%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#064e3b" />
    </linearGradient>

    <!-- Soft Depth Shadows -->
    <filter id="hlDropShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#000000" flood-opacity="0.65" />
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#022c22" flood-opacity="0.4" />
    </filter>

    <!-- Star Glow -->
    <filter id="hlStarGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#34d399" flood-opacity="0.8" />
      <feDropShadow dx="0" dy="0" stdDeviation="14" flood-color="#22d3ee" flood-opacity="0.6" />
    </filter>
  </defs>

  <!-- 1. Master Squircle Obsidian-Emerald Base Container -->
  <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="url(#hlBgGrad)" />
  <rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="none" stroke="url(#hlRimGrad)" stroke-width="4.5" />

  <!-- Inner Ambient Vignette Ring -->
  <rect x="28" y="28" width="456" height="456" rx="112" ry="112" fill="none" stroke="#000000" stroke-width="3" opacity="0.3" />

  <!-- 2. Master Emblem: The Luminary Nexis & Ascending Codex -->
  <g filter="url(#hlDropShadow)">
    <!-- A. TOP APEX DIAMOND PRISM (The Academic Ascension Beacon) -->
    <!-- Left Facet -->
    <polygon points="256,68 184,148 256,206" fill="url(#hlApexLeft)" />
    <!-- Right Facet -->
    <polygon points="256,68 328,148 256,206" fill="url(#hlApexRight)" />
    <!-- Apex Center Crest Bevel Highlight -->
    <line x1="256" y1="68" x2="256" y2="206" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
    <line x1="184" y1="148" x2="256" y2="68" stroke="#e0f2fe" stroke-width="1.5" opacity="0.8" />

    <!-- B. LEFT CODEX WING (Ascending Open Book & Wisdom Flame) -->
    <!-- Outer Wing Facet -->
    <path d="M 176,162 
             L 104,242 
             C 96,252 96,268 104,278 
             L 194,374 
             C 204,384 218,386 230,380 
             L 246,370 
             L 246,288 
             L 194,248 
             L 238,198 Z" 
          fill="url(#hlWingLeftOuter)" />
    <!-- Inner Folded Bevel Facet -->
    <polygon points="246,288 194,248 246,370" fill="url(#hlWingLeftInner)" opacity="0.95" />
    <!-- Wing Top Edge Rim Light -->
    <path d="M 176,162 L 104,242 C 96,252 96,268 104,278 L 194,374" 
          fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />

    <!-- C. RIGHT CODEX WING (Innovation, Growth & Progress) -->
    <!-- Outer Wing Facet -->
    <path d="M 336,162 
             L 408,242 
             C 416,252 416,268 408,278 
             L 318,374 
             C 308,384 294,386 282,380 
             L 266,370 
             L 266,288 
             L 318,248 
             L 274,198 Z" 
          fill="url(#hlWingRightOuter)" />
    <!-- Inner Folded Bevel Facet -->
    <polygon points="266,288 318,248 266,370" fill="url(#hlWingRightInner)" opacity="0.95" />
    <!-- Wing Top Edge Rim Light -->
    <path d="M 336,162 L 408,242 C 416,252 416,268 408,278 L 318,374" 
          fill="none" stroke="#6ee7b7" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />

    <!-- D. CENTRAL SOARING SPINE & DIAMOND CORE (Central Pillar of Knowledge) -->
    <polygon points="256,224 282,286 256,436 230,286" fill="url(#hlSpineGrad)" />
    <polygon points="256,224 282,286 256,436" fill="#10b981" opacity="0.3" />
    <!-- Spine Center Ridge Line -->
    <line x1="256" y1="224" x2="256" y2="436" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85" />

    <!-- E. THE POLARIS NORTH STAR (White Guiding Star of Excellence) -->
    <g filter="url(#hlStarGlow)">
      <!-- 4-Point Brilliant Star -->
      <path d="M 256,212 
               Q 256,256 296,256 
               Q 256,256 256,300 
               Q 256,256 216,256 
               Q 256,256 256,212 Z" 
            fill="#FFFFFF" />
      <!-- Star Center Radiant Core Dot -->
      <circle cx="256" cy="256" r="4.5" fill="#a7f3d0" />
    </g>
  </g>
</svg>`;

fs.writeFileSync('/tmp/test_logo.svg', svg);
execSync('rsvg-convert -w 512 -h 512 /tmp/test_logo.svg -o /tmp/test_logo.png');
console.log('Successfully generated test logo PNG. Size:', fs.statSync('/tmp/test_logo.png').size);
