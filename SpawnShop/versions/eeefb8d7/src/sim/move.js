// Moving round bodies around square walls. A body is anything with x, y and
// feet, which is its radius on the ground. It gets pushed straight out of the walls it touches, which is what
// makes it slide along them and round their corners.

import { TILE, isSolid } from './map.js';

// `stops` says which squares are walls to it.
export function moveBody(map, body, dx, dy, stops = isSolid) {
  // Short moves only, so nothing fast can jump through a wall.
  const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (body.feet / 2)));
  for (let i = 0; i < parts; i++) {
    body.x += dx / parts;
    body.y += dy / parts;
    pushOutOfWalls(map, body, stops);
  }
}

function pushOutOfWalls(map, body, stops) {
  const radius = body.feet;
  // Deepest wall first. Pushing out of that one usually clears its neighbours
  // too, so the joins between squares never catch.
  for (let tries = 0; tries < 4; tries++) {
    const left = Math.floor((body.x - radius) / TILE);
    const right = Math.floor((body.x + radius) / TILE);
    const top = Math.floor((body.y - radius) / TILE);
    const bottom = Math.floor((body.y + radius) / TILE);
    let deepest = 1e-6;
    let pushX = 0;
    let pushY = 0;
    for (let ty = top; ty <= bottom; ty++) {
      for (let tx = left; tx <= right; tx++) {
        if (!stops(map, tx, ty)) continue;
        const nearX = Math.min(Math.max(body.x, tx * TILE), (tx + 1) * TILE);
        const nearY = Math.min(Math.max(body.y, ty * TILE), (ty + 1) * TILE);
        const dx = body.x - nearX;
        const dy = body.y - nearY;
        const distance = Math.hypot(dx, dy);
        const depth = radius - distance;
        if (distance === 0 || depth <= deepest) continue;
        deepest = depth;
        pushX = (dx / distance) * depth;
        pushY = (dy / distance) * depth;
      }
    }
    if (deepest === 1e-6) return;
    body.x += pushX;
    body.y += pushY;
  }
}
