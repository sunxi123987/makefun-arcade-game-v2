// PULSAR — waves.js
// Waves and enemies: what a wave contains, when each enemy arrives, and
// how each kind is born. Spawning decisions all come from the seeded
// generator, so a ?seed= replays the same parade.

import { ARENA, ENEMIES, wavePlan } from './config.js';
import { pickFrom, randomEdgePoint } from './random.js';

// One enemy: kind, position, velocity, health, a wobble phase for its
// drift, and a fire timer for the kinds that shoot.
export function spawnEnemy(rng, kind, wave, x, y) {
  const def = ENEMIES[kind];
  const plan = wavePlan(wave);
  const at = x !== undefined ? { x, y } : randomEdgePoint(rng, ARENA.width, ARENA.height, 60);
  return {
    kind,
    x: at.x,
    y: at.y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * plan.speedScale * (0.9 + rng() * 0.2),
    wobblePhase: rng() * Math.PI * 2,
    wobbleSpeed: 1.2 + rng() * 1.6,
    fireTimer: 1.5 + rng() * 1.5,
    flash: 0, // seconds of white hit-flash left
  };
}

// The next enemy a wave sends in, picked from the kinds unlocked so far.
export function pickWaveEnemy(rng, wave) {
  return pickFrom(rng, wavePlan(wave).kinds);
}

// How many enemies this wave still owes, and how often they arrive.
export function waveSpawnState(wave) {
  const plan = wavePlan(wave);
  return { remaining: plan.count, interval: plan.interval, timer: 0.6 };
}

// A splitter's children: three fast motes bursting out of it.
export function splitIntoMotes(rng, parent) {
  const children = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + rng() * 0.6;
    const child = spawnEnemy(rng, 'mote', 1, parent.x, parent.y);
    child.vx = Math.cos(angle) * 190;
    child.vy = Math.sin(angle) * 190;
    child.burstTime = 0.45; // seconds of outward flight before homing
    child.grace = 0.35; // seconds of pulse immunity so the same ring cannot kill them at birth
    children.push(child);
  }
  return children;
}
