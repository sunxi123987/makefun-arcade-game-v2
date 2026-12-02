// PULSAR — random.js
// Deterministic randomness: one seeded generator drives every spawn,
// wobble phase and drop roll, so the same ?seed= replays the same game.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry from a list, uniformly, using the seeded generator.
export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A random point just outside one edge of the arena. Enemies never enter
// through the top edge, and never through the HUD strip: the score, lives
// and wave number stay readable in every screenshot.
export function randomEdgePoint(rng, width, height, margin) {
  const side = Math.floor(rng() * 3);
  if (side === 0) return { x: -margin, y: 130 + rng() * (height - 150) };
  if (side === 1) return { x: width + margin, y: 130 + rng() * (height - 150) };
  return { x: rng() * width, y: height + margin };
}
