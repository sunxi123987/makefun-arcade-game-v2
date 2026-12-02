// PULSAR — shots.js
// Screenshot scenes (?shot=start|play|late|end&seed=N): each one sets up
// a real run at a chosen wave and score, with the autopilot playing, so
// the screenshot is a genuine frame of the game in motion. The title
// scene stays on the title screen; the end scene lets the run reach a
// real game over with one life and no autopilot.

import { SHOT_SCENES } from './config.js';
import { beginWave, startRun } from './world.js';
import { spawnEnemy } from './waves.js';
import { mulberry32 } from './random.js';

export function applyShotScene(world, params, rng) {
  const shot = params.get('shot');
  if (!shot || !SHOT_SCENES[shot]) return world;
  const scene = SHOT_SCENES[shot];
  if (shot === 'start') {
    world.mode = 'title';
    return world;
  }
  const run = startRun(world);
  run.score = scene.score;
  if (shot === 'end') {
    // One life, no autopilot, enemies closing in: a real game over.
    run.lives = 1;
    run.autopilot = false;
    beginWave(run, scene.wave);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const mote = spawnEnemy(rng, 'mote', scene.wave,
        run.player.x + Math.cos(angle) * 150,
        run.player.y + Math.sin(angle) * 150);
      mote.speed = 130;
      run.enemies.push(mote);
    }
    run.spawn.remaining = 0;
    return run;
  }
  run.autopilot = true;
  beginWave(run, scene.wave);
  return run;
}

export function seedFromParams(params, fallback) {
  const raw = params.get('seed');
  const n = raw === null ? fallback : Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function makeRng(seed) {
  return mulberry32(seed);
}
