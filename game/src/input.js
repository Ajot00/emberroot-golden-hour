// input.js — mouse + keyboard. Pure hit-testing: every interactive rect is
// defined HERE once, and render.js draws exactly these rects, so a button
// can never be drawn somewhere it cannot be clicked. main.js dispatches.
import { LAYOUT, CROPS, bedRect } from './config.js';

export const DECK_BUTTONS = {
  hoe: { x: 132, y: 584, w: 104, h: 64 },
  can: { x: 244, y: 584, w: 104, h: 64 },
  trowel: { x: 356, y: 584, w: 104, h: 64 },
  sleep: { x: 1040, y: 584, w: 110, h: 64 },
  auto: { x: 1160, y: 584, w: 100, h: 64 },
  barrel: { x: 132, y: 656, w: 216, h: 40 },
  mute: { x: 1216, y: 656, w: 44, h: 40 },
};

export function seedSlotRect(i) {
  return { x: 480 + i * 68, y: 584, w: 62, h: 64 };
}

export function marketRowRect(i) {
  return { x: 868, y: 122 + i * 30, w: 380, h: 28 };
}

export const TITLE_BUTTONS = {
  newGarden: { x: 490, y: 400, w: 300, h: 64 },
  help: { x: 490, y: 480, w: 300, h: 56 },
};

export const SUMMARY_BUTTONS = {
  wakeUp: { x: 490, y: 540, w: 300, h: 64 },
};

export const HELP_BUTTONS = {
  close: { x: 490, y: 620, w: 300, h: 56 },
};

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function bedAt(x, y) {
  for (let i = 0; i < 12; i++) {
    if (inRect(x, y, bedRect(i))) return i;
  }
  return -1;
}

export function toolAt(x, y) {
  for (const k of ['hoe', 'can', 'trowel', 'sleep', 'auto']) {
    if (inRect(x, y, DECK_BUTTONS[k])) return k;
  }
  return null;
}

export function seedSlotAt(x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    if (inRect(x, y, seedSlotRect(i))) return i;
  }
  return -1;
}

export function marketRowAt(x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    if (inRect(x, y, marketRowRect(i))) return i;
  }
  return -1;
}

// Keyboard: 1–8 select seed, Q/W/E tools, Space sleep/end day,
// H help, M mute, A autopilot toggle.
export function keyAction(key) {
  if (key >= '1' && key <= '8') return { type: 'seed', index: Number(key) - 1 };
  if (key === 'q' || key === 'Q') return { type: 'tool', tool: 'hoe' };
  if (key === 'w' || key === 'W') return { type: 'tool', tool: 'can' };
  if (key === 'e' || key === 'E') return { type: 'tool', tool: 'trowel' };
  if (key === ' ') return { type: 'sleep' };
  if (key === 'h' || key === 'H') return { type: 'help' };
  if (key === 'm' || key === 'M') return { type: 'mute' };
  if (key === 'a' || key === 'A') return { type: 'auto' };
  if (key === 'Escape') return { type: 'close' };
  return null;
}
