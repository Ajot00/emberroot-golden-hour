// garden.js — beds grid, soil moisture, till/plant/water/harvest rules,
// growth ticks, withering, and the EMBER BLOOM event.
// Rules (A2/A3): moisture 0–100/bed; growth at sleep only if moisture >= 25
// (and waterings >= wateringsPerStage); wither only at day start; season
// change withers ONLY crops that don't suit the new season; rain ages crops
// but must NOT set the watered flag; Glowberry regrow resets age to days − 1.
import { BED_COUNT, CROP_BY_ID, WATER, seasonOf } from './config.js';

export function newBed() {
  return {
    tilled: false, crop: null, age: 0, moisture: 0,
    wateredToday: false, waterings: 0, withered: false,
    regrowsLeft: 0, bloomed: false, aphids: false,
  };
}

export function newGarden() {
  return Array.from({ length: BED_COUNT }, () => newBed());
}

export function tillBed(bed) {
  if (bed.crop || bed.withered) return false;
  if (bed.tilled) return false;
  bed.tilled = true;
  bed.moisture = Math.max(bed.moisture, 30);
  return true;
}

export function clearBed(bed) {
  if (!bed.withered) return false;
  bed.withered = false;
  bed.crop = null;
  bed.age = 0;
  bed.tilled = true;
  bed.moisture = 20;
  return true;
}

export function plantBed(bed, cropId, state) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || !bed.tilled || bed.crop || bed.withered) return false;
  if ((state.seeds[cropId] || 0) <= 0) return false;
  if (crop.winterOnly && seasonOf(state.day).id !== 'winter') return false;
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.age = 0;
  bed.wateredToday = false;
  bed.waterings = 0;
  bed.regrowsLeft = crop.regrow || 0;
  bed.bloomed = false;
  return true;
}

export function waterBed(bed, state) {
  if (!bed.crop || bed.withered) return false;
  if (state.canPours <= 0) return false;
  state.canPours -= 1;
  bed.moisture = Math.min(100, bed.moisture + WATER.pourAmount);
  bed.wateredToday = true;
  bed.waterings += 1;
  return true;
}

export function refillCan(state) {
  const need = WATER.canMax - state.canPours;
  if (need <= 0 || state.barrel <= 0) return false;
  const take = Math.min(need, state.barrel);
  state.barrel -= take;
  state.canPours += take;
  return true;
}

export function isRipeBed(bed) {
  if (!bed.crop) return false;
  return bed.age >= CROP_BY_ID[bed.crop].days;
}

// Harvest: fills the basket only (SELL ALL pays — no double-pay). A bloomed
// crop pays double sell value, flagged per unit in the basket line.
export function harvestBed(bed, state) {
  if (!bed.crop || bed.withered || !isRipeBed(bed)) return null;
  const crop = CROP_BY_ID[bed.crop];
  const value = crop.sell * (bed.bloomed ? 2 : 1);
  const entry = { crop: bed.crop, value, bloomed: bed.bloomed };
  state.basket.push(entry);
  state.harvestedToday += 1;
  state.harvestedTotal += 1;
  if (bed.regrowsLeft > 0) {
    // Regrow — unless tonight's sleep changes the season to one this crop
    // doesn't suit (it would wither overnight; a doomed regrow is a trap).
    const tonightChanges = seasonOf(state.day).id !== seasonOf(state.day + 1).id;
    const suitsTomorrow = crop.season === seasonOf(state.day + 1).id;
    if (!tonightChanges || suitsTomorrow) {
      bed.regrowsLeft -= 1;
      bed.age = crop.days - 1; // back to flowering, not sprout (A3)
      bed.bloomed = false;
      bed.wateredToday = false;
      bed.waterings = 0;
    } else {
      bed.crop = null;
      bed.age = 0;
      bed.tilled = true;
      bed.moisture = 20;
      bed.bloomed = false;
    }
  } else {
    bed.crop = null;
    bed.age = 0;
    bed.tilled = true;
    bed.moisture = 20;
    bed.bloomed = false;
  }
  return entry;
}

export function basketValue(state) {
  return state.basket.reduce((s, e) => s + e.value, 0);
}

export function sellAll(state) {
  const v = basketValue(state);
  if (v <= 0) return 0;
  state.coins += v;
  state.earnedToday += v;
  state.earnedTotal += v;
  state.basket = [];
  return v;
}

// EMBER BLOOM: at Golden Hour, every ripe bed watered today in its bonus
// season erupts. Returns the list of bed indexes that bloomed.
export function triggerBloom(beds, state, day) {
  const season = seasonOf(day);
  const bloomed = [];
  beds.forEach((bed, i) => {
    if (!bed.crop || bed.withered || bed.bloomed) return;
    if (!isRipeBed(bed)) return;
    if (!bed.wateredToday) return;
    const crop = CROP_BY_ID[bed.crop];
    if (crop.season !== season.id) return;
    bed.bloomed = true;
    bloomed.push(i);
  });
  return bloomed;
}

// ONE endDay function (A3): growth, rain, wither, season change, refills.
export function endDay(beds, state, weatherToday, weatherTomorrow) {
  const seasonNow = seasonOf(state.day);
  const seasonNext = seasonOf(state.day + 1);
  const seasonChanged = seasonNow.id !== seasonNext.id;
  let witheredCount = 0;

  for (const bed of beds) {
    if (!bed.crop || bed.withered) continue;
    const crop = CROP_BY_ID[bed.crop];
    // Season change withers ONLY crops that don't suit the new season (A3).
    if (seasonChanged && crop.season !== seasonNext.id) {
      bed.withered = true;
      witheredCount += 1;
      continue;
    }
    // Growth: moisture gate + waterings gate; rain ages free (no flag).
    const rainy = weatherToday === 'rain';
    const grows = !bed.aphids && (rainy
      ? (crop.rainFree ? true : bed.moisture >= WATER.growthMinMoisture)
      : (bed.moisture >= WATER.growthMinMoisture && bed.waterings >= crop.wateringsPerStage));
    if (grows && bed.age < crop.days) bed.age += 1;
    // Moisture drift: rain adds, sun/heat drain.
    if (rainy) bed.moisture = Math.min(100, bed.moisture + WATER.rainGain);
    else if (weatherToday === 'heat') bed.moisture = Math.max(0, bed.moisture - WATER.drainHeat);
    else bed.moisture = Math.max(0, bed.moisture - WATER.drainSun);
    // Wither only at day start: moisture 0 after the drift.
    if (bed.moisture <= 0 && bed.age < crop.days) {
      bed.withered = true;
      witheredCount += 1;
    }
    bed.wateredToday = false;
    bed.waterings = 0;
    bed.bloomed = false;
    bed.aphids = false;
  }

  // Barrel refills overnight; rain tops it up more.
  state.barrel = Math.min(
    WATER.barrelMax,
    state.barrel + WATER.barrelNightRefill + (weatherToday === 'rain' ? WATER.barrelRainRefill : 0),
  );
  state.day += 1;
  state.actionsToday = 0;
  state.phaseIndex = 0;
  state.bloomDoneToday = false;
  state.harvestedToday = 0;
  state.earnedToday = 0;
  return { witheredCount };
}
