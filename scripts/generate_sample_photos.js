import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('public', 'sample-photos');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const garbaPhotos = [
  { id: 'garba_01', title: 'Grand Aarti Circle', tag: 'CIRC-01', colors: ['#4A0E4E', '#B71C1C', '#FF8F00'], icon: '🪔' },
  { id: 'garba_02', title: 'Dandiya Raas Duo', tag: 'DANDIYA-12', colors: ['#1A237E', '#880E4F', '#FFD54F'], icon: '✨' },
  { id: 'garba_03', title: 'Synchronized Sticks Action', tag: 'DANDIYA-15', colors: ['#004D40', '#00796B', '#FFB300'], icon: '🥁' },
  { id: 'garba_04', title: 'Live Dhol & Stage Percussion', tag: 'STAGE-03', colors: ['#311B92', '#512DA8', '#FF6F00'], icon: '🎶' },
  { id: 'garba_05', title: 'Festival Arena Aerial Swirl', tag: 'CROWD-08', colors: ['#880E4F', '#C2185B', '#FFA000'], icon: '🎆' },
  { id: 'garba_06', title: 'Traditional Chaniya Choli Twirl', tag: 'TWIRL-22', colors: ['#BF360C', '#E64A19', '#FFD700'], icon: '💃' },
];

const marathonPhotos = [
  { id: 'marathon_01', title: 'Cubbon Park Dawn Stride', tag: 'BIB-1042', colors: ['#0D47A1', '#00838F', '#00E676'], icon: '🏃' },
  { id: 'marathon_02', title: 'MG Road Lead Pack Breakaway', tag: 'BIB-2189', colors: ['#1B5E20', '#33691E', '#76FF03'], icon: '⚡' },
  { id: 'marathon_03', title: 'Hydration Station Quick Splash', tag: 'BIB-1042', colors: ['#006064', '#0097A7', '#00B0FF'], icon: '💧' },
  { id: 'marathon_04', title: 'Vidhana Soudha Majestic Flyby', tag: 'BIB-3301', colors: ['#263238', '#37474F', '#FF9100'], icon: '🏛️' },
  { id: 'marathon_05', title: 'Finish Line Ribbon Breakthrough', tag: 'FINISH-LINE', colors: ['#B71C1C', '#D50000', '#FFD600'], icon: '🏁' },
  { id: 'marathon_06', title: 'Elite Top 3 Champions Podium', tag: 'PODIUM-TOP3', colors: ['#3E2723', '#4E342E', '#FFAB00'], icon: '🏆' },
];

function createPreviewSvg(item, category) {
  const [c1, c2, c3] = item.colors;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="60%" stop-color="${c2}" />
      <stop offset="100%" stop-color="${c3}" />
    </linearGradient>
    <pattern id="wmPattern" width="240" height="120" patternTransform="rotate(-25 0 0)" patternUnits="userSpaceOnUse">
      <text x="10" y="40" fill="rgba(255,255,255,0.18)" font-family="Arial, sans-serif" font-weight="900" font-size="16" letter-spacing="2">KWIKFRAME</text>
      <text x="20" y="80" fill="rgba(255,255,255,0.12)" font-family="Arial, sans-serif" font-weight="bold" font-size="12" letter-spacing="1">PREVIEW • UNPAID</text>
    </pattern>
    <radialGradient id="glow" cx="50%" cy="40%" r="45%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.25)" />
      <stop offset="100%" stop-color="rgba(0,0,0,0.5)" />
    </radialGradient>
  </defs>

  <!-- Background -->
  <rect width="800" height="600" fill="url(#bgGrad)" />
  <rect width="800" height="600" fill="url(#glow)" />

  <!-- Geometric Decorative Backdrop Elements -->
  <g opacity="0.15" stroke="#FFFFFF" stroke-width="2" fill="none">
    <circle cx="400" cy="270" r="180" />
    <circle cx="400" cy="270" r="130" stroke-dasharray="8 8" />
    <circle cx="400" cy="270" r="80" />
    <polygon points="400,100 550,350 250,350" />
    <polygon points="400,440 250,190 550,190" />
  </g>

  <!-- Main Center Icon Graphic -->
  <circle cx="400" cy="260" r="70" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.3)" stroke-width="3" />
  <text x="400" y="280" font-size="54" text-anchor="middle">${item.icon}</text>

  <!-- Title & Tag Overlay -->
  <rect x="50" y="480" width="700" height="85" rx="16" fill="rgba(0, 0, 0, 0.65)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" />
  <text x="80" y="520" fill="#FFFFFF" font-family="Segoe UI, Roboto, sans-serif" font-size="24" font-weight="700">${item.title}</text>
  <text x="80" y="546" fill="#CBD5E1" font-family="Segoe UI, Roboto, sans-serif" font-size="14">${category} • Tag/Bib: <tspan fill="#F59E0B" font-weight="700">${item.tag}</tspan></text>

  <!-- Watermark Grid Pattern -->
  <rect width="800" height="600" fill="url(#wmPattern)" pointer-events="none" />

  <!-- Diagonal Watermark Banner -->
  <g transform="rotate(-30 400 300)">
    <rect x="-100" y="270" width="1000" height="60" fill="rgba(239, 68, 68, 0.45)" />
    <text x="400" y="310" fill="#FFFFFF" font-family="Segoe UI, Roboto, sans-serif" font-size="20" font-weight="800" letter-spacing="4" text-anchor="middle">
      🔒 PREVIEW ONLY • DIRECT UPI TO UNLOCK
    </text>
  </g>

  <!-- Watermark Badge Top Right -->
  <rect x="590" y="30" width="180" height="38" rx="8" fill="rgba(0,0,0,0.7)" stroke="#EF4444" stroke-width="1.5" />
  <text x="680" y="54" fill="#FCA5A5" font-family="Segoe UI, Roboto, sans-serif" font-size="13" font-weight="700" text-anchor="middle">LOCKED PREVIEW</text>
</svg>`;
}

function createHighresSvg(item, category) {
  const [c1, c2, c3] = item.colors;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" width="1600" height="1200">
  <defs>
    <linearGradient id="hrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="50%" stop-color="${c2}" />
      <stop offset="100%" stop-color="${c3}" />
    </linearGradient>
    <radialGradient id="hrGlow" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.35)" />
      <stop offset="60%" stop-color="rgba(255,255,255,0.05)" />
      <stop offset="100%" stop-color="rgba(0,0,0,0.6)" />
    </radialGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000000" flood-opacity="0.6"/>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="1600" height="1200" fill="url(#hrGrad)" />
  <rect width="1600" height="1200" fill="url(#hrGlow)" />

  <!-- Intricate Vector Patterns (High Quality Render) -->
  <g opacity="0.25" stroke="#FFFFFF" stroke-width="3" fill="none">
    <circle cx="800" cy="540" r="380" />
    <circle cx="800" cy="540" r="300" stroke-dasharray="16 16" />
    <circle cx="800" cy="540" r="220" />
    <circle cx="800" cy="540" r="140" stroke-dasharray="8 8" />
    <polygon points="800,160 1120,700 480,700" stroke-width="4" />
    <polygon points="800,920 480,380 1120,380" stroke-width="4" />
  </g>

  <!-- Hero Centerpiece Graphic -->
  <circle cx="800" cy="520" r="140" fill="rgba(255,255,255,0.15)" stroke="#FFFFFF" stroke-width="5" filter="url(#shadow)" />
  <text x="800" y="565" font-size="110" text-anchor="middle">${item.icon}</text>

  <!-- Unlocked Master Banner -->
  <rect x="100" y="960" width="1400" height="160" rx="24" fill="rgba(15, 23, 42, 0.85)" stroke="rgba(255,255,255,0.3)" stroke-width="2" filter="url(#shadow)" />
  <text x="160" y="1030" fill="#FFFFFF" font-family="Segoe UI, Roboto, sans-serif" font-size="44" font-weight="800">${item.title}</text>
  <text x="160" y="1080" fill="#94A3B8" font-family="Segoe UI, Roboto, sans-serif" font-size="24">
    ${category} • Index Tag: <tspan fill="#38BDF8" font-weight="700">${item.tag}</tspan> • <tspan fill="#4ADE80" font-weight="700">HIGH-RESOLUTION ORIGINAL UNLOCKED</tspan>
  </text>

  <!-- Camera & EXIF Metadata Badge -->
  <g transform="translate(100, 80)">
    <rect width="520" height="64" rx="12" fill="rgba(0,0,0,0.6)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" />
    <text x="24" y="40" fill="#F8FAFC" font-family="Consolas, monospace" font-size="20">📷 SONY A7R V • 85mm f/1.4 • 1/1250s</text>
  </g>

  <!-- Official Celebrare Unlocked Seal -->
  <g transform="translate(1120, 80)">
    <rect width="380" height="64" rx="12" fill="rgba(16, 185, 129, 0.9)" filter="url(#shadow)" />
    <text x="190" y="42" fill="#FFFFFF" font-family="Segoe UI, Roboto, sans-serif" font-size="20" font-weight="800" text-anchor="middle">
      ✓ VERIFIED ORIGINAL
    </text>
  </g>
</svg>`;
}

for (const p of garbaPhotos) {
  fs.writeFileSync(path.join(outDir, `${p.id}_preview.svg`), createPreviewSvg(p, 'Navratri Garba Night 1'), 'utf-8');
  fs.writeFileSync(path.join(outDir, `${p.id}_highres.svg`), createHighresSvg(p, 'Navratri Garba Night 1'), 'utf-8');
}

for (const p of marathonPhotos) {
  fs.writeFileSync(path.join(outDir, `${p.id}_preview.svg`), createPreviewSvg(p, 'Bengaluru 10K Marathon'), 'utf-8');
  fs.writeFileSync(path.join(outDir, `${p.id}_highres.svg`), createHighresSvg(p, 'Bengaluru 10K Marathon'), 'utf-8');
}

console.log('Successfully generated 24 sample SVG photo assets.');
