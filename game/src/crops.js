// crops.js — crop definitions + 4-stage procedural sprites per crop.
// Stage vocabulary (A1): 0 seed = wet soil only, no plant; 1 sprout; 2 growing;
// 3 flowering (colour appears); 4 ripe = TWICE as tall + fruit visible +
// subtle bounce. Every sprite gets a 1 px dark outline (300 px legibility).
// Withered = brown/gray, drooped. Each crop has its own silhouette + colour
// so stages stay recognisable at thumbnail size.
import { CROP_BY_ID } from './config.js';

const OUTLINE = '#241a10';

// Stage from age: 0 = seed, 1 = sprout, 2 = growing, 3 = flowering, 4 = ripe.
export function stageOf(crop, age) {
  if (age <= 0) return 0;
  if (age >= crop.days) return 4;
  const f = age / crop.days;
  if (f < 0.34) return 1;
  if (f < 0.67) return 2;
  return 3;
}

export function isRipe(crop, age) {
  return age >= crop.days;
}

// Draw one plant centred at (cx, baseY) on ctx. h = plant height budget.
// time is a ms clock for the ripe bounce; phaseId tints night glow crops.
export function drawPlant(ctx, cropId, stage, cx, baseY, h, time, phaseId, bloomed) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || stage === 0) return;
  const col = crop.color;
  const fruit = crop.fruit;
  const bounce = stage === 4 ? Math.sin(time / 300 + cx) * 2 : 0;
  const top = baseY - h - bounce;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = col;

  if (stage === 1) {
    // Sprout: two small leaves.
    leaf(ctx, cx - 7, baseY - 8, -0.6, 9, col);
    leaf(ctx, cx + 7, baseY - 8, 0.6, 9, col);
    stem(ctx, cx, baseY, baseY - 12, col);
  } else if (stage === 2) {
    // Growing: stem + 3 leaves.
    stem(ctx, cx, baseY, top + h * 0.35, col);
    leaf(ctx, cx - 11, baseY - h * 0.45, -0.7, 13, col);
    leaf(ctx, cx + 11, baseY - h * 0.45, 0.7, 13, col);
    leaf(ctx, cx, baseY - h * 0.6, 0, 11, col);
  } else if (stage === 3) {
    // Flowering: taller stem, leaves, coloured buds.
    stem(ctx, cx, baseY, top + h * 0.2, col);
    leaf(ctx, cx - 14, baseY - h * 0.4, -0.7, 16, col);
    leaf(ctx, cx + 14, baseY - h * 0.4, 0.7, 16, col);
    bud(ctx, cx - 8, top + h * 0.28, 5, fruit);
    bud(ctx, cx + 8, top + h * 0.28, 5, fruit);
    bud(ctx, cx, top + h * 0.14, 6, fruit);
  } else {
    // Ripe: tallest, fruit clusters, glow halo for glow crops, golden
    // aura when bloomed at golden hour.
    if (bloomed) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time / 200);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(cx, baseY - h * 0.55, h * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (crop.glow) {
      ctx.save();
      ctx.globalAlpha = phaseId === 'night' ? 0.5 : 0.22;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, baseY - h * 0.55, h * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    stem(ctx, cx, baseY, top + h * 0.12, col);
    leaf(ctx, cx - 17, baseY - h * 0.35, -0.7, 19, col);
    leaf(ctx, cx + 17, baseY - h * 0.35, 0.7, 19, col);
    fruitCluster(ctx, cx, top + h * 0.22, h, fruit, cropId);
  }
  ctx.restore();
}

function stem(ctx, x, y0, y1, col) {
  ctx.strokeStyle = '#3f7a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1;
}

function leaf(ctx, x, y, tilt, len, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.55, len * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function bud(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function fruitCluster(ctx, cx, cy, h, col, cropId) {
  // Distinct fruit per crop family so ripe beds read at a glance.
  ctx.fillStyle = col;
  const r = Math.max(5, h * 0.09);
  if (cropId === 'glowberry' || cropId === 'moonmelon') {
    // Round glowing berries / melon: a big round + two small.
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx - r * 1.4, cy + r, r * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r * 1.4, cy + r, r * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cropId === 'sunroot' || cropId === 'goldcorn') {
    // Sun / corn: a sun disc with rays, or a cob.
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 1.5, cy + Math.sin(a) * r * 1.5);
      ctx.lineTo(cx + Math.cos(a) * r * 2.1, cy + Math.sin(a) * r * 2.1);
      ctx.stroke();
    }
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1;
  } else if (cropId === 'emberpepper') {
    // Peppers: two tapered pods.
    pepper(ctx, cx - r * 0.7, cy, r, col);
    pepper(ctx, cx + r * 0.7, cy + r * 0.4, r * 0.9, col);
  } else {
    // Beans / lettuce / turnip: a cluster of three round fruits.
    ctx.beginPath(); ctx.arc(cx - r, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.9, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function pepper(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r, y, x, y + r * 1.4);
  ctx.quadraticCurveTo(x - r, y, x, y - r);
  ctx.fill();
  ctx.stroke();
}

// Withered plant: brown/gray, drooped — neglect made visible (A1).
export function drawWithered(ctx, cx, baseY, h) {
  ctx.save();
  ctx.strokeStyle = '#6b6259';
  ctx.fillStyle = '#7a6f5d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 6, baseY - h * 0.4, cx - 14, baseY - h * 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 5, baseY - h * 0.35, cx + 12, baseY - h * 0.45);
  ctx.stroke();
  ctx.restore();
}
