// The game always moves in steps of 1/60 of a second, however fast the screen
// refreshes. Drawing happens once per refresh, part of the way between two steps.

export const STEP = 1 / 60;

// After a long gap (another tab, a slow frame) the game picks up where it left
// off. It never plays more than this many seconds to catch up.
const MAX_CATCH_UP = 0.1;

export function createStepper(step) {
  let saved = 0;
  return {
    // Runs the steps that fit in `elapsed` seconds. Returns how far we are into
    // the next step, from 0 to 1.
    advance(elapsed) {
      saved += Math.min(Math.max(elapsed, 0), MAX_CATCH_UP);
      while (saved >= STEP) {
        step(STEP);
        saved -= STEP;
      }
      return saved / STEP;
    },
  };
}

export function startLoop({ step, draw }) {
  const stepper = createStepper(step);
  let last;
  function frame(now) {
    const alpha = stepper.advance((now - (last ?? now)) / 1000);
    last = now;
    draw(alpha, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
