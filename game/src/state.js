// state.js — game state, coins, inventories. One JSON-shaped blob; the
// render and input layers read it, never a second copy, so on-screen numbers
// can never drift from state (A4 subscribe pattern lives in main.js).
import { SEED, START, BED_COUNT } from './config.js';
import { newGarden } from './garden.js';
import { newContracts } from './contracts.js';
import { makeRng } from './rng.js';

export function newState() {
  return {
    seed: SEED,
    rng: makeRng(SEED),
    screen: 'title', // title | play | summary | help | yearend
    day: 1,
    coins: START.coins,
    seeds: { ...START.seeds },
    basket: [], // { crop, value, bloomed }
    beds: newGarden(),
    canPours: START.canPours,
    barrel: START.barrel,
    contracts: newContracts(),
    pests: [],
    actionsToday: 0,
    phaseIndex: 0,
    bloomDoneToday: false,
    harvestedToday: 0,
    earnedToday: 0,
    harvestedTotal: 0,
    earnedTotal: 0,
    witheredToday: 0,
    stolenToday: 0,
    selectedTool: 'can',
    selectedSeed: 'sproutbean',
    autopilot: false,
    muted: false,
    message: 'Welcome to the last rooftop garden.',
    summary: null, // day-end summary data
    yearStats: null,
    time: 0,
  };
}

export function bedCount() {
  return BED_COUNT;
}
