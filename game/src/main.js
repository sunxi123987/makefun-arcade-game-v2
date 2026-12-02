// PULSAR — main.js
// Boots the game: reads the seed, wires input, audio and the canvas,
// runs a fixed-step loop, and owns the title / playing / paused /
// game over state machine. Screenshot scenes (?shot=) are applied here.

import { ARENA } from './config.js';
import { createWorld, startRun, stepWorld } from './world.js';
import { renderWorld } from './render.js';
import { applyShotScene, makeRng, seedFromParams } from './shots.js';
import { autopilotInput } from './autopilot.js';
import { attachInput, endFrameInput, pulseHeld, pulseJustPressed, pulseReleased, steerVector, wasKeyPressed } from './input.js';
import { isMuted, toggleMute, unlockAudio } from './audio.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const seed = seedFromParams(params, 20261202);
const rng = makeRng(seed);

const canvas = document.getElementById('game');
canvas.width = ARENA.width * 2;
canvas.height = ARENA.height * 2;
const ctx = canvas.getContext('2d');

attachInput(canvas);

let world = createWorld(seed);
try {
  const saved = Number.parseInt(window.localStorage.getItem('pulsar-best') || '', 10);
  if (Number.isFinite(saved)) world.best = saved;
} catch {
  // Best score is a nicety; a browser that blocks storage still plays.
}
world = applyShotScene(world, params, rng);

let lastTime = 0;
let accumulator = 0;

function saveBest() {
  try {
    window.localStorage.setItem('pulsar-best', String(world.best));
  } catch {
    // See above.
  }
}

function frameInput() {
  if (world.autopilot && world.mode === 'playing') return autopilotInput(world);
  return {
    steer: steerVector(),
    pulseHeld: pulseHeld(),
    pulseReleased: pulseReleased(),
    pulsePressed: pulseJustPressed(),
  };
}

function handleMetaKeys() {
  if (wasKeyPressed('KeyM')) {
    toggleMute();
    document.getElementById('mute').textContent = isMuted() ? 'MUTED — M' : 'SOUND — M';
  }
  if (wasKeyPressed('KeyP') && (world.mode === 'playing' || world.mode === 'paused')) {
    world.mode = world.mode === 'playing' ? 'paused' : 'playing';
  }
  if (wasKeyPressed('Enter') || wasKeyPressed('KeyR')) {
    if (world.mode === 'title' || world.mode === 'gameover') {
      world = startRun(world);
      saveBest();
    }
  }
  if (world.mode === 'title' && pulseJustPressed()) {
    unlockAudio();
    world = startRun(world);
  } else if (world.mode === 'gameover' && pulseJustPressed()) {
    world = startRun(world);
  }
  if (pulseJustPressed()) unlockAudio();
}

function loop(timestamp) {
  requestAnimationFrame(loop);
  const now = timestamp / 1000;
  if (!lastTime) lastTime = now;
  let dt = now - lastTime;
  lastTime = now;
  if (dt > 0.25) dt = 0.25; // a tab that slept must not fast-forward the run
  handleMetaKeys();
  if (world.mode === 'playing') {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepWorld(world, frameInput(), rng, STEP);
      accumulator -= STEP;
      if (world.mode !== 'playing') {
        accumulator = 0;
        break;
      }
    }
    if (world.mode === 'gameover') saveBest();
  }
  renderWorld(ctx, world, now);
  endFrameInput();
}

window.addEventListener('error', (e) => {
  const el = document.getElementById('debug');
  if (el) el.textContent = `ERROR: ${e.message}`;
});

// A read-only handle for play-testing: score, wave, mode, lives.
window.__pulsarState = () => ({
  mode: world.mode,
  score: world.score,
  wave: world.wave,
  lives: world.lives,
  kills: world.kills,
  enemies: world.enemies.length,
  time: world.time,
});

requestAnimationFrame(loop);
