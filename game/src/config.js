// PULSAR — config.js
// Every tunable number of the game lives here: arena size, player feel,
// enemy kinds, wave escalation, scoring and pickups. Nothing else in the
// game hard-codes a number that belongs to game design.

export const ARENA = { width: 960, height: 640 };

export const PALETTE = {
  bgTop: '#0e1033',
  bgBottom: '#1c0b33',
  nebulaA: 'rgba(168, 85, 247, 0.20)',
  nebulaB: 'rgba(34, 211, 238, 0.16)',
  nebulaC: 'rgba(244, 63, 94, 0.12)',
  grid: 'rgba(148, 163, 184, 0.09)',
  star: '#e0e7ff',
  playerCore: '#ecfeff',
  playerRing: '#22d3ee',
  playerGlow: '#0891b2',
  text: '#f8fafc',
  dimText: '#a5b4fc',
  accent: '#facc15',
  danger: '#fb7185',
  heal: '#4ade80',
  tempo: '#22d3ee',
  echo: '#facc15',
  aegis: '#f8fafc',
  heart: '#fb7185',
};

export const PLAYER = {
  radius: 17,
  speed: 330,            // px per second
  chargeSlow: 0.45,      // move speed multiplier while charging a pulse
  pulseCooldown: 0.85,   // seconds between pulses
  pulseGrowTime: 0.38,   // seconds for a ring to reach full radius
  pulseRadius: 245,      // uncharged ring radius
  chargedRadius: 385,    // fully charged ring radius
  chargeTime: 0.55,      // seconds held to reach a full charge
  chargedDamage: 2,
  maxLives: 5,
  startLives: 3,
  invulnerableTime: 1.6, // seconds after a hit
  hitClearRadius: 210,   // auto-pulse radius fired when the player is hit
};

// One enemy kind: how it looks, moves, fights and pays.
export const ENEMIES = {
  mote:     { radius: 15, speed: 78,  hp: 1, score: 50,  color: '#f472b6', glow: '#db2777', shape: 'tri' },
  darter:   { radius: 16, speed: 165, hp: 1, score: 90,  color: '#fb923c', glow: '#ea580c', shape: 'dart' },
  splitter: { radius: 27, speed: 52,  hp: 2, score: 160, color: '#4ade80', glow: '#16a34a', shape: 'hex' },
  brute:    { radius: 46, speed: 36,  hp: 3, score: 450, color: '#f43f5e', glow: '#be123c', shape: 'oct' },
  spitter:  { radius: 21, speed: 60,  hp: 2, score: 220, color: '#c084fc', glow: '#9333ea', shape: 'dia' },
};

export const ORBS = {
  speed: 135,
  radius: 7,
  score: 10,
};

// Wave n: how many enemies, how fast they arrive, how fast they move,
// and which kinds have been unlocked so far.
export function wavePlan(wave) {
  const count = 8 + wave * 4;
  const interval = Math.max(0.32, 1.05 - wave * 0.06);
  const speedScale = 1 + (wave - 1) * 0.05;
  const kinds = ['mote'];
  if (wave >= 2) kinds.push('darter');
  if (wave >= 3) kinds.push('splitter');
  if (wave >= 4) kinds.push('brute');
  if (wave >= 5) kinds.push('spitter');
  return { count, interval, speedScale, kinds };
}

export const SCORING = {
  pointBlankRange: 115,  // kills inside this range pay x3
  closeRange: 205,       // kills inside this range pay x2
  pointBlankMult: 3,
  closeMult: 2,
  comboWindow: 2.0,      // seconds to keep the chain alive between kills
  comboKillsPerStep: 4,  // kills per multiplier step
  comboMax: 8,
  waveClearBonus: 150,   // plus 50 per wave
  waveClearPerWave: 50,
};

export const PICKUPS = {
  tempoChance: 0.10,
  echoChance: 0.08,
  aegisChance: 0.07,
  heartChance: 0.03,
  lifetime: 9.0,
  magnetRadius: 150,
  tempoDuration: 12.0,   // seconds of faster pulsing
  tempoFactor: 0.65,     // cooldown multiplier while tempo is active
};

export const SHOT_SCENES = {
  // Screenshot scenes (?shot=...): the wave and score a scene starts at.
  start: { wave: 1, score: 0 },
  play: { wave: 2, score: 2450 },
  late: { wave: 5, score: 12800 },
  end: { wave: 2, score: 3100 },
};
