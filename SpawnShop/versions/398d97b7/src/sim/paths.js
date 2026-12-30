// The direction map. It spreads out from the player over the whole floor, and
// leaves an arrow in every square that points along the shortest way back. Every
// monster shares it, so 300 of them cost about the same as 10.

import { TILE, isSolid, tileIndex } from './map.js';

// Straight steps cost 5 and diagonal ones 7, close to the real 1 to 1.41.
const STRAIGHT = 5;
const STEPS = [
  [1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5],
  [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7],
];
const BUCKETS = 8; // one more than the longest step
export const UNREACHABLE = 0xffffffff;

export function createPaths(map) {
  const size = map.cols * map.rows;
  return {
    cost: new Uint32Array(size).fill(UNREACHABLE),
    next: new Int32Array(size).fill(-1), // the square to walk to from here
    buckets: Array.from({ length: BUCKETS }, () => []),
  };
}

// `farthest` is where to stop, in squares walked. Beyond it counts as out of reach.
export function updatePaths(paths, map, x, y, farthest = Infinity) {
  const { cost, next, buckets } = paths;
  const start = tileIndex(map, x, y);
  const mostCost = farthest * STRAIGHT;
  cost.fill(UNREACHABLE);
  next.fill(-1);
  cost[start] = 0;
  buckets[0].push(start);
  let waiting = 1;

  // Squares are handled in order of cost. Each bucket holds one cost at a time.
  for (let now = 0; waiting > 0; now++) {
    const bucket = buckets[now % BUCKETS];
    for (let i = 0; i < bucket.length; i++) {
      const tile = bucket[i];
      waiting--;
      if (cost[tile] !== now) continue; // a shorter way was found meanwhile
      const tx = tile % map.cols;
      const ty = (tile - tx) / map.cols;
      for (const [sx, sy, price] of STEPS) {
        if (isSolid(map, tx + sx, ty + sy)) continue;
        // No cutting across the corner of a wall.
        if (sx !== 0 && sy !== 0 && (isSolid(map, tx + sx, ty) || isSolid(map, tx, ty + sy))) continue;
        const other = tile + sy * map.cols + sx;
        if (now + price >= cost[other] || now + price > mostCost) continue;
        cost[other] = now + price;
        next[other] = tile;
        buckets[(now + price) % BUCKETS].push(other);
        waiting++;
      }
    }
    bucket.length = 0;
  }
}

export function canReach(paths, map, x, y) {
  const tile = tileIndex(map, x, y);
  return tile >= 0 && paths.cost[tile] !== UNREACHABLE;
}

// How far the walk to the player is, in squares.
export function walkFrom(paths, map, x, y) {
  const tile = tileIndex(map, x, y);
  return tile < 0 || paths.cost[tile] === UNREACHABLE ? Infinity : paths.cost[tile] / STRAIGHT;
}

// The point to walk to from here: the middle of the next square on the way to
// the player. Null in the player's own square, or if there is no way.
export function nextPoint(paths, map, x, y) {
  const tile = tileIndex(map, x, y);
  const next = tile < 0 ? -1 : paths.next[tile];
  if (next < 0) return null;
  const tx = next % map.cols;
  return { x: (tx + 0.5) * TILE, y: ((next - tx) / map.cols + 0.5) * TILE };
}
