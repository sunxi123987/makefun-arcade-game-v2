// PULSAR — audio.js
// All sound is synthesised with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture (browsers block
// autoplay), and every call is safe before that happens.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, volume, slideTo) {
  if (!ctx || muted) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Sound is garnish: a failed beep never breaks the game.
  }
}

// The pulse: a deep thump that drops in pitch as the ring expands.
export function playPulseSound(charged) {
  tone(charged ? 220 : 180, 0.28, 'sine', 0.30, 55);
  tone(charged ? 440 : 320, 0.12, 'triangle', 0.10, 160);
}

// A kill blip that climbs in pitch with the combo chain.
export function playKillSound(chain) {
  const step = Math.min(chain, 24);
  tone(420 + step * 32, 0.10, 'square', 0.10, 640 + step * 32);
}

// The player is hit: a harsh alarm.
export function playHitSound() {
  tone(160, 0.35, 'sawtooth', 0.25, 60);
  tone(90, 0.30, 'square', 0.18, 40);
}

// A pickup sparkles.
export function playPickupSound() {
  tone(660, 0.09, 'sine', 0.14, 990);
  tone(990, 0.12, 'sine', 0.10, 1320);
}

// Wave cleared: a little rising fanfare.
export function playWaveClearSound() {
  tone(523, 0.12, 'triangle', 0.16);
  setTimeout(() => tone(659, 0.12, 'triangle', 0.16), 90);
  setTimeout(() => tone(784, 0.20, 'triangle', 0.18), 180);
}

// Game over: a falling tone.
export function playGameOverSound() {
  tone(392, 0.5, 'triangle', 0.20, 98);
  tone(196, 0.7, 'sine', 0.16, 49);
}
