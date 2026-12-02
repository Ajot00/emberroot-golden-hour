// config.js — EMBERROOT R3: Golden Hour Garden.
// All tuning in one place: crops, prices, seasons, weather, layout, seed.
// Fixed default seed => same seed + same autopilot inputs = same frames.
export const SEED = 20261202;

export const CANVAS = { w: 1280, h: 720 };

// Layout (canvas 1280x720) — zero dead space by design.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  skyStrip: { x: 0, y: 56, w: 1280, h: 22 },
  beds: { originX: 24, originY: 90, cols: 4, rows: 3, w: 196, h: 148, gapX: 12, gapY: 12 },
  panel: { x: 860, y: 90, w: 396, h: 468 },
  deck: { x: 0, y: 570, w: 1280, h: 142 },
};

// Day phases — phase advances every 4 actions; Golden Hour is the bloom window.
// (4, not 6: a quiet full-garden day still has ~8 useful actions, so Golden
// Hour stays reachable — at 6/action the garden stalled below it for days.)
export const PHASES = [
  { id: 'dawn', name: 'DAWN', actions: 0 },
  { id: 'noon', name: 'NOON', actions: 4 },
  { id: 'golden', name: 'GOLDEN HOUR', actions: 8 },
  { id: 'night', name: 'NIGHT', actions: 12 },
];

export const SEASONS = [
  { id: 'spring', name: 'SPRING', icon: '🌱', days: [1, 7] },
  { id: 'summer', name: 'SUMMER', icon: '☀️', days: [8, 14] },
  { id: 'autumn', name: 'AUTUMN', icon: '🍂', days: [15, 21] },
  { id: 'winter', name: 'WINTER', icon: '❄️', days: [22, 28] },
];

export const YEAR_DAYS = 28;
export const BED_COUNT = 12;

// Water economy — sized for 12 beds so a diligent player never mass-withers.
// Barrel is the binding constraint: 30 capacity, +8/night, +10 rain covers
// a full 12-bed watering round (12 pours) through a dry summer week.
export const WATER = {
  canMax: 12,          // pours per full can
  pourAmount: 45,      // moisture added per watering
  barrelMax: 30,       // barrel capacity
  barrelNightRefill: 12, // a full can per night: 12 beds x 1 pour, sustained
  barrelRainRefill: 10,
  drainSun: 20,
  drainHeat: 35,
  rainGain: 30,
  growthMinMoisture: 25,
};

// Crops: 8, distinct schedules. sell ≈ 2x seed. bonus = season multiplier.
export const CROPS = [
  { id: 'sproutbean', name: 'Sproutbean', days: 1, season: 'spring', bonus: 2, seed: 2, sell: 4, wateringsPerStage: 1, color: '#7ed957', fruit: '#a8e063' },
  { id: 'rainlettuce', name: 'Rainlettuce', days: 1, season: 'spring', bonus: 0, seed: 3, sell: 6, wateringsPerStage: 1, color: '#5ec8a0', fruit: '#8fe3c0', rainFree: true },
  { id: 'sunroot', name: 'Sunroot', days: 2, season: 'summer', bonus: 2, seed: 4, sell: 8, wateringsPerStage: 1, color: '#f2b705', fruit: '#ffd94d' },
  { id: 'glowberry', name: 'Glowberry', days: 2, season: 'autumn', bonus: 2, seed: 6, sell: 13, wateringsPerStage: 1, color: '#b388ff', fruit: '#d9b8ff', regrow: 3, glow: true },
  { id: 'moonmelon', name: 'Moonmelon', days: 3, season: 'summer', bonus: 0, seed: 9, sell: 19, wateringsPerStage: 1, color: '#8ecae6', fruit: '#bde0fe', nightOnly: true, glow: true },
  { id: 'goldcorn', name: 'Goldcorn', days: 3, season: 'summer', bonus: 2, seed: 8, sell: 16, wateringsPerStage: 1, color: '#e8a020', fruit: '#ffc53d' },
  { id: 'frostturnip', name: 'Frostturnip', days: 3, season: 'winter', bonus: 0, seed: 8, sell: 17, wateringsPerStage: 1, color: '#dfe9f5', fruit: '#ffffff', winterOnly: true },
  { id: 'emberpepper', name: 'Emberpepper', days: 4, season: 'summer', bonus: 3, seed: 12, sell: 25, wateringsPerStage: 2, color: '#e2483d', fruit: '#ff7a59' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Weather per day comes from the seeded RNG: sun / rain / heat.
export const WEATHER = {
  sun: { icon: '☀️', name: 'SUN' },
  rain: { icon: '🌧️', name: 'RAIN' },
  heat: { icon: '🔥', name: 'HEAT' },
};

export const START = {
  coins: 30,
  seeds: { sproutbean: 3, sunroot: 2, glowberry: 1 },
  canPours: 12,
  barrel: 20,
};

// 7 numbered season contracts (on screen, always).
export const CONTRACTS = [
  { n: 1, text: 'Harvest 4 Sproutbean', crop: 'sproutbean', count: 4, beforeDay: 5, reward: 15 },
  { n: 2, text: 'Harvest 6 Sunroot', crop: 'sunroot', count: 6, beforeDay: 9, reward: 25 },
  { n: 3, text: 'Harvest 4 Glowberry', crop: 'glowberry', count: 4, beforeDay: 13, reward: 30 },
  { n: 4, text: 'Harvest 3 Moonmelon', crop: 'moonmelon', count: 3, beforeDay: 17, reward: 40 },
  { n: 5, text: 'Harvest 6 Goldcorn', crop: 'goldcorn', count: 6, beforeDay: 21, reward: 35 },
  { n: 6, text: 'Harvest 4 Emberpepper', crop: 'emberpepper', count: 4, beforeDay: 25, reward: 50 },
  { n: 7, text: 'Harvest 8 of anything', crop: '*', count: 8, beforeDay: 28, reward: 60 },
];

export function seasonOf(day) {
  for (const s of SEASONS) if (day >= s.days[0] && day <= s.days[1]) return s;
  return SEASONS[0];
}

export function seasonBonus(crop, day) {
  const s = seasonOf(day);
  if (crop.season !== s.id) return 1;
  return crop.bonus || 1;
}

export function bedRect(index) {
  const { originX, originY, cols, w, h, gapX, gapY } = LAYOUT.beds;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return { x: originX + col * (w + gapX), y: originY + row * (h + gapY), w, h };
}

export function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
