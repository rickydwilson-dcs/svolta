/**
 * Generate diagonal repeat variants at ~0.45 opacity with brand gradient
 * Usage: node scripts/watermark-options.mjs
 */
import { createCanvas, loadImage } from 'canvas';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

const INPUT = '/Users/rickywilson/Sites/svolta/input/WhatsApp Image 2026-03-13 at 08.31.16.jpeg';
const OUTPUT_DIR = '/Users/rickywilson/Sites/svolta/output/sessions/2026-03-14_watermark-options';

const BRAND = {
  orange: '#F58529',
  pink: '#DD2A7B',
  purple: '#8134AF',
  blue: '#515BD4',
};

async function generateOption(img, name, drawFn) {
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  drawFn(ctx, img.width, img.height);
  const buf = canvas.toBuffer('image/jpeg', { quality: 0.92 });
  const outPath = path.join(OUTPUT_DIR, `${name}.jpg`);
  writeFileSync(outPath, buf);
  console.log(`  ✓ ${name}`);
}

// Diagonal repeat with brand gradient, parameterized
function drawDiagonalGradient(ctx, w, h, { alpha, fontSizePct, spacingMult }) {
  ctx.save();
  const fontSize = Math.min(w, h) * fontSizePct;
  ctx.font = `500 ${fontSize}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Create a horizontal gradient across the full canvas
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, BRAND.orange);
  grad.addColorStop(0.33, BRAND.pink);
  grad.addColorStop(0.66, BRAND.purple);
  grad.addColorStop(1, BRAND.blue);

  ctx.fillStyle = grad;
  ctx.globalAlpha = alpha;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
  ctx.shadowBlur = 3;

  const spacing = fontSize * spacingMult;
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-25 * Math.PI / 180);

  for (let y = -h; y < h * 2; y += spacing) {
    for (let x = -w; x < w * 2; x += spacing) {
      ctx.fillText('svolta', x, y);
    }
  }
  ctx.restore();
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  console.log('Loading input image...');
  const img = await loadImage(INPUT);
  console.log(`  Image: ${img.width}x${img.height}\n`);
  console.log('Generating diagonal repeat + gradient variants...');

  // E-style spacing (tight, ~4x) with gradient at different opacities
  await generateOption(img, 'E_grad_alpha-035', (ctx, w, h) =>
    drawDiagonalGradient(ctx, w, h, { alpha: 0.35, fontSizePct: 0.06, spacingMult: 4 }));

  await generateOption(img, 'E_grad_alpha-040', (ctx, w, h) =>
    drawDiagonalGradient(ctx, w, h, { alpha: 0.40, fontSizePct: 0.06, spacingMult: 4 }));

  await generateOption(img, 'E_grad_alpha-045', (ctx, w, h) =>
    drawDiagonalGradient(ctx, w, h, { alpha: 0.45, fontSizePct: 0.06, spacingMult: 4 }));

  // Slightly larger text, wider spacing for a less dense feel
  await generateOption(img, 'E_grad_alpha-045_sparse', (ctx, w, h) =>
    drawDiagonalGradient(ctx, w, h, { alpha: 0.45, fontSizePct: 0.07, spacingMult: 5 }));

  console.log('\nDone!');
}

main().catch(console.error);
