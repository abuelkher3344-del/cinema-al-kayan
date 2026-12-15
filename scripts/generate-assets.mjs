import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const ROOT = process.cwd();
const PUBLIC_ICONS = path.join(ROOT, 'public', 'icons');
const STORE_ASSETS = path.join(ROOT, 'store_assets');

fs.mkdirSync(PUBLIC_ICONS, { recursive: true });
fs.mkdirSync(STORE_ASSETS, { recursive: true });

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141C2E"/>
      <stop offset="100%" stop-color="#0B0F17"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6C86E"/>
      <stop offset="50%" stop-color="#E5A93C"/>
      <stop offset="100%" stop-color="#A86B14"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="108" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="184" fill="none" stroke="url(#gold)" stroke-width="14" stroke-opacity="0.35"/>
  <circle cx="256" cy="256" r="146" fill="#101726" stroke="url(#gold)" stroke-width="10"/>
  <path d="M214 182 L346 256 L214 330 Z" fill="url(#gold)"/>
  <circle cx="144" cy="144" r="10" fill="#E5A93C"/>
  <circle cx="368" cy="144" r="10" fill="#E5A93C"/>
  <circle cx="144" cy="368" r="10" fill="#E5A93C"/>
  <circle cx="368" cy="368" r="10" fill="#E5A93C"/>
</svg>`;

const featureSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>
    <linearGradient id="fbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#17233B"/>
      <stop offset="55%" stop-color="#0F1522"/>
      <stop offset="100%" stop-color="#090D16"/>
    </linearGradient>
    <linearGradient id="fgold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6C86E"/>
      <stop offset="100%" stop-color="#B7791F"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="500" fill="url(#fbg)"/>
  <circle cx="820" cy="250" r="155" fill="#121A2B" stroke="url(#fgold)" stroke-width="8"/>
  <path d="M775 182 L895 250 L775 318 Z" fill="url(#fgold)"/>
  <rect x="64" y="96" width="230" height="40" rx="20" fill="#E5A93C"/>
  <text x="179" y="123" font-family="Tahoma, Arial, sans-serif" font-size="20" font-weight="bold" fill="#0B0F17" text-anchor="middle">PWA + Android TV</text>
  <text x="64" y="218" font-family="Tahoma, Arial, sans-serif" font-size="66" font-weight="bold" fill="#FFFFFF">Cinema Al-Kayan</text>
  <text x="64" y="278" font-family="Tahoma, Arial, sans-serif" font-size="30" font-weight="bold" fill="#E5A93C">3 Integrated Video Players • Ramadan 2018-2026</text>
  <text x="64" y="334" font-family="Tahoma, Arial, sans-serif" font-size="22" fill="#CBD5E1">Egyptian • Turkish • Indian • Foreign Subtitled • Xtream &amp; M3U</text>
  <rect x="64" y="376" width="520" height="52" rx="14" fill="#1A2234" stroke="#E5A93C" stroke-opacity="0.4"/>
  <text x="324" y="409" font-family="Tahoma, Arial, sans-serif" font-size="20" font-weight="bold" fill="#F8FAFC" text-anchor="middle">HLS Stream  |  Media Player  |  Fast Fallback</text>
</svg>`;

function makeScreenshotSvg(title, subtitle, badges) {
  const badgeNodes = badges
    .map(
      (b, idx) => `
    <rect x="${80 + idx * 285}" y="250" width="260" height="320" rx="22" fill="#161F32" stroke="#E5A93C" stroke-opacity="0.45" stroke-width="2"/>
    <rect x="${100 + idx * 285}" y="272" width="220" height="190" rx="14" fill="#1E2B45"/>
    <circle cx="${210 + idx * 285}" cy="367" r="34" fill="#E5A93C"/>
    <path d="M${200 + idx * 285} 350 L${230 + idx * 285} 367 L${200 + idx * 285} 384 Z" fill="#0B0F17"/>
    <text x="${210 + idx * 285}" y="505" font-family="Tahoma, Arial, sans-serif" font-size="21" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${b}</text>
  `,
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <rect width="1280" height="720" fill="#0B0F17"/>
    <rect x="40" y="36" width="1200" height="648" rx="30" fill="#101726" stroke="#FFFFFF" stroke-opacity="0.1"/>
    <rect x="80" y="76" width="240" height="42" rx="14" fill="#E5A93C"/>
    <text x="200" y="104" font-family="Tahoma, Arial, sans-serif" font-size="20" font-weight="bold" fill="#0B0F17" text-anchor="middle">Cinema Al-Kayan</text>
    <text x="80" y="170" font-family="Tahoma, Arial, sans-serif" font-size="42" font-weight="bold" fill="#FFFFFF">${title}</text>
    <text x="80" y="212" font-family="Tahoma, Arial, sans-serif" font-size="22" fill="#94A3B8">${subtitle}</text>
    ${badgeNodes}
    <text x="640" y="645" font-family="Tahoma, Arial, sans-serif" font-size="20" fill="#E5A93C" text-anchor="middle">TV Remote Ready • Fullscreen • Xtream / M3U • 3 Built-in Players</text>
  </svg>`;
}

function renderPng(svgContent, outPath, width) {
  const resvg = new Resvg(svgContent, {
    fitTo: { mode: 'width', value: width },
  });
  const pngData = resvg.render().asPng();
  fs.writeFileSync(outPath, pngData);
}

fs.writeFileSync(path.join(PUBLIC_ICONS, 'icon.svg'), iconSvg, 'utf8');
renderPng(iconSvg, path.join(PUBLIC_ICONS, 'icon-192.png'), 192);
renderPng(iconSvg, path.join(PUBLIC_ICONS, 'icon-512.png'), 512);
renderPng(iconSvg, path.join(STORE_ASSETS, 'icon-512x512.png'), 512);
renderPng(featureSvg, path.join(STORE_ASSETS, 'feature-graphic-1024x500.png'), 1024);

renderPng(
  makeScreenshotSvg(
    'Cinema Al-Kayan Home &amp; TV Mode',
    'Calm dark interface designed for Smart TV remote, desktop, and mobile',
    ['New 2026 Releases', 'Ramadan Seasons', 'Egyptian Cinema', 'Turkish &amp; Indian'],
  ),
  path.join(STORE_ASSETS, 'screenshot-1-home-tv.png'),
  1280,
);

renderPng(
  makeScreenshotSvg(
    'Egyptian Ramadan Seasons (2018 - 2026)',
    '9 independent yearly tabs with instant genre filtering and full episode lists',
    ['Ramadan 2026', 'Ramadan 2025', 'Ramadan 2024', '2018 - 2023'],
  ),
  path.join(STORE_ASSETS, 'screenshot-2-ramadan-seasons.png'),
  1280,
);

renderPng(
  makeScreenshotSvg(
    '3 Integrated Players + Subscription',
    'Instant switching between HLS, Media File, and Fast Fallback + Xtream/M3U',
    ['Player 1: HLS', 'Player 2: Media', 'Player 3: Fast', 'Xtream / M3U'],
  ),
  path.join(STORE_ASSETS, 'screenshot-3-player-3engines.png'),
  1280,
);

renderPng(
  makeScreenshotSvg(
    'Actors Directory &amp; Series Episodes',
    'Explore every star filmography and play or favorite ordered episodes',
    ['Egyptian Stars', 'Indian Stars', 'Action Stars', 'Ordered Episodes'],
  ),
  path.join(STORE_ASSETS, 'screenshot-4-actors-series.png'),
  1280,
);

console.log('Generated all Cinema Al-Kayan PWA and Google Play store assets.');
