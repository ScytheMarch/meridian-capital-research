#!/usr/bin/env node
/**
 * Build the brand-asset bundle from `public/icon.svg`:
 *   - public/favicon.ico              (32×32 PNG inside ICO container)
 *   - public/apple-touch-icon.png     (180×180)
 *   - public/og-image.png             (1200×630 social preview)
 *
 * Usage:  node scripts/build-brand-assets.mjs
 *
 * Idempotent — safe to re-run any time the SVG changes.
 */

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const PUBLIC = join(ROOT, "public");

// Brand palette (kept in sync with src/app/globals.css).
const BRAND_BLUE = "#5c7cfa";
const BRAND_GOLD = "#c8a951";
const SURFACE_950 = "#0d1117";
const SURFACE_500 = "#94a3b8";

/** Read the source icon SVG. */
async function loadIconSvg() {
  return readFile(join(PUBLIC, "icon.svg"));
}

/**
 * Write a minimal ICO file containing a single embedded PNG.
 *
 * ICO format:
 *   6-byte ICONDIR header  + 16-byte ICONDIRENTRY  + PNG bytes
 * Modern browsers accept PNG-in-ICO; we don't need the legacy DIB encoding.
 */
async function writeIco(outPath, pngBuffer, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);             // reserved
  header.writeUInt16LE(1, 2);             // type 1 = ICO
  header.writeUInt16LE(1, 4);             // image count

  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0); // width  (0 means 256)
  entry.writeUInt8(size === 256 ? 0 : size, 1); // height (0 means 256)
  entry.writeUInt8(0, 2);                       // palette colors
  entry.writeUInt8(0, 3);                       // reserved
  entry.writeUInt16LE(1, 4);                    // planes
  entry.writeUInt16LE(32, 6);                   // bitCount
  entry.writeUInt32LE(pngBuffer.length, 8);     // image data size
  entry.writeUInt32LE(22, 12);                  // image data offset (6 + 16)

  await writeFile(outPath, Buffer.concat([header, entry, pngBuffer]));
}

/** 32×32 favicon.ico (PNG-in-ICO). */
async function buildFavicon(svg) {
  const png = await sharp(svg, { density: 384 })
    .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await writeIco(join(PUBLIC, "favicon.ico"), png, 32);
  console.log("✓ public/favicon.ico");
}

/** 180×180 apple-touch-icon.png. */
async function buildAppleTouchIcon(svg) {
  await sharp(svg, { density: 720 })
    .resize(180, 180, {
      fit: "contain",
      background: { r: 13, g: 17, b: 23, alpha: 1 }, // surface-950 (Safari ignores transparency)
    })
    .png()
    .toFile(join(PUBLIC, "apple-touch-icon.png"));
  console.log("✓ public/apple-touch-icon.png");
}

/**
 * 1200×630 OG preview. Composed in SVG so we can hand-typeset the text;
 * sharp rasterises the whole thing in one shot.
 *
 *  Layout:
 *  ┌────────────────────────────────────────────────┐
 *  │  ▮▮▮  MERIDIAN ﹒ CAPITAL  RESEARCH            │
 *  │                                                │
 *  │  Precision Analytics. Informed Conviction.     │
 *  │                                                │
 *  │  Live financial analytics across equities,     │
 *  │  fixed income, valuation, and risk.            │
 *  └────────────────────────────────────────────────┘
 */
function buildOgSvg() {
  const W = 1200;
  const H = 630;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
  <!-- Background gradient -->
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%"   stop-color="#0d1117"/>
      <stop offset="60%"  stop-color="#0a0d12"/>
      <stop offset="100%" stop-color="#10141c"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="20%" r="60%">
      <stop offset="0%"   stop-color="${BRAND_BLUE}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${BRAND_BLUE}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>

  <!-- Faint grid (subtle "data" texture) -->
  <g stroke="${BRAND_BLUE}" stroke-opacity="0.06">
    ${Array.from({ length: 12 }, (_, i) => {
      const y = 60 + i * 50;
      return `<line x1="60" y1="${y}" x2="${W - 60}" y2="${y}"/>`;
    }).join("\n    ")}
  </g>

  <!-- Logo mark — three ascending bars + gold tip -->
  <g transform="translate(80, 80)">
    <rect width="120" height="120" rx="26" ry="26" fill="${SURFACE_950}" stroke="${BRAND_BLUE}" stroke-opacity="0.25" stroke-width="1.5"/>
    <g stroke="${BRAND_BLUE}" stroke-width="11" stroke-linecap="round" fill="none">
      <line x1="34" y1="86" x2="34" y2="74"/>
      <line x1="60" y1="86" x2="60" y2="60"/>
      <line x1="86" y1="86" x2="86" y2="40"/>
    </g>
    <line x1="86" y1="40" x2="86" y2="32" stroke="${BRAND_GOLD}" stroke-width="11" stroke-linecap="round"/>
    <line x1="24" y1="94" x2="96" y2="94" stroke="${BRAND_BLUE}" stroke-opacity="0.55" stroke-width="3.5" stroke-linecap="round"/>
  </g>

  <!-- Wordmark + tagline (system-default font keeps SVG dependency-free) -->
  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif">
    <text x="240" y="135" font-size="58" font-weight="800" letter-spacing="-1" fill="#ffffff">
      <tspan fill="${BRAND_BLUE}">MERIDIAN</tspan>
      <tspan fill="${BRAND_GOLD}" dx="14">CAP</tspan>
    </text>
    <text x="242" y="180" font-size="24" font-weight="500" letter-spacing="2.5" fill="${SURFACE_500}">
      CAPITAL RESEARCH
    </text>
  </g>

  <!-- Headline -->
  <text x="80" y="340" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="64" font-weight="700" letter-spacing="-1.5" fill="#e6edf3">
    Precision analytics.
  </text>
  <text x="80" y="412" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="64" font-weight="700" letter-spacing="-1.5" fill="${BRAND_BLUE}">
    Informed conviction.
  </text>

  <!-- Subline -->
  <text x="80" y="490" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="28" font-weight="400" fill="${SURFACE_500}">
    Live equity, fixed-income, valuation, and risk analytics.
  </text>

  <!-- Footer chip strip -->
  <g transform="translate(80, ${H - 90})" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="20" font-weight="600" letter-spacing="2">
    ${["EQUITY", "FIXED INCOME", "OPTIONS", "RISK", "MACRO"]
      .map((label, i) => {
        const x = i * 200;
        const w = label.length * 13 + 28;
        return `<g transform="translate(${x}, 0)">
          <rect x="0" y="0" width="${w}" height="40" rx="8" ry="8" fill="${BRAND_BLUE}" fill-opacity="0.08" stroke="${BRAND_BLUE}" stroke-opacity="0.25" stroke-width="1"/>
          <text x="14" y="27" fill="${BRAND_BLUE}">${label}</text>
        </g>`;
      })
      .join("\n    ")}
  </g>
</svg>`;
}

async function buildOgImage() {
  const svg = Buffer.from(buildOgSvg(), "utf8");
  await sharp(svg, { density: 144 })
    .resize(1200, 630, { fit: "fill" })
    .png()
    .toFile(join(PUBLIC, "og-image.png"));
  console.log("✓ public/og-image.png");
}

async function main() {
  const svg = await loadIconSvg();
  await buildFavicon(svg);
  await buildAppleTouchIcon(svg);
  await buildOgImage();
}

main().catch((err) => {
  console.error("[brand-assets] build failed:", err);
  process.exit(1);
});
