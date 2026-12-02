// seasons.js — 28-day calendar, season bonuses, weather/rain, day phases.
// 4 seasons x 7 days = 28-day year. Weather per day from the seeded RNG:
// spring leans rain, summer leans sun, autumn mixed, winter leans sun+heat
// (ember days). Forecast = next 3 days. Phases advance every 4 actions.
import { SEASONS, YEAR_DAYS, PHASES, seasonOf } from './config.js';

const WEATHER_TABLE = {
  spring: ['rain', 'rain', 'sun', 'sun', 'rain', 'sun'],
  summer: ['sun', 'sun', 'sun', 'heat', 'sun', 'rain'],
  autumn: ['sun', 'rain', 'sun', 'rain', 'sun', 'heat'],
  winter: ['sun', 'sun', 'heat', 'sun', 'sun', 'rain'],
};

// Weather for a day, derived deterministically from the seed + day number
// (a tiny hash, not the shared stream, so weather never drifts with play).
export function weatherForDay(seed, day) {
  const season = seasonOf(day);
  const table = WEATHER_TABLE[season.id];
  let h = (seed ^ Math.imul(day, 2654435761)) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 0x5bd1e995) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return table[h % table.length];
}

export function forecastForDay(seed, day) {
  return [1, 2, 3].map((d) => weatherForDay(seed, day + d));
}

export function dayLabel(day) {
  const s = seasonOf(day);
  const inSeason = day - s.days[0] + 1;
  return { day, season: s, inSeason, total: YEAR_DAYS };
}

// Phase from actions taken today: Dawn 0–5, Noon 6–11, Golden 12–17,
// Night 18+. Returns the phase index 0..3.
export function phaseIndexFor(actionsToday) {
  let idx = 0;
  for (let i = 0; i < PHASES.length; i++) {
    if (actionsToday >= PHASES[i].actions) idx = i;
  }
  return idx;
}

export function phaseOf(actionsToday) {
  return PHASES[phaseIndexFor(actionsToday)];
}

export function seasonName(day) {
  return seasonOf(day).name;
}
