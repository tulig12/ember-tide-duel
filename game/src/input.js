// Keyboard + mouse state, per-player mappings, input buffering.
// A pressed attack is remembered for BUFFER_FRAMES so a move pressed just
// before recovery still comes out.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', dash: 'ShiftLeft',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash', dash: 'ShiftRight',
};

const keysDown = new Set();
const keysPressed = new Set(); // consumed once per frame by the game loop

// Per-player buffered attacks: { move, frame } — frame is the game frame
// the press happened on.
const inputBuffer = { p1: [], p2: [] };

const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

function keyCodeOf(player, action) {
  return (player === 'p1' ? P1_KEYS : P2_KEYS)[action];
}

function held(player, action) {
  return keysDown.has(keyCodeOf(player, action));
}

function pressed(player, action) {
  return keysPressed.has(keyCodeOf(player, action));
}

function bufferAttack(player, move, frame) {
  const buf = inputBuffer[player];
  buf.push({ move, frame });
  if (buf.length > 4) buf.shift();
}

// Take the oldest buffered attack that is still fresh, if any.
function takeBuffered(player, frame) {
  const buf = inputBuffer[player];
  while (buf.length) {
    const b = buf[0];
    if (frame - b.frame > BUFFER_FRAMES) { buf.shift(); continue; }
    buf.shift();
    return b.move;
  }
  return null;
}

function clearBuffers() {
  inputBuffer.p1.length = 0;
  inputBuffer.p2.length = 0;
}

function installInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keysDown.add(e.code);
    keysPressed.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    Game.onKeyDown(e.code);
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('blur', () => keysDown.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (CV_W / r.width);
    mouse.y = (e.clientY - r.top) * (CV_H / r.height);
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = (e.clientX - r.left) * (CV_W / r.width);
    mouse.clickY = (e.clientY - r.top) * (CV_H / r.height);
    mouse.clicked = true;
    Game.onClick(mouse.clickX, mouse.clickY);
  });
}

// Point inside a button rectangle, for the clickable menu.
function insideRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
