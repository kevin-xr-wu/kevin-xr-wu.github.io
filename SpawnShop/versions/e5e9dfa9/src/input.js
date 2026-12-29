// Keyboard, touch and mouse all end up as one direction: { x, y }, with a length
// of 1 when moving and 0 when still.

export const KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export const STILL = Object.freeze({ x: 0, y: 0 });

// Sizes in CSS pixels, so they match a real thumb on any screen.
const STICK_DEAD_ZONE = 8;
export const STICK_RADIUS = 44;

function unit(x, y) {
  const length = Math.hypot(x, y);
  return length === 0 ? STILL : { x: x / length, y: y / length };
}

export function keysToDirection(held) {
  // Holding both D and the right arrow still counts once.
  const ways = new Set([...held].filter((code) => KEYS[code]).map((code) => KEYS[code].join()));
  const on = (way) => (ways.has(way) ? 1 : 0);
  return unit(on('1,0') - on('-1,0'), on('0,1') - on('0,-1'));
}

// A stick that appears wherever the thumb lands. When the thumb goes past the
// edge, the stick comes along, so turning back is always a short move.
export function createStick() {
  let base = null;
  let thumb = null;
  return {
    press(x, y) {
      base = { x, y };
      thumb = { x, y };
    },
    drag(x, y) {
      if (!base) return;
      thumb = { x, y };
      const dx = x - base.x;
      const dy = y - base.y;
      const past = Math.hypot(dx, dy) - STICK_RADIUS;
      if (past > 0) {
        const dir = unit(dx, dy);
        base = { x: base.x + dir.x * past, y: base.y + dir.y * past };
      }
    },
    release() {
      base = null;
      thumb = null;
    },
    get state() {
      return base && { base, thumb };
    },
    get direction() {
      if (!base) return STILL;
      const dx = thumb.x - base.x;
      const dy = thumb.y - base.y;
      return Math.hypot(dx, dy) < STICK_DEAD_ZONE ? STILL : unit(dx, dy);
    },
  };
}

export function createInput(surface) {
  const held = new Set();
  const stick = createStick();
  let pointer = null;

  window.addEventListener('keydown', (event) => {
    if (!KEYS[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));

  surface.addEventListener('pointerdown', (event) => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    surface.setPointerCapture(pointer);
    stick.press(event.clientX, event.clientY);
  });
  surface.addEventListener('pointermove', (event) => {
    if (event.pointerId === pointer) stick.drag(event.clientX, event.clientY);
  });
  const letGo = (event) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    stick.release();
  };
  surface.addEventListener('pointerup', letGo);
  surface.addEventListener('pointercancel', letGo);

  // Keys released while another window is in front never send keyup.
  function reset() {
    held.clear();
    pointer = null;
    stick.release();
  }
  window.addEventListener('blur', reset);

  return {
    reset,
    get stick() {
      return stick.state;
    },
    get direction() {
      const fromStick = stick.direction;
      return fromStick === STILL ? keysToDirection(held) : fromStick;
    },
  };
}
