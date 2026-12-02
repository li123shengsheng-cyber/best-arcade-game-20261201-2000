// LUMENFALL balance sheet — one place for every number the game runs on.
// Tune here and the whole game follows; nothing in the rules files hardcodes
// a speed, a price or a colour.

// The playfield is a fixed logical 1280x720 board. The canvas stretches to
// fill the window, so coordinates here are the only coordinates that matter.
export const FIELD = { width: 1280, height: 720 };
export const HUD_HEIGHT = 76;
export const STEP = 1 / 60;
export const SAVE_KEY = 'lumenfall.best.v2';

// The star sloop. Steering is velocity-based — the ship accelerates toward
// its target speed instead of teleporting — which is what gives it weight.
export const SHIP = {
  y: 632,
  width: 96,
  height: 36,
  thrust: 4600,
  topSpeed: 620,
  friction: 6.5,
  dashSpeed: 1750,
  dashLength: 0.2,
  dashWait: 2.2,
  hurtGrace: 1.6,
  dashGrace: 0.5,
};

export const START_LIVES = 3;
export const MAX_LIVES = 5;
export const COMBO_MAX = 8;
export const FEVER_LEN = 8;

// What things are worth. A catch pays its base times the current combo;
// while FEVER burns, everything pays double.
export const SCORE = {
  star: 10,
  comet: 50,
  smash: 25,
  graze: 15,
};

export const FALL = {
  firstDelay: 0.85,
  minDelay: 0.28,
  delayStep: 0.05,
  starSpeed: 155,
  speedStep: 14,
  cometSpeed: 340,
  mineSpeed: 122,
  mineDrift: 52,
};

// The weighted die for what falls next. Stars dominate; mines keep the
// pilot honest; hearts and shields are rare enough to feel lucky.
export const DROP_CHANCES = {
  star: 0.6,
  mine: 0.25,
  comet: 0.08,
  shield: 0.04,
  heart: 0.03,
};

// A round clears once this many catches land, then pays out and speeds up.
export function roundGoal(round) {
  return 10 + round * 3;
}

export function roundPrize(round) {
  return 100 * round;
}

export const PALETTE = {
  skyHigh: '#070a24',
  skyLow: '#1a0b3d',
  bar: 'rgba(7, 9, 28, 0.85)',
  barEdge: '#2b3168',
  ink: '#f2f4ff',
  dim: '#98a1d6',
  gold: '#ffd94a',
  cyan: '#4de8ff',
  pink: '#ff5da2',
  mint: '#7dff9e',
  danger: '#ff4d5e',
  hull: '#4de8ff',
  hullCore: '#eafcff',
};
