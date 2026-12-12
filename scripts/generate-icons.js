#!/usr/bin/env node
/**
 * Generate all icon variants from a single source logo.
 *
 * Reads:   assets/adaptive-icon.png   (source — may be RGB w/ no alpha)
 *
 * Writes:
 *   assets/logo-transparent.png            Cleaned source — background removed,
 *                                          full original resolution. Inspect this
 *                                          file in any viewer to verify the bg
 *                                          removal worked. All downstream icons
 *                                          are derived from this.
 *   assets/icon.png                        1024×1024 full-bleed for iOS
 *   assets/adaptive-icon.png               1024×1024 logo at 70% safe zone
 *   assets/adaptive-icon-monochrome.png    1024×1024 white silhouette on transparent
 *   assets/adaptive-icon-monochrome-preview.png  1024×1024 silhouette on dark
 *                                          background so the logo is visible
 *                                          in any image viewer (NOT shipped —
 *                                          just for visual verification)
 *   assets/splash-icon.png                 1024×1024 logo at 50%
 *   assets/favicon.png                     64×64
 *
 * Background removal: the source PNG may be RGB only. We sample the top-left
 * corner pixel as the background reference and derive a per-pixel alpha from
 * Euclidean RGB distance to that color. Anti-aliased edges via a soft band.
 *
 * Run:  node scripts/generate-icons.js
 */

const path = require('path');
const sharp = require('sharp');

const SRC = path.resolve(__dirname, '..', 'assets', 'adaptive-icon.png');
const ASSETS = path.resolve(__dirname, '..', 'assets');

const ICON_SIZE = 1024;
const SAFE_FRACTION = 0.7;

// Color-distance thresholds (Euclidean RGB).
//   <= SOFT_MIN  -> alpha 0   (background)
//   >= SOFT_MAX  -> alpha 255 (logo)
//   between      -> linear ramp (anti-aliased edges)
const SOFT_MIN = 18;
const SOFT_MAX = 55;

const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * Strip the background from the source. Returns a raw RGBA buffer at the
 * source's native resolution with alpha=0 wherever the source matches the
 * top-left corner color, alpha=255 wherever it's far from that color, and
 * a smooth ramp at the edges.
 */
async function removeBackground() {
  const meta = await sharp(SRC).metadata();
  const { width, height } = meta;
  if (!width || !height) throw new Error(`Could not read ${SRC}`);

  const rgba = await sharp(SRC).ensureAlpha().raw().toBuffer();
  const total = width * height;

  const bgR = rgba[0];
  const bgG = rgba[1];
  const bgB = rgba[2];

  const out = Buffer.alloc(total * 4);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];

    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);

    let alpha;
    if (dist <= SOFT_MIN) alpha = 0;
    else if (dist >= SOFT_MAX) alpha = 255;
    else alpha = Math.round(((dist - SOFT_MIN) / (SOFT_MAX - SOFT_MIN)) * 255);

    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = b;
    out[o + 3] = alpha;
  }

  return { buffer: out, width, height, bg: { r: bgR, g: bgG, b: bgB } };
}

async function main() {
  console.log(`source: ${SRC}`);
  const cleaned = await removeBackground();
  console.log(
    `        ${cleaned.width}×${cleaned.height}, ` +
      `bg sampled = rgb(${cleaned.bg.r},${cleaned.bg.g},${cleaned.bg.b})`,
  );

  // ── Step 1: save the cleaned source as a standalone file ──────────────
  // This is the canonical "logo on transparent" image. Everything below is
  // derived from it. Inspect it directly to verify background removal.
  await sharp(cleaned.buffer, {
    raw: { width: cleaned.width, height: cleaned.height, channels: 4 },
  })
    .png()
    .toFile(path.join(ASSETS, 'logo-transparent.png'));
  console.log(`wrote logo-transparent.png            ${cleaned.width}×${cleaned.height} (bg removed)`);

  const cleanedAt = (size) =>
    sharp(cleaned.buffer, {
      raw: { width: cleaned.width, height: cleaned.height, channels: 4 },
    }).resize(size, size, { fit: 'contain', background: TRANSPARENT });

  // Build a silhouette from the cleaned source: keep alpha, replace RGB with white.
  const total = cleaned.width * cleaned.height;
  const silhouetteRaw = Buffer.alloc(total * 4);
  for (let i = 0; i < total; i++) {
    silhouetteRaw[i * 4] = 255;
    silhouetteRaw[i * 4 + 1] = 255;
    silhouetteRaw[i * 4 + 2] = 255;
    silhouetteRaw[i * 4 + 3] = cleaned.buffer[i * 4 + 3];
  }
  const silhouetteAt = (size) =>
    sharp(silhouetteRaw, {
      raw: { width: cleaned.width, height: cleaned.height, channels: 4 },
    }).resize(size, size, { fit: 'contain', background: TRANSPARENT });

  // Helper to pad a buffer onto a transparent ICON_SIZE square.
  async function frameOnTransparent(innerBuf) {
    return sharp({
      create: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        channels: 4,
        background: TRANSPARENT,
      },
    })
      .composite([{ input: innerBuf, gravity: 'center' }])
      .png()
      .toBuffer();
  }

  const inner = Math.round(ICON_SIZE * SAFE_FRACTION);

  // ── icon.png — full-bleed iOS / fallback ──────────────────────────────
  await sharp(SRC)
    .resize(ICON_SIZE, ICON_SIZE, { fit: 'cover', position: 'center' })
    .png()
    .toFile(path.join(ASSETS, 'icon.png'));
  console.log('wrote icon.png                        1024×1024 full-bleed');

  // ── adaptive-icon.png — colored logo on transparent, in safe zone ────
  const adaptInner = await cleanedAt(inner).png().toBuffer();
  await sharp(await frameOnTransparent(adaptInner))
    .png()
    .toFile(path.join(ASSETS, 'adaptive-icon.png'));
  console.log(
    `wrote adaptive-icon.png               1024×1024 logo @ ${Math.round(SAFE_FRACTION * 100)}% safe zone`,
  );

  // ── adaptive-icon-monochrome.png — white silhouette on transparent ──
  const monoInner = await silhouetteAt(inner).png().toBuffer();
  await sharp(await frameOnTransparent(monoInner))
    .png()
    .toFile(path.join(ASSETS, 'adaptive-icon-monochrome.png'));
  console.log('wrote adaptive-icon-monochrome.png    1024×1024 white silhouette on transparent');

  // ── preview — silhouette composited on a dark slate so you can SEE it ──
  await sharp({
    create: {
      width: ICON_SIZE,
      height: ICON_SIZE,
      channels: 4,
      background: { r: 30, g: 30, b: 40, alpha: 255 },
    },
  })
    .composite([{ input: await frameOnTransparent(monoInner), gravity: 'center' }])
    .png()
    .toFile(path.join(ASSETS, 'adaptive-icon-monochrome-preview.png'));
  console.log('wrote adaptive-icon-monochrome-preview.png   (open this to verify the silhouette)');

  // ── splash-icon.png — logo at 50% with padding ────────────────────────
  const splashInner = Math.round(ICON_SIZE * 0.5);
  const splashLogo = await cleanedAt(splashInner).png().toBuffer();
  await sharp(await frameOnTransparent(splashLogo))
    .png()
    .toFile(path.join(ASSETS, 'splash-icon.png'));
  console.log('wrote splash-icon.png                 1024×1024 logo @ 50%');

  // ── favicon.png ────────────────────────────────────────────────────────
  await sharp(SRC).resize(64, 64, { fit: 'cover' }).png().toFile(path.join(ASSETS, 'favicon.png'));
  console.log('wrote favicon.png                     64×64');

  console.log(
    '\nDone. Open assets/logo-transparent.png to verify the bg removal,' +
      '\nand assets/adaptive-icon-monochrome-preview.png to see the silhouette' +
      '\non a dark background (the deliverable .png is white-on-transparent and' +
      "\nappears blank in viewers with white backgrounds — that's intended).",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
