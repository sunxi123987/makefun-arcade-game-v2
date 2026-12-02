// PULSAR — autopilot.js
// A simple stand-in player for screenshots and attract mode: it flees the
// nearest enemy, drifts toward pickups when it is safe, and fires a pulse
// the moment anything comes inside the ring. It plays the real game —
// same inputs, same rules — so a screenshot is a real frame of play.

import { ARENA, PLAYER } from './config.js';

export function autopilotInput(world) {
  const p = world.player;
  let fx = 0;
  let fy = 0;
  // Flee the nearest threat, weighted by how close it is.
  let nearest = null;
  let nearestDist = Infinity;
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = enemy;
    }
  }
  if (nearest && nearestDist < 320) {
    const w = 1 - nearestDist / 320;
    fx += ((p.x - nearest.x) / nearestDist) * w;
    fy += ((p.y - nearest.y) / nearestDist) * w;
  }
  // Drift back toward the middle of the arena when nothing threatens.
  fx += (ARENA.width / 2 - p.x) / ARENA.width * 0.35;
  fy += (ARENA.height / 2 - p.y) / ARENA.height * 0.35;
  // A nearby pickup is worth a small detour.
  for (const pk of world.pickups) {
    const d = Math.hypot(pk.x - p.x, pk.y - p.y);
    if (d < 160) {
      fx += ((pk.x - p.x) / d) * 0.4;
      fy += ((pk.y - p.y) / d) * 0.4;
    }
  }
  const len = Math.hypot(fx, fy);
  const steer = len > 0.01 ? { x: fx / len, y: fy / len } : { x: 0, y: 0 };
  // Fire when anything is inside the ring's reach; charge when the crowd is far.
  const inRange = nearestDist < PLAYER.pulseRadius - 30;
  const crowdNear = world.enemies.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 190);
  return {
    steer,
    pulseHeld: !inRange && crowdNear && p.cooldown <= 0,
    pulseReleased: inRange && p.charging,
    pulsePressed: inRange && p.cooldown <= 0 && !p.charging,
  };
}
