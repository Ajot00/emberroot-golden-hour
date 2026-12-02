// contracts.js — 7 numbered season contracts, progress, completion, rewards.
// The contract counter is in the HUD on every frame; the full list lives in
// the right panel with checkmarks. Progress is counted on harvest.
import { CONTRACTS } from './config.js';

export function newContracts() {
  return CONTRACTS.map((c) => ({
    n: c.n, text: c.text, crop: c.crop, count: c.count,
    beforeDay: c.beforeDay, reward: c.reward, done: false, progress: 0,
  }));
}

// Count one harvested crop toward every live contract that wants it.
// Returns the contracts completed by this harvest (for the bonus + fanfare).
export function onHarvest(contracts, cropId, state) {
  const completed = [];
  for (const c of contracts) {
    if (c.done) continue;
    if (state.day > c.beforeDay) continue; // deadline passed, no longer live
    if (c.crop === '*' || c.crop === cropId) {
      c.progress += 1;
      if (c.progress >= c.count) {
        c.done = true;
        state.coins += c.reward;
        state.earnedToday += c.reward;
        state.earnedTotal += c.reward;
        completed.push(c);
      }
    }
  }
  return completed;
}

export function contractsDone(contracts) {
  return contracts.filter((c) => c.done).length;
}

export function currentContract(contracts, day) {
  for (const c of contracts) {
    if (!c.done && day <= c.beforeDay) return c;
  }
  return contracts[contracts.length - 1];
}
