// pests.js — aphid swarms + crows, spawn rules, whack/clear, damage.
// Pests are the combat: aphids latch onto a planted bed and block its growth
// tonight; crows perch on a ripe bed and steal the crop if not whacked.
// Whack with the trowel: instant feedback (+2 coins saved, particle burst).
import { CROP_BY_ID } from './config.js';

// Spawn 0–2 pests at day start (from day 3), from the seeded stream.
export function spawnPests(rng, beds, day, pests) {
  if (day < 3) return;
  const planted = beds.map((b, i) => (b.crop && !b.withered ? i : -1)).filter((i) => i >= 0);
  const ripe = beds.map((b, i) => (b.crop && !b.withered && b.age >= CROP_BY_ID[b.crop].days ? i : -1)).filter((i) => i >= 0);
  if (planted.length === 0) return;
  if (rng.chance(0.6)) {
    const bed = rng.pick(planted);
    pests.push({ kind: 'aphid', bed, ttl: 2 });
    beds[bed].aphids = true;
  }
  if (ripe.length > 0 && rng.chance(0.45)) {
    const bed = rng.pick(ripe);
    if (!pests.some((p) => p.bed === bed)) pests.push({ kind: 'crow', bed, ttl: 2 });
  }
}

// A pest's nightly effect at sleep. Returns beds whose crop was stolen.
export function pestsAtNight(pests, beds) {
  const stolen = [];
  for (const p of pests) {
    const bed = beds[p.bed];
    if (!bed || !bed.crop) continue;
    if (p.kind === 'crow') {
      stolen.push({ bed: p.bed, crop: bed.crop });
      bed.crop = null;
      bed.age = 0;
      bed.tilled = true;
      bed.moisture = 20;
    }
    // Aphids block growth: handled in main.js endDay via bed.aphids.
  }
  // Pests leave at night; the aphid growth-block stays on the bed until
  // endDay reads it (endDay clears bed.aphids after the growth check).
  pests.length = 0;
  return stolen;
}

// Whack a pest on a bed with the trowel. Returns the pest or null.
export function whackPest(pests, beds, bedIndex) {
  const i = pests.findIndex((p) => p.bed === bedIndex);
  if (i < 0) return null;
  const [p] = pests.splice(i, 1);
  if (beds[bedIndex]) beds[bedIndex].aphids = false;
  return p;
}
