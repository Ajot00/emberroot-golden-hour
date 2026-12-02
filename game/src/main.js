// main.js — game loop, screens, click dispatch, actions, phase engine.
// The EMBER BLOOM lives here: every real action advances the day phase;
// when Golden Hour first arrives, ripe beds watered today in their bonus
// season BLOOM for double value. All actions go through these functions —
// mouse, keyboard and autopilot alike — so screenshots are always real play.
import { SEED, CROPS, CROP_BY_ID, WATER, seasonOf } from './config.js';
import { newState } from './state.js';
import {
  tillBed, clearBed, plantBed, waterBed, refillCan, harvestBed,
  basketValue, sellAll, triggerBloom, endDay, isRipeBed,
} from './garden.js';
import { weatherForDay, phaseIndexFor } from './seasons.js';
import { onHarvest, contractsDone } from './contracts.js';
import { spawnPests, pestsAtNight, whackPest } from './pests.js';
import { newFeel, burst, bloomBurst, floater, updateFeel, drawFeel } from './feel.js';
import { sfx, setMuted, unlockAudio } from './audio.js';
import { autopilotStep } from './autopilot.js';
import { render, sellButtonRect } from './render.js';
import {
  bedAt, toolAt, seedSlotAt, marketRowAt, inRect, keyAction,
  DECK_BUTTONS, TITLE_BUTTONS, SUMMARY_BUTTONS, HELP_BUTTONS,
} from './input.js';
import { bedCenter } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let s = newState();
let feel = newFeel();
let prevScreen = 'title';
let lastFrame = performance.now();
let autoTimer = 0;

function bumpAction() {
  s.actionsToday += 1;
  const next = phaseIndexFor(s.actionsToday);
  if (next === 2 && s.phaseIndex < 2 && !s.bloomDoneToday) {
    s.bloomDoneToday = true;
    const bloomed = triggerBloom(s.beds, s, s.day);
    for (const i of bloomed) {
      const c = bedCenter(i);
      bloomBurst(feel, c.x, c.y - 40);
      const crop = CROP_BY_ID[s.beds[i].crop];
      floater(feel, c.x, c.y - 70, `EMBER BLOOM +${crop.sell}`, '#ffd94d');
    }
    if (bloomed.length > 0) {
      s.message = `🌟 EMBER BLOOM! ${bloomed.length} bed${bloomed.length > 1 ? 's' : ''} erupted at golden hour — harvest for double value.`;
      sfx.bloom();
    }
  }
  if (next === 3 && s.phaseIndex < 3) s.message = 'Night falls — sleep soon, or the day ends itself.';
  s.phaseIndex = next;
}

function setMessage(m) { s.message = m; }

// ---- Actions (each returns true when it did something) ----
function doTill(i) {
  const bed = s.beds[i];
  if (!bed || (bed.crop && !bed.withered)) return false;
  const wasWithered = bed.withered;
  const ok = wasWithered ? clearBed(bed) : tillBed(bed);
  if (!ok) return false;
  bumpAction();
  sfx.plant();
  burst(feel, bedCenter(i).x, bedCenter(i).y, '#8a6b46', 8, 60);
  setMessage(wasWithered ? 'Cleared a withered bed.' : 'Bed tilled — plant a seed.');
  return true;
}

function doPlant(i) {
  const bed = s.beds[i];
  if (!bed || !bed.tilled || bed.crop || bed.withered) return false;
  const cropId = s.selectedSeed;
  if (!CROP_BY_ID[cropId]) return false;
  if ((s.seeds[cropId] || 0) <= 0) { setMessage(`No ${CROP_BY_ID[cropId].name} seeds — buy more at the market.`); sfx.error(); return false; }
  if (!plantBed(bed, cropId, s)) return false;
  bumpAction();
  sfx.plant();
  burst(feel, bedCenter(i).x, bedCenter(i).y, CROP_BY_ID[cropId].color, 8, 60);
  setMessage(`${CROP_BY_ID[cropId].name} planted. Water it to grow.`);
  return true;
}

function doWater(i) {
  const bed = s.beds[i];
  if (!bed || !bed.crop || bed.withered) return false;
  if (s.canPours <= 0) { setMessage('Can is empty — click the barrel to refill.'); sfx.error(); return false; }
  if (!waterBed(bed, s)) return false;
  bumpAction();
  sfx.water();
  burst(feel, bedCenter(i).x, bedCenter(i).y - 20, '#4da6ff', 10, 70);
  return true;
}

function doHarvest(i) {
  const bed = s.beds[i];
  if (!bed || !bed.crop || bed.withered || !isRipeBed(bed)) return false;
  const entry = harvestBed(bed, s);
  if (!entry) return false;
  bumpAction();
  onHarvest(s.contracts, entry.crop, s);
  sfx.harvest();
  const c = bedCenter(i);
  burst(feel, c.x, c.y - 30, CROP_BY_ID[entry.crop].fruit, 12, 80);
  floater(feel, c.x, c.y - 60, `+${entry.value}`, entry.bloomed ? '#ffd94d' : '#f2ead8');
  setMessage(entry.bloomed ? `Bloomed ${CROP_BY_ID[entry.crop].name} harvested — double value!` : `${CROP_BY_ID[entry.crop].name} harvested. Sell it in the HARVEST panel.`);
  return true;
}

function doWhack(i) {
  const pest = whackPest(s.pests, s.beds, i);
  if (!pest) return false;
  bumpAction();
  s.coins += 2;
  s.earnedToday += 2;
  sfx.squish();
  burst(feel, bedCenter(i).x, bedCenter(i).y - 20, '#ff9a7a', 10, 80);
  setMessage(pest.kind === 'crow' ? 'Crow chased off — crop saved! +2 coins.' : 'Aphids squished — the bed can grow tonight. +2 coins.');
  return true;
}

function doBuy(cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || s.coins < crop.seed) { setMessage('Not enough coins for that seed.'); sfx.error(); return false; }
  s.coins -= crop.seed;
  s.seeds[cropId] = (s.seeds[cropId] || 0) + 1;
  bumpAction();
  sfx.coin();
  setMessage(`Bought 1 ${crop.name} seed.`);
  return true;
}

function doSell() {
  const v = sellAll(s);
  if (v <= 0) return false;
  bumpAction();
  sfx.coin();
  setMessage(`Sold the harvest for 🪙 ${v}.`);
  return true;
}

function doRefill() {
  if (!refillCan(s)) { setMessage('Barrel is empty — it refills overnight.'); return false; }
  bumpAction();
  sfx.water();
  setMessage(`Can refilled from the barrel (${s.canPours}/12).`);
  return true;
}

function doSleep() {
  if (s.screen !== 'play') return false;
  const weatherToday = weatherForDay(s.seed, s.day);
  const stolen = pestsAtNight(s.pests, s.beds);
  s.stolenToday = stolen.length;
  const ripeBefore = s.beds.filter((b) => b.crop && !b.withered && isRipeBed(b)).length;
  // Capture today's totals BEFORE endDay resets them.
  const harvestedToday = s.harvestedToday;
  const earnedToday = s.earnedToday;
  const { witheredCount } = endDay(s.beds, s, weatherToday, weatherForDay(s.seed, s.day + 1));
  s.witheredToday = witheredCount;
  // Clear floating numbers/particles so none bleed into the summary screen.
  feel.floaters.length = 0;
  feel.particles.length = 0;
  sfx.sleep();
  if (s.day > 28) {
    s.yearStats = { earned: s.earnedTotal, harvested: s.harvestedTotal, contracts: contractsDone(s.contracts) };
    s.screen = 'yearend';
    return true;
  }
  s.summary = {
    harvested: harvestedToday,
    earned: earnedToday,
    ripe: ripeBefore,
    withered: witheredCount,
    weather: weatherToday.toUpperCase(),
  };
  // Pests arrive with the new day.
  spawnPests(s.rng, s.beds, s.day, s.pests);
  s.screen = 'summary';
  return true;
}

function startGame() {
  s = newState();
  feel = newFeel();
  s.screen = 'play';
  spawnPests(s.rng, s.beds, s.day, s.pests);
  setMessage('Day 1 — Spring. Till a bed, plant, water, sleep.');
}

function wakeUp() {
  if (s.screen !== 'summary') return false;
  s.screen = 'play';
  return true;
}

// ---- Click dispatch ----
function onClick(x, y) {
  unlockAudio();
  if (s.screen === 'title') {
    if (inRect(x, y, TITLE_BUTTONS.newGarden)) { startGame(); return; }
    if (inRect(x, y, TITLE_BUTTONS.help)) { prevScreen = 'title'; s.screen = 'help'; return; }
    return;
  }
  if (s.screen === 'help') {
    if (inRect(x, y, HELP_BUTTONS.close)) { s.screen = prevScreen; return; }
    return;
  }
  if (s.screen === 'summary') {
    if (inRect(x, y, SUMMARY_BUTTONS.wakeUp)) { wakeUp(); return; }
    return;
  }
  if (s.screen === 'yearend') {
    if (inRect(x, y, TITLE_BUTTONS.newGarden)) { startGame(); return; }
    return;
  }
  // Play screen.
  if (inRect(x, y, sellButtonRect())) { doSell(); return; }
  const tool = toolAt(x, y);
  if (tool) {
    if (tool === 'sleep') { doSleep(); return; }
    if (tool === 'auto') { s.autopilot = !s.autopilot; setMessage(s.autopilot ? 'Autopilot on — watch it play.' : 'Autopilot off.'); return; }
    s.selectedTool = tool;
    return;
  }
  if (inRect(x, y, DECK_BUTTONS.barrel)) { doRefill(); return; }
  if (inRect(x, y, DECK_BUTTONS.mute)) { s.muted = !s.muted; setMuted(s.muted); return; }
  const seedIdx = seedSlotAt(x, y);
  if (seedIdx >= 0) {
    s.selectedSeed = CROPS[seedIdx].id;
    s.selectedTool = 'seed';
    return;
  }
  const row = marketRowAt(x, y);
  if (row >= 0) { doBuy(CROPS[row].id); return; }
  const bed = bedAt(x, y);
  if (bed >= 0) {
    const b = s.beds[bed];
    if (b.crop && !b.withered && isRipeBed(b) && s.selectedTool !== 'trowel') { doHarvest(bed); return; }
    if (s.selectedTool === 'hoe') { doTill(bed); return; }
    if (s.selectedTool === 'can') { doWater(bed); return; }
    if (s.selectedTool === 'trowel') { doWhack(bed); return; }
    if (s.selectedTool === 'seed') { doPlant(bed); return; }
  }
}

function onKey(key) {
  const a = keyAction(key);
  if (!a) return;
  if (a.type === 'seed') { s.selectedSeed = CROPS[a.index].id; s.selectedTool = 'seed'; return; }
  if (a.type === 'tool') { s.selectedTool = a.tool; return; }
  if (a.type === 'sleep') { doSleep(); return; }
  if (a.type === 'help') { prevScreen = s.screen; s.screen = 'help'; return; }
  if (a.type === 'mute') { s.muted = !s.muted; setMuted(s.muted); return; }
  if (a.type === 'auto') { s.autopilot = !s.autopilot; return; }
  if (a.type === 'close' && s.screen === 'help') { s.screen = prevScreen; }
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 1280;
  const y = ((e.clientY - r.top) / r.height) * 720;
  onClick(x, y);
});
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 1280;
  const y = ((e.clientY - r.top) / r.height) * 720;
  s.hoverBed = bedAt(x, y);
});
window.addEventListener('keydown', (e) => {
  if (e.key === ' ') e.preventDefault();
  onKey(e.key);
});

// ---- Snapshot + autopilot API (used by playtest + capture drivers) ----
function snapshot() {
  return {
    screen: s.screen,
    day: s.day,
    season: seasonOf(s.day).id,
    phase: s.phaseIndex,
    actionsToday: s.actionsToday,
    coins: s.coins,
    canPours: s.canPours,
    barrel: s.barrel,
    seeds: { ...s.seeds },
    basket: s.basket.map((e) => ({ ...e })),
    basketValue: basketValue(s),
    beds: s.beds.map((b) => ({
      tilled: b.tilled, crop: b.crop, age: b.age, moisture: Math.round(b.moisture),
      wateredToday: b.wateredToday, withered: b.withered, bloomed: b.bloomed, aphids: b.aphids,
    })),
    bloomedCount: s.beds.filter((b) => b.bloomed).length,
    ripeCount: s.beds.filter((b) => b.crop && !b.withered && isRipeBed(b)).length,
    contracts: s.contracts.map((c) => ({ n: c.n, done: c.done, progress: c.progress, count: c.count })),
    contractsDone: contractsDone(s.contracts),
    pests: s.pests.map((p) => ({ ...p })),
    harvestedToday: s.harvestedToday,
    earnedToday: s.earnedToday,
    harvestedTotal: s.harvestedTotal,
    earnedTotal: s.earnedTotal,
    witheredToday: s.witheredToday,
    selectedTool: s.selectedTool,
    selectedSeed: s.selectedSeed,
    muted: s.muted,
    autopilot: s.autopilot,
    message: s.message,
    summary: s.summary ? { ...s.summary } : null,
    yearStats: s.yearStats ? { ...s.yearStats } : null,
  };
}

const api = {
  get state() { return s; },
  startGame, wakeUp,
  selectTool(t) { s.selectedTool = t; },
  selectSeed(id) { s.selectedSeed = id; s.selectedTool = 'seed'; },
  tillAt: doTill, clearAt: doTill, plantAt: doPlant, waterAt: doWater,
  harvestAt: doHarvest, whackAt: doWhack, buySeed: doBuy,
  sellAll: doSell, refillCan: doRefill, sleep: doSleep,
};

window.__emberroot = { snapshot, state: s, step: () => autopilotStep(api), api };

// ---- Frame loop ----
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  s.time += dt * 1000;
  updateFeel(feel, dt);
  if (s.autopilot) {
    autoTimer += dt;
    if (autoTimer > 0.09) {
      autoTimer = 0;
      autopilotStep(api);
    }
  }
  render(ctx, s);
  drawFeel(ctx, feel);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
