// A quick way to find who is near whom: every monster is filed under the square
// of a coarse grid it stands in, so only neighbours need comparing.

import { WIDEST } from '../data/monsters.js';
import { isUnder } from './habits.js';

// At least as wide as two monsters that just touch, so one cell each way is enough.
const CELL = Math.max(16, WIDEST * 2);

export function createCrowd(map) {
  const cols = Math.ceil(map.width / CELL);
  const rows = Math.ceil(map.height / CELL);
  return { cols, rows, first: new Int32Array(cols * rows), next: new Int32Array(256), monsters: [] };
}

export function fileCrowd(crowd, monsters) {
  if (crowd.next.length < monsters.length) crowd.next = new Int32Array(monsters.length * 2);
  crowd.monsters = monsters;
  crowd.first.fill(-1);
  for (let i = 0; i < monsters.length; i++) {
    if (isUnder(monsters[i])) continue;
    const cell = Math.floor(monsters[i].y / CELL) * crowd.cols + Math.floor(monsters[i].x / CELL);
    crowd.next[i] = crowd.first[cell];
    crowd.first[cell] = i;
  }
}

// Calls visit(monster) for every monster whose centre could be within `reach`.
// Stops early if visit returns true.
export function visitNear(crowd, x, y, reach, visit) {
  const left = Math.max(0, Math.floor((x - reach) / CELL));
  const right = Math.min(crowd.cols - 1, Math.floor((x + reach) / CELL));
  const top = Math.max(0, Math.floor((y - reach) / CELL));
  const bottom = Math.min(crowd.rows - 1, Math.floor((y + reach) / CELL));
  for (let cy = top; cy <= bottom; cy++) {
    for (let cx = left; cx <= right; cx++) {
      for (let i = crowd.first[cy * crowd.cols + cx]; i >= 0; i = crowd.next[i]) {
        if (visit(crowd.monsters[i])) return;
      }
    }
  }
}

// Adds to pushX and pushY of monsters that overlap, so they spread out instead
// of stacking up.
export function pushApart(crowd) {
  const { cols, rows, first, next, monsters } = crowd;
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      for (let i = first[cy * cols + cx]; i >= 0; i = next[i]) {
        // Each pair once: the rest of this cell, then four of the eight around it.
        pushFrom(monsters, next, i, next[i]);
        if (cx + 1 < cols) pushFrom(monsters, next, i, first[cy * cols + cx + 1]);
        if (cy + 1 === rows) continue;
        if (cx > 0) pushFrom(monsters, next, i, first[(cy + 1) * cols + cx - 1]);
        pushFrom(monsters, next, i, first[(cy + 1) * cols + cx]);
        if (cx + 1 < cols) pushFrom(monsters, next, i, first[(cy + 1) * cols + cx + 1]);
      }
    }
  }
}

const SOFTNESS = 0.4; // how much of an overlap each of the two gives way per step

function pushFrom(monsters, next, i, j) {
  const a = monsters[i];
  for (; j >= 0; j = next[j]) {
    const b = monsters[j];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const room = a.radius + b.radius;
    const square = dx * dx + dy * dy;
    if (square >= room * room) continue;
    let distance = Math.sqrt(square);
    if (distance < 0.01) {
      // Exactly on top of each other. Any direction will do, as long as it's the
      // same one every time the run is played again.
      const angle = i * 2.4;
      dx = Math.cos(angle);
      dy = Math.sin(angle);
      distance = 1;
    }
    const push = ((room - Math.sqrt(square)) * SOFTNESS) / distance;
    a.pushX -= dx * push;
    a.pushY -= dy * push;
    b.pushX += dx * push;
    b.pushY += dy * push;
  }
}
