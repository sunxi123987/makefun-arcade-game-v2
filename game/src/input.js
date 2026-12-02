// PULSAR — input.js
// Keyboard and mouse state, read fresh every frame. The game only ever
// asks: which way is the player steering, is a pulse pressed, was a pulse
// just released, was a key just tapped. Edge detection lives here so the
// world never has to remember last frame's keys.

const keysDown = new Set();
const keysPressed = new Set(); // keys tapped since the last frame was read
const keysReleased = new Set(); // keys let go since the last frame was read
let mouseDown = false;
let mousePressed = false; // a click that started since the last read
let mouseReleased = false;
let mouseX = 0;
let mouseY = 0;

const STEER_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) keysPressed.add(e.code);
    keysDown.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.code);
    if (!e.repeat) keysReleased.add(e.code);
  });
  window.addEventListener('blur', () => keysDown.clear());
  canvas.addEventListener('mousedown', (e) => {
    mouseDown = true;
    mousePressed = true;
    trackMouse(e, canvas);
  });
  window.addEventListener('mouseup', () => {
    if (mouseDown) mouseReleased = true;
    mouseDown = false;
  });
  canvas.addEventListener('mousemove', (e) => trackMouse(e, canvas));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function trackMouse(e, canvas) {
  const rect = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
  mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
}

// Steering as a unit vector (or 0,0 when no steer key is held).
export function steerVector() {
  let x = 0;
  let y = 0;
  for (const code of keysDown) {
    const dir = STEER_KEYS[code];
    if (dir === 'up') y -= 1;
    if (dir === 'down') y += 1;
    if (dir === 'left') x -= 1;
    if (dir === 'right') x += 1;
  }
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

export function pulseHeld() {
  return keysDown.has('Space') || mouseDown;
}

// True once, on the frame the pulse button is released.
export function pulseReleased() {
  return keysReleased.has('Space') || mouseReleased;
}

export function pulseJustPressed() {
  return keysPressed.has('Space') || mousePressed;
}

export function wasKeyPressed(code) {
  return keysPressed.has(code);
}

export function mousePosition() {
  return { x: mouseX, y: mouseY };
}

// Called at the end of every frame: edge flags live for exactly one frame.
export function endFrameInput() {
  keysPressed.clear();
  keysReleased.clear();
  mousePressed = false;
  mouseReleased = false;
}
