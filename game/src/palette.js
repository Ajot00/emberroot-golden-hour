// palette.js — the one palette. Dusk teal sky, ember orange accents,
// glowberry violet night. Every colour in the game lives here.
export const PALETTE = {
  sky: {
    dawn: ['#f7b267', '#f4845f', '#7e6a8a'],
    noon: ['#7ec8e3', '#a8d8ea', '#d8f0f8'],
    golden: ['#ffb347', '#ff8c42', '#c96f4a'],
    night: ['#1b2340', '#2b3a67', '#4a5a8a'],
  },
  soil: { dry: '#8a6b46', wet: '#5d4126', tilled: '#6e4f2e', withered: '#6b6259' },
  bed: { frame: '#3a2a18', inner: '#4a3520', ripeGlow: '#ffd94d' },
  ui: {
    topBar: '#20291f',
    panel: '#232b22',
    panelEdge: '#3d4a38',
    deck: '#1e261d',
    text: '#f2ead8',
    dim: '#b8ab90',
    gold: '#ffd94d',
    green: '#7ed957',
    red: '#e2483d',
    button: '#c96f2e',
    buttonEdge: '#8a4a1a',
  },
  bloom: '#ffd94d',
  nightGlow: '#b388ff',
};

export function phaseSkyColors(phaseId) {
  return PALETTE.sky[phaseId] || PALETTE.sky.noon;
}
