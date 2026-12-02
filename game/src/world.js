// PULSAR — world.js
// The simulation: one state object and one step function. The player
// steers, charges and fires pulse rings; enemies drift in and hunt; rings
// burn what they touch; kills pay more up close and chain into a combo;
// pickups drop, waves escalate, and three hits end the run. Nothing here
// draws anything — render.js does that from this same state.

import { ARENA, ENEMIES, ORBS, PALETTE, PICKUPS, PLAYER, SCORING, wavePlan } from './config.js';
import { pickWaveEnemy, spawnEnemy, splitIntoMotes, waveSpawnState } from './waves.js';
import { playGameOverSound, playHitSound, playKillSound, playPickupSound, playPulseSound, playWaveClearSound } from './audio.js';

export function createWorld(seed) {
  return {
    seed,
    mode: 'title', // title | playing | paused | gameover
    time: 0,
    score: 0,
    best: 0,
    wave: 1,
    lives: PLAYER.startLives,
    player: {
      x: ARENA.width / 2,
      y: ARENA.height / 2,
      vx: 0,
      vy: 0,
      invulnerable: 0,
      charging: false,
      chargeTime: 0,
      cooldown: 0,
      shield: false,
      tempoTime: 0,
      echoArmed: false,
    },
    enemies: [],
    orbs: [],
    pulses: [], // expanding rings: { x, y, radius, maxRadius, damage, age, life }
    pickups: [], // { kind, x, y, vx, vy, age }
    particles: [], // { x, y, vx, vy, age, life, size, color }
    floaters: [], // floating score text: { x, y, text, color, age, life }
    chain: 0,
    chainTimer: 0,
    comboMult: 1,
    spawn: waveSpawnState(1),
    betweenWaves: 0,
    waveBanner: 0, // seconds of big WAVE N text left
    waveBannerText: '',
    shake: 0,
    flashRed: 0,
    lastDeathCause: '',
    kills: 0,
    autopilot: false,
  };
}

export function startRun(world) {
  const fresh = createWorld(world.seed);
  fresh.best = world.best;
  fresh.mode = 'playing';
  fresh.autopilot = world.autopilot;
  fresh.waveBanner = 2.0;
  fresh.waveBannerText = 'WAVE 1';
  return fresh;
}

// A fresh wave begins: refill the spawn queue and announce it.
export function beginWave(world, wave) {
  world.wave = wave;
  world.spawn = waveSpawnState(wave);
  world.waveBanner = 2.0;
  world.waveBannerText = `WAVE ${wave}`;
}

function addScore(world, base, x, y, label) {
  const dist = Math.hypot(x - world.player.x, y - world.player.y);
  const rangeMult = dist <= SCORING.pointBlankRange
    ? SCORING.pointBlankMult
    : dist <= SCORING.closeRange ? SCORING.closeMult : 1;
  const gained = base * rangeMult * world.comboMult;
  world.score += gained;
  const tag = rangeMult === SCORING.pointBlankMult ? 'POINT BLANK' : rangeMult === SCORING.closeMult ? 'CLOSE' : '';
  world.floaters.push({
    x, y,
    text: `+${gained}${tag ? ' ' + tag : ''}`,
    color: tag ? PALETTE.accent : PALETTE.text,
    age: 0, life: 1.1,
  });
}

function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      age: 0, life: 0.5 + Math.random() * 0.4,
      size: 2 + Math.random() * 4, color,
    });
  }
}

function dropPickup(world, rng, x, y) {
  const roll = rng();
  let kind = null;
  if (roll < PICKUPS.heartChance) kind = 'heart';
  else if (roll < PICKUPS.heartChance + PICKUPS.aegisChance) kind = 'aegis';
  else if (roll < PICKUPS.heartChance + PICKUPS.aegisChance + PICKUPS.echoChance) kind = 'echo';
  else if (roll < PICKUPS.heartChance + PICKUPS.aegisChance + PICKUPS.echoChance + PICKUPS.tempoChance) kind = 'tempo';
  if (!kind) return;
  world.pickups.push({ kind, x, y, vx: (rng() - 0.5) * 40, vy: (rng() - 0.5) * 40, age: 0 });
}

function killEnemy(world, rng, enemy, cause) {
  const def = ENEMIES[enemy.kind];
  world.kills++;
  world.chain++;
  world.chainTimer = SCORING.comboWindow;
  world.comboMult = Math.min(SCORING.comboMax, 1 + Math.floor(world.chain / SCORING.comboKillsPerStep));
  addScore(world, def.score, enemy.x, enemy.y);
  burstParticles(world, enemy.x, enemy.y, def.color, enemy.kind === 'brute' ? 26 : 12, 240);
  playKillSound(world.chain);
  if (enemy.kind === 'splitter') {
    world.enemies.push(...splitIntoMotes(rng, enemy));
  }
  dropPickup(world, rng, enemy.x, enemy.y);
  world.shake = Math.max(world.shake, enemy.kind === 'brute' ? 0.35 : 0.12);
}

function firePulse(world, charged) {
  const p = world.player;
  const cooldown = PLAYER.pulseCooldown * (p.tempoTime > 0 ? PICKUPS.tempoFactor : 1);
  p.cooldown = cooldown;
  const maxRadius = charged ? PLAYER.chargedRadius : PLAYER.pulseRadius;
  world.pulses.push({
    x: p.x, y: p.y, radius: 8, maxRadius,
    damage: charged ? PLAYER.chargedDamage : 1,
    age: 0, life: PLAYER.pulseGrowTime, charged,
  });
  playPulseSound(charged);
  if (p.echoArmed) {
    p.echoArmed = false;
    world.pulses.push({
      x: p.x, y: p.y, radius: 8, maxRadius: maxRadius * 0.8,
      damage: 1, age: -0.22, life: PLAYER.pulseGrowTime, charged: false, echo: true,
    });
  }
}

function hurtPlayer(world, cause) {
  const p = world.player;
  if (p.invulnerable > 0 || world.mode !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invulnerable = 1.2;
    world.floaters.push({ x: p.x, y: p.y - 30, text: 'AEGIS HELD', color: PALETTE.aegis, age: 0, life: 1.2 });
    playHitSound();
    return;
  }
  world.lives--;
  world.lastDeathCause = cause;
  world.flashRed = 0.5;
  world.shake = 0.5;
  world.chain = 0;
  world.comboMult = 1;
  burstParticles(world, p.x, p.y, PALETTE.danger, 24, 300);
  playHitSound();
  // The hit fires an emergency pulse so the death is never a cheap pile-on.
  world.pulses.push({
    x: p.x, y: p.y, radius: 8, maxRadius: PLAYER.hitClearRadius,
    damage: 2, age: 0, life: PLAYER.pulseGrowTime, charged: false, emergency: true,
  });
  if (world.lives <= 0) {
    world.mode = 'gameover';
    world.best = Math.max(world.best, world.score);
    playGameOverSound();
  } else {
    p.invulnerable = PLAYER.invulnerableTime;
  }
}

function applyPickup(world, pickup) {
  const p = world.player;
  if (pickup.kind === 'tempo') {
    p.tempoTime = PICKUPS.tempoDuration;
    world.floaters.push({ x: p.x, y: p.y - 30, text: 'TEMPO UP', color: PALETTE.tempo, age: 0, life: 1.2 });
  } else if (pickup.kind === 'echo') {
    p.echoArmed = true;
    world.floaters.push({ x: p.x, y: p.y - 30, text: 'ECHO ARMED', color: PALETTE.echo, age: 0, life: 1.2 });
  } else if (pickup.kind === 'aegis') {
    p.shield = true;
    world.floaters.push({ x: p.x, y: p.y - 30, text: 'AEGIS UP', color: PALETTE.aegis, age: 0, life: 1.2 });
  } else if (pickup.kind === 'heart') {
    world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
    world.floaters.push({ x: p.x, y: p.y - 30, text: '+1 LIFE', color: PALETTE.heart, age: 0, life: 1.2 });
  }
  playPickupSound();
}

// One fixed step of the simulation. `input` is the frame's control state:
// { steer: {x,y}, pulseHeld, pulseReleased, pulsePressed }.
export function stepWorld(world, input, rng, dt) {
  if (world.mode !== 'playing') return;
  world.time += dt;
  const p = world.player;

  // --- timers ---
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.tempoTime = Math.max(0, p.tempoTime - dt);
  world.chainTimer -= dt;
  if (world.chainTimer <= 0) {
    world.chain = 0;
    world.comboMult = 1;
  }
  world.waveBanner = Math.max(0, world.waveBanner - dt);
  world.flashRed = Math.max(0, world.flashRed - dt);
  world.shake = Math.max(0, world.shake - dt);

  // --- steering (same-frame response, no acceleration smoothing) ---
  const slow = p.charging ? PLAYER.chargeSlow : 1;
  p.x += input.steer.x * PLAYER.speed * slow * dt;
  p.y += input.steer.y * PLAYER.speed * slow * dt;
  p.x = Math.max(PLAYER.radius, Math.min(ARENA.width - PLAYER.radius, p.x));
  // The top strip holds the HUD, so the player never hides behind it —
  // and enemies chasing the player stay out of it too.
  p.y = Math.max(120, Math.min(ARENA.height - PLAYER.radius, p.y));

  // --- charging and firing a pulse ---
  if (input.pulsePressed && p.cooldown <= 0 && !p.charging) {
    p.charging = true;
    p.chargeTime = 0;
  }
  if (p.charging) {
    p.chargeTime += dt;
    if (input.pulseReleased || p.chargeTime >= PLAYER.chargeTime * 1.6) {
      firePulse(world, p.chargeTime >= PLAYER.chargeTime);
      p.charging = false;
      p.chargeTime = 0;
    }
  }

  // --- pulses expand and burn what their edge touches ---
  for (const pulse of world.pulses) {
    pulse.age += dt;
    const t = Math.max(0, pulse.age / pulse.life);
    pulse.radius = 8 + (pulse.maxRadius - 8) * Math.min(1, t);
    if (pulse.age < 0) continue;
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0 || enemy.dead || enemy.grace > 0) continue;
      const d = Math.hypot(enemy.x - pulse.x, enemy.y - pulse.y);
      if (Math.abs(d - pulse.radius) <= enemy.radius + 10 && !enemy.hitBy?.has(pulse)) {
        (enemy.hitBy ??= new Set()).add(pulse);
        enemy.hp -= pulse.damage;
        enemy.flash = 0.12;
        if (enemy.hp <= 0) {
          enemy.dead = true;
          killEnemy(world, rng, enemy, 'pulse');
        }
      }
    }
    for (const orb of world.orbs) {
      if (orb.dead) continue;
      const d = Math.hypot(orb.x - pulse.x, orb.y - pulse.y);
      if (Math.abs(d - pulse.radius) <= ORBS.radius + 8) {
        orb.dead = true;
        addScore(world, ORBS.score, orb.x, orb.y);
        burstParticles(world, orb.x, orb.y, '#fb7185', 5, 140);
      }
    }
  }
  world.pulses = world.pulses.filter((pulse) => pulse.age < pulse.life + 0.15);
  world.enemies = world.enemies.filter((e) => !e.dead);

  // --- spawning ---
  if (world.spawn.remaining > 0) {
    world.spawn.timer -= dt;
    if (world.spawn.timer <= 0) {
      world.spawn.timer = world.spawn.interval;
      world.spawn.remaining--;
      world.enemies.push(spawnEnemy(rng, pickWaveEnemy(rng, world.wave), world.wave));
    }
  }

  // --- enemies hunt the player ---
  for (const enemy of world.enemies) {
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.grace = Math.max(0, (enemy.grace || 0) - dt);
    const def = ENEMIES[enemy.kind];
    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    let vx = (dx / dist) * enemy.speed;
    let vy = (dy / dist) * enemy.speed;
    // Darters zigzag; spitters hold a firing distance instead of closing in.
    if (enemy.kind === 'darter') {
      const wob = Math.sin(world.time * enemy.wobbleSpeed + enemy.wobblePhase) * 90;
      vx += (-dy / dist) * wob;
      vy += (dx / dist) * wob;
    } else if (enemy.kind === 'spitter') {
      if (dist < 240) { vx = -vx * 0.8; vy = -vy * 0.8; }
      else if (dist > 320) { /* keep closing in */ }
      else { vx *= 0.25; vy *= 0.25; }
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0 && dist < 520) {
        enemy.fireTimer = 2.4 + rng() * 0.8;
        world.orbs.push({
          x: enemy.x, y: enemy.y,
          vx: (dx / dist) * ORBS.speed, vy: (dy / dist) * ORBS.speed,
          age: 0,
        });
      }
    } else {
      const wob = Math.sin(world.time * enemy.wobbleSpeed + enemy.wobblePhase) * 22;
      vx += (-dy / dist) * wob;
      vy += (dx / dist) * wob;
    }
    if (enemy.burstTime > 0) {
      enemy.burstTime -= dt;
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
    } else {
      enemy.x += vx * dt;
      enemy.y += vy * dt;
    }
    enemy.x = Math.max(-80, Math.min(ARENA.width + 80, enemy.x));
    enemy.y = Math.max(-80, Math.min(ARENA.height + 80, enemy.y));
    // Touching the player hurts — and the cause is named on the game over screen.
    if (dist < enemy.radius + PLAYER.radius - 2) {
      hurtPlayer(world, enemy.kind.toUpperCase());
      if (world.mode !== 'playing') return;
      // Shove the enemy back so one touch is one hit, not a blender.
      enemy.x -= (dx / dist) * 60;
      enemy.y -= (dy / dist) * 60;
    }
  }

  // --- enemy orbs drift and fade ---
  for (const orb of world.orbs) {
    orb.age += dt;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (Math.hypot(orb.x - p.x, orb.y - p.y) < ORBS.radius + PLAYER.radius - 2) {
      orb.dead = true;
      hurtPlayer(world, 'ORB');
      if (world.mode !== 'playing') return;
    }
  }
  world.orbs = world.orbs.filter((o) => !o.dead && o.age < 8 && o.x > -40 && o.x < ARENA.width + 40 && o.y > -40 && o.y < ARENA.height + 40);

  // --- pickups drift, age out, and get collected ---
  for (const pickup of world.pickups) {
    pickup.age += dt;
    pickup.x += pickup.vx * dt;
    pickup.y += pickup.vy * dt;
    pickup.vx *= 0.98;
    pickup.vy *= 0.98;
    const d = Math.hypot(pickup.x - p.x, pickup.y - p.y);
    if (d < PICKUPS.magnetRadius) {
      pickup.x += ((p.x - pickup.x) / d) * 260 * dt;
      pickup.y += ((p.y - pickup.y) / d) * 260 * dt;
    }
    if (d < PLAYER.radius + 16) {
      pickup.dead = true;
      applyPickup(world, pickup);
    }
  }
  world.pickups = world.pickups.filter((pk) => !pk.dead && pk.age < PICKUPS.lifetime);

  // --- particles and floating text age out ---
  for (const pt of world.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
  }
  world.particles = world.particles.filter((pt) => pt.age < pt.life);
  for (const f of world.floaters) {
    f.age += dt;
    f.y -= 34 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.age < f.life);

  // --- wave cleared? ---
  if (world.spawn.remaining === 0 && world.enemies.length === 0 && world.mode === 'playing') {
    if (world.betweenWaves <= 0) {
      const bonus = SCORING.waveClearBonus + SCORING.waveClearPerWave * world.wave;
      world.score += bonus;
      world.floaters.push({
        x: ARENA.width / 2, y: ARENA.height / 2 - 60,
        text: `WAVE ${world.wave} CLEAR  +${bonus}`,
        color: PALETTE.accent, age: 0, life: 2.0,
      });
      playWaveClearSound();
      world.betweenWaves = 2.5;
    }
  }
  if (world.betweenWaves > 0) {
    world.betweenWaves -= dt;
    if (world.betweenWaves <= 0) beginWave(world, world.wave + 1);
  }
}
