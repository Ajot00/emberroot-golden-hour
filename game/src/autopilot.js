// autopilot.js — attract-mode autopilot that plays the REAL game through
// the same action functions the mouse uses (no scene parameters, no staging).
// One step = one real action. Deterministic: ties break via state.rng.
// Policy: whack pests -> harvest (out-of-season ripe at once, in-season
// ripe only after Golden Hour so they can EMBER BLOOM) -> sell at >= 40
// -> till -> plant contract crops first -> water (emberpepper twice) ->
// buy seeds -> sleep at Night. Never plants a crop whose season ends
// before it would ripen.
import { CROPS, CROP_BY_ID, WATER, seasonOf, seasonBonus } from './config.js';
import { isRipeBed, basketValue } from './garden.js';

export function autopilotStep(api) {
  const s = api.state;
  if (s.screen === 'title') { api.startGame(); return 'start'; }
  if (s.screen === 'summary') { api.wakeUp(); return 'wake'; }
  if (s.screen === 'yearend' || s.screen === 'help') return 'idle';
  if (s.screen !== 'play') return 'idle';

  // 1. Whack pests first (trowel on the pest's bed).
  const pestBed = s.pests.length > 0 ? s.pests[0].bed : -1;
  if (pestBed >= 0) {
    api.selectTool('trowel');
    if (api.whackAt(pestBed)) return 'whack';
  }

  // 2. Harvest ripe beds. In-season ripe beds wait for Golden Hour so they
  // can EMBER BLOOM (x2 value); out-of-season ripe beds go at once (they
  // would wither at the season change).
  const season = seasonOf(s.day);
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (!bed.crop || bed.withered || !isRipeBed(bed)) continue;
    const crop = CROP_BY_ID[bed.crop];
    const inSeason = crop.season === season.id;
    if (inSeason && s.phaseIndex < 2) continue; // wait for Golden Hour
    if (api.harvestAt(i)) return 'harvest';
  }

  // 3. Sell when the basket is worth it.
  if (basketValue(s) >= 40) {
    if (api.sellAll()) return 'sell';
  }

  // 4. Till an untilled empty bed.
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (!bed.tilled && !bed.crop && !bed.withered) {
      api.selectTool('hoe');
      if (api.tillAt(i)) return 'till';
    }
    if (bed.withered) {
      api.selectTool('hoe');
      if (api.clearAt(i)) return 'clear';
    }
  }

  // 5. Plant: contract crops first, then cheapest in-season seed on hand.
  // Never plant a crop whose season ends before it would ripen.
  const want = contractWant(s);
  const order = [...want, ...CROPS.map((c) => c.id)];
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (!bed.tilled || bed.crop || bed.withered) continue;
    for (const cropId of order) {
      if ((s.seeds[cropId] || 0) <= 0) continue;
      if (!ripensInSeason(cropId, s.day)) continue;
      api.selectSeed(cropId);
      if (api.plantAt(i)) return 'plant';
    }
    break; // one empty bed at a time; re-evaluate after the plant
  }

  // 6. Water planted beds that need it (moisture < 70); emberpepper twice.
  // The 70 threshold banks moisture ahead of hot days and keeps enough
  // daily actions flowing to reach Golden Hour on quiet days.
  for (let i = 0; i < s.beds.length; i++) {
    const bed = s.beds[i];
    if (!bed.crop || bed.withered) continue;
    const crop = CROP_BY_ID[bed.crop];
    if (bed.moisture < 70 || bed.waterings < crop.wateringsPerStage) {
      if (s.canPours <= 0) {
        if (api.refillCan()) return 'refill';
        break;
      }
      api.selectTool('can');
      if (api.waterAt(i)) return 'water';
    }
  }

  // 7. Buy seeds: a contract crop at 0, if coins allow.
  for (const cropId of want) {
    if ((s.seeds[cropId] || 0) === 0) {
      const crop = CROP_BY_ID[cropId];
      if (s.coins >= crop.seed && ripensInSeason(cropId, s.day)) {
        if (api.buySeed(cropId)) return 'buy';
      }
    }
  }
  // Cheap top-up: one sproutbean if the purse allows, beds are empty, and
  // it can still ripen before the season turns.
  if (s.coins >= 6 && s.beds.some((b) => b.tilled && !b.crop)) {
    if ((s.seeds.sproutbean || 0) < 2 && ripensInSeason('sproutbean', s.day) && api.buySeed('sproutbean')) return 'buy';
  }

  // 8. Nothing left to do today: sleep (Night phase or no useful action).
  if (api.sleep()) return 'sleep';
  return 'idle';
}

// Crops the live contracts still need, in contract order.
function contractWant(s) {
  const want = [];
  for (const c of s.contracts) {
    if (c.done || s.day > c.beforeDay) continue;
    if (c.crop === '*') continue;
    if (c.progress < c.count && !want.includes(c.crop)) want.push(c.crop);
  }
  return want;
}

// True if a crop planted today would survive every season change it faces
// before ripening: at each sleep where the season changes, the crop must
// suit the NEW season (the same rule endDay enforces).
function ripensInSeason(cropId, day) {
  const crop = CROP_BY_ID[cropId];
  const season = seasonOf(day);
  if (crop.winterOnly && season.id !== 'winter') return false;
  for (let step = 0; step < crop.days; step++) {
    const from = day + step;
    const to = from + 1;
    if (seasonOf(from).id !== seasonOf(to).id && crop.season !== seasonOf(to).id) {
      return false;
    }
  }
  return true;
}
