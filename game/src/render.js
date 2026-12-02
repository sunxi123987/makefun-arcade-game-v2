// PULSAR — render.js
// Everything the eye sees: the nebula arena, the pulse rings, the bold
// enemy shapes, the player star, the HUD (score on top, lives in the
// corner, wave number), and the title / pause / game over screens. The
// canvas is drawn at 2x backing resolution so screenshots stay crisp.

import { ARENA, ENEMIES, ORBS, PALETTE, PICKUPS, PLAYER } from './config.js';
import { mulberry32 } from './random.js';

const SCALE = 2;
const stars = [];
{
  const rng = mulberry32(99);
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng() * ARENA.width, y: rng() * ARENA.height, r: 0.6 + rng() * 1.6, tw: rng() * Math.PI * 2 });
  }
}

function drawPolygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEnemyShape(ctx, enemy, time) {
  const def = ENEMIES[enemy.kind];
  const spin = enemy.kind === 'splitter' || enemy.kind === 'brute'
    ? time * 0.6
    : time * 1.2;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.shadowColor = def.glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : def.color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  if (def.shape === 'tri') {
    drawPolygon(ctx, 0, 0, enemy.radius, 3, spin);
  } else if (def.shape === 'dart') {
    // A dart: a long triangle pointing along its travel direction.
    ctx.rotate(Math.atan2(enemy.vy, enemy.vx) || 0);
    ctx.beginPath();
    ctx.moveTo(enemy.radius * 1.4, 0);
    ctx.lineTo(-enemy.radius, enemy.radius * 0.8);
    ctx.lineTo(-enemy.radius * 0.4, 0);
    ctx.lineTo(-enemy.radius, -enemy.radius * 0.8);
    ctx.closePath();
  } else if (def.shape === 'hex') {
    drawPolygon(ctx, 0, 0, enemy.radius, 6, spin);
  } else if (def.shape === 'oct') {
    drawPolygon(ctx, 0, 0, enemy.radius, 8, spin);
  } else {
    drawPolygon(ctx, 0, 0, enemy.radius, 4, spin);
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  // A dark core and two eyes: the face that tells you where it is going.
  ctx.fillStyle = 'rgba(10, 10, 40, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-enemy.radius * 0.16, -enemy.radius * 0.08, 2.6, 0, Math.PI * 2);
  ctx.arc(enemy.radius * 0.16, -enemy.radius * 0.08, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Health pips for the tough kinds, so a brute never surprises you.
  if (enemy.maxHp > 1) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < enemy.maxHp; i++) {
      ctx.globalAlpha = i < enemy.hp ? 1 : 0.25;
      ctx.beginPath();
      ctx.arc(enemy.x - (enemy.maxHp - 1) * 7 + i * 14, enemy.y - enemy.radius - 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = PALETTE.heart;
    ctx.shadowColor = PALETTE.heart;
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, world, time) {
  const p = world.player;
  const blink = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  // The cooldown ring: a bright circle that fills as the pulse recharges.
  const cooldownTotal = 0.85;
  const ready = 1 - Math.min(1, p.cooldown / cooldownTotal);
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius + 11, -Math.PI / 2, -Math.PI / 2 + ready * Math.PI * 2);
  ctx.strokeStyle = ready >= 1 ? PALETTE.playerRing : 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = ready >= 1 ? 4 : 2.5;
  ctx.shadowColor = PALETTE.playerRing;
  ctx.shadowBlur = ready >= 1 ? 12 : 0;
  ctx.stroke();
  ctx.shadowBlur = 0;
  // The charge ring: grows while the player holds the pulse button.
  if (p.charging) {
    const charge = Math.min(1, p.chargeTime / 0.55);
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 4 + charge * 26, 0, Math.PI * 2);
    ctx.strokeStyle = charge >= 1 ? PALETTE.accent : 'rgba(250, 204, 21, 0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // The star itself: a four-point spark with a white-hot core.
  ctx.translate(p.x, p.y);
  ctx.rotate(time * 0.8);
  ctx.shadowColor = PALETTE.playerGlow;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.playerRing;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? PLAYER.radius + 7 : PLAYER.radius * 0.45;
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The aegis shield, when armed, as a pale bubble.
  if (p.shield) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 20, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBackground(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, PALETTE.bgTop);
  grad.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // Soft nebula blobs, drifting almost imperceptibly.
  ctx.globalAlpha = 1;
  for (const [color, cx, cy, r] of [
    [PALETTE.nebulaA, 200, 140, 260],
    [PALETTE.nebulaB, 760, 420, 300],
    [PALETTE.nebulaC, 480, 560, 220],
  ]) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  // Faint grid so motion reads at a glance.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= ARENA.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.height);
  }
  for (let y = 0; y <= ARENA.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.width, y);
  }
  ctx.stroke();
  // Twinkling stars.
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 1.5 + s.tw));
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const p = world.player;
  // Score, dead centre on top, big enough to read when shrunk.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('S C O R E', ARENA.width / 2, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA.width / 2, 72);
  // The combo chain, right under the score.
  if (world.comboMult > 1) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(`CHAIN x${world.comboMult}`, ARENA.width / 2, 100);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.fillRect(ARENA.width / 2 - 60, 108, 120 * Math.max(0, world.chainTimer / 2.0), 5);
  }
  // Lives, top-left corner, as hearts.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < PLAYER.maxLives; i++) {
    drawHeart(ctx, 36 + i * 30, 52, 22, i < world.lives);
  }
  // Active power-ups under the hearts.
  let statusY = 84;
  ctx.font = '700 13px system-ui, sans-serif';
  if (p.tempoTime > 0) {
    ctx.fillStyle = PALETTE.tempo;
    ctx.fillText(`TEMPO ${Math.ceil(p.tempoTime)}s`, 24, statusY);
    statusY += 18;
  }
  if (p.echoArmed) {
    ctx.fillStyle = PALETTE.echo;
    ctx.fillText('ECHO ARMED', 24, statusY);
    statusY += 18;
  }
  if (p.shield) {
    ctx.fillStyle = PALETTE.aegis;
    ctx.fillText('AEGIS', 24, statusY);
  }
  // Wave number, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('W A V E', ARENA.width - 24, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillText(String(world.wave), ARENA.width - 24, 72);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 14px system-ui, sans-serif';
  const left = world.spawn.remaining + world.enemies.length;
  ctx.fillText(left > 0 ? `HOSTILES ${left}` : 'CLEAR!', ARENA.width - 24, 98);
  // First-wave hint at the bottom, gone once the player has the idea.
  if (world.wave === 1 && world.time < 7) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS — MOVE      SPACE / CLICK — PULSE      HOLD TO CHARGE', ARENA.width / 2, ARENA.height - 18);
  }
}

function drawWaveBanner(ctx, world) {
  if (world.waveBanner <= 0) return;
  const alpha = Math.min(1, world.waveBanner / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.playerRing;
  ctx.shadowBlur = 30;
  ctx.fillText(world.waveBannerText, ARENA.width / 2, ARENA.height / 2 - 120);
  ctx.restore();
}

function drawTitleScreen(ctx, world, time) {
  drawBackground(ctx, time);
  // A slow demo ring behind the logo, so the title already shows the game.
  const demoR = 90 + Math.sin(time * 1.4) * 26;
  ctx.beginPath();
  ctx.arc(ARENA.width / 2, 300, demoR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 110px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.playerRing;
  ctx.shadowBlur = 40;
  ctx.fillText('PULSAR', ARENA.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('ONE BUTTON. ONE RING. EVERYTHING BURNS.', ARENA.width / 2, 292);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Steer with WASD or arrows. Hold SPACE or CLICK to charge a pulse,', ARENA.width / 2, 360);
  ctx.fillText('release to burn everything the ring touches.', ARENA.width / 2, 388);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Kills up close pay x3 — POINT BLANK. Chain kills to raise the multiplier.', ARENA.width / 2, 428);
  ctx.fillText('Let them come close. Then burn them.', ARENA.width / 2, 454);
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO START', ARENA.width / 2, 520);
  }
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(`BEST  ${world.best}`, ARENA.width / 2, 560);
  }
  ctx.fillStyle = 'rgba(165, 180, 252, 0.8)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('P — PAUSE      M — MUTE      R — RESTART', ARENA.width / 2, ARENA.height - 24);
}

function drawGameOverScreen(ctx, world) {
  ctx.fillStyle = 'rgba(8, 8, 28, 0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '800 78px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 30;
  ctx.fillText('SIGNAL LOST', ARENA.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', ARENA.width / 2, 268);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 72px system-ui, sans-serif';
  ctx.fillText(String(world.score), ARENA.width / 2, 340);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}  ·  ${world.kills} KILLS`, ARENA.width / 2, 388);
  if (world.lastDeathCause) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`FELLED BY ${world.lastDeathCause}`, ARENA.width / 2, 424);
  }
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST ★', ARENA.width / 2, 462);
  } else if (world.best > 0) {
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(`BEST  ${world.best}`, ARENA.width / 2, 462);
  }
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK — PLAY AGAIN', ARENA.width / 2, 530);
  }
}

export function renderWorld(ctx, world, time) {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 22 : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 22 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(ctx, time);
  if (world.mode === 'title') {
    drawTitleScreen(ctx, world, time);
    ctx.restore();
    return;
  }
  // Pulse rings, under the enemies so the edge stays visible.
  for (const pulse of world.pulses) {
    if (pulse.age < 0) continue;
    const fade = 1 - Math.max(0, pulse.age / pulse.life);
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
    ctx.strokeStyle = pulse.charged
      ? `rgba(250, 204, 21, ${0.95 * fade})`
      : `rgba(34, 211, 238, ${0.9 * fade})`;
    ctx.lineWidth = pulse.charged ? 10 : 7;
    ctx.shadowColor = pulse.charged ? PALETTE.accent : PALETTE.playerRing;
    ctx.shadowBlur = 24;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, Math.max(0, pulse.radius - 14), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(236, 254, 255, ${0.35 * fade})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Pickups.
  for (const pk of world.pickups) {
    const blink = pk.age > PICKUPS.lifetime - 2 && Math.floor(time * 6) % 2 === 0;
    if (blink) continue;
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.shadowBlur = 14;
    if (pk.kind === 'tempo') {
      ctx.shadowColor = PALETTE.tempo;
      ctx.fillStyle = PALETTE.tempo;
      drawPolygon(ctx, 0, 0, 13, 3, time * 2);
      ctx.fill();
    } else if (pk.kind === 'echo') {
      ctx.shadowColor = PALETTE.echo;
      ctx.strokeStyle = PALETTE.echo;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pk.kind === 'aegis') {
      ctx.shadowColor = PALETTE.aegis;
      ctx.strokeStyle = PALETTE.aegis;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.aegis;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.shadowColor = PALETTE.heart;
      drawHeart(ctx, 0, 0, 20, true);
    }
    ctx.restore();
  }
  // Enemies, orbs, particles.
  for (const enemy of world.enemies) drawEnemyShape(ctx, enemy, time);
  for (const orb of world.orbs) {
    ctx.fillStyle = '#fb7185';
    ctx.shadowColor = '#be123c';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, ORBS.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const pt of world.particles) {
    ctx.globalAlpha = 1 - pt.age / pt.life;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, world, time);
  // Floating score text.
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.fillStyle = f.color;
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, world);
  if (world.mode !== 'gameover') drawWaveBanner(ctx, world);
  // Red flash on a hit, so every death has a visible cause.
  if (world.flashRed > 0) {
    ctx.fillStyle = `rgba(244, 63, 94, ${world.flashRed * 0.35})`;
    ctx.fillRect(-30, -30, ARENA.width + 60, ARENA.height + 60);
  }
  if (world.mode === 'gameover') drawGameOverScreen(ctx, world);
  if (world.mode === 'paused') {
    ctx.fillStyle = 'rgba(8, 8, 28, 0.6)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 56px system-ui, sans-serif';
    ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2);
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('PRESS P TO RESUME', ARENA.width / 2, ARENA.height / 2 + 44);
  }
  ctx.restore();
}
