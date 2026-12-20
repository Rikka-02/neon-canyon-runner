// config.js — tuning constants and the canyon's sector themes.
// One job: every number and colour the rest of the game agrees on.

export const VIEW = { width: 1280, height: 720, horizon: 318 };

export const FLIGHT = {
  minSpeed: 82,          // knots, just above a stall
  maxSpeed: 318,         // knots at full throttle plus boost
  cruiseSpeed: 168,
  boostBonus: 74,
  lateralLimit: 1.18,    // canyon half-width in plane units
  ceiling: 1.0,          // altitude units, 0 = canyon floor
  floor: 0.02,
  ringRadius: 0.30,      // how close to a ring centre still counts
  pillarHalfWidth: 0.13,
  startFuel: 100,
  startHull: 100,
};

// Each sector repaints sky, rock and neon. Sectors advance as missions
// are completed, so a long run keeps changing its light.
export const SECTORS = [
  {
    name: 'EMBER GATE',
    skyTop: '#2b1055', skyMid: '#8e2a6b', skyLow: '#ff7e47', sun: '#ffd166',
    rockFar: '#5b2a52', rockNear: '#33173a', strata: '#ff9e5e',
    floor: '#3d1d3f', floorLine: '#ff5e8a', neon: '#22e6ff', ring: '#37f4ff',
    fog: 'rgba(255,126,71,0.16)',
  },
  {
    name: 'TEAL NARROWS',
    skyTop: '#041e33', skyMid: '#0b4f5e', skyLow: '#2ec4a6', sun: '#d8fff2',
    rockFar: '#123c46', rockNear: '#07222e', strata: '#2ec4a6',
    floor: '#0a2e36', floorLine: '#37f4c8', neon: '#ffe45e', ring: '#ffe45e',
    fog: 'rgba(46,196,166,0.14)',
  },
  {
    name: 'VIOLET RUNWAY',
    skyTop: '#150a33', skyMid: '#4a1e7d', skyLow: '#c44dff', sun: '#ffb3ff',
    rockFar: '#3a2060', rockNear: '#1d1038', strata: '#c44dff',
    floor: '#241245', floorLine: '#ff5ee1', neon: '#7CFF6B', ring: '#7CFF6B',
    fog: 'rgba(196,77,255,0.15)',
  },
  {
    name: 'MIDNIGHT REACH',
    skyTop: '#020617', skyMid: '#0f2450', skyLow: '#2a5cff', sun: '#e8f2ff',
    rockFar: '#16264d', rockNear: '#0a1229', strata: '#4da3ff',
    floor: '#0d1836', floorLine: '#37c8ff', neon: '#ff5e8a', ring: '#ff7eb0',
    fog: 'rgba(42,92,255,0.14)',
  },
];

export const MISSIONS = [
  { kind: 'rings', goal: 5, label: 'THREAD 5 TARGET RINGS' },
  { kind: 'combo', goal: 6, label: 'BUILD A x6 COMBO' },
  { kind: 'fuel', goal: 1, label: 'GRAB A FUEL CANISTER' },
  { kind: 'land', goal: 1, label: 'LAND ON THE RUNWAY — SLOW + LOW + CENTRED' },
  { kind: 'nearmiss', goal: 3, label: 'NEAR-MISS 3 ROCK PILLARS' },
  { kind: 'rings', goal: 8, label: 'THREAD 8 TARGET RINGS' },
  { kind: 'land', goal: 1, label: 'LAND AGAIN — WATCH YOUR SPEED' },
];
