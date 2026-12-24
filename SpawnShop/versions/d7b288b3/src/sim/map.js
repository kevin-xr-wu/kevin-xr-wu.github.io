// A floor, read from text. Anything outside it counts as wall.

export const TILE = 16;

// What each character stands for. `solid` stops walking and `tall` stops knives.
// src/maps/README.md explains them all.
export const GROUND = {
  '.': { name: 'open' },
  ',': { name: 'path' },
  ':': { name: 'paving' },
  f: { name: 'flowers' },
  '~': { name: 'water', solid: true },
  '#': { name: 'wall', solid: true, tall: true },
  R: { name: 'ruin', solid: true, tall: true },
  T: { name: 'landmark', solid: true, tall: true },
};
const MARKS = { S: 'starts', L: 'ladders', C: 'chests' };

export function parseMap(text) {
  const lines = text.trim().split('\n').map((line) => line.trim());
  const cols = lines[0].length;
  const rows = lines.length;
  const map = {
    id: fingerprint(lines.join('\n')),
    cols,
    rows,
    width: cols * TILE,
    height: rows * TILE,
    ground: new Array(cols * rows), // the name of what's in each square
    solid: new Uint8Array(cols * rows),
    tall: new Uint8Array(cols * rows),
    starts: [],
    ladders: [],
    chests: [],
  };
  lines.forEach((line, y) => {
    if (line.length !== cols) throw new Error(`Map row ${y + 1} is ${line.length} wide, not ${cols}`);
    let before = '.';
    [...line].forEach((character, x) => {
      const mark = MARKS[character];
      if (mark) map[mark].push(tileCentre(x, y));
      // A mark stands on the same ground as the square to its left.
      const kind = GROUND[mark ? before : character];
      if (!kind) throw new Error(`Map row ${y + 1} has an unknown character: ${character}`);
      const tile = y * cols + x;
      map.ground[tile] = kind.name;
      map.solid[tile] = kind.solid ? 1 : 0;
      map.tall[tile] = kind.tall ? 1 : 0;
      if (!kind.solid && !mark) before = character;
    });
  });
  if (map.starts.length === 0) throw new Error('Map has no start (S)');
  return map;
}

// A short code that changes whenever the map does.
function fingerprint(text) {
  let code = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) code = Math.imul(code ^ text.charCodeAt(i), 0x01000193);
  return (code >>> 0).toString(36);
}

export function tileCentre(tx, ty) {
  return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
}

// Stops walking.
export function isSolid(map, tx, ty) {
  return tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows || map.solid[ty * map.cols + tx] === 1;
}

// Stops anything flying. Knives cross water, for one.
export function isTall(map, tx, ty) {
  return tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows || map.tall[ty * map.cols + tx] === 1;
}

// The square a point is in, as a position in the map's arrays. -1 if outside.
export function tileIndex(map, x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  return tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows ? -1 : ty * map.cols + tx;
}

// True if a straight line between two points crosses nothing that `stops` it
// (isSolid or isTall). Walks the line one square at a time.
export function lineIsClear(map, x0, y0, x1, y1, stops) {
  let tx = Math.floor(x0 / TILE);
  let ty = Math.floor(y0 / TILE);
  const endX = Math.floor(x1 / TILE);
  const endY = Math.floor(y1 / TILE);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  // How far along the line (0 to 1) the next square edge is, each way.
  let nextX = dx === 0 ? Infinity : ((tx + (dx > 0 ? 1 : 0)) * TILE - x0) / dx;
  let nextY = dy === 0 ? Infinity : ((ty + (dy > 0 ? 1 : 0)) * TILE - y0) / dy;
  const perX = dx === 0 ? Infinity : TILE / Math.abs(dx);
  const perY = dy === 0 ? Infinity : TILE / Math.abs(dy);

  let left = Math.abs(endX - tx) + Math.abs(endY - ty);
  if (stops(map, tx, ty)) return false;
  while (left-- > 0) {
    if (nextX < nextY) {
      nextX += perX;
      tx += stepX;
    } else {
      nextY += perY;
      ty += stepY;
    }
    if (stops(map, tx, ty)) return false;
  }
  return true;
}

// The same for something with a width: both of its sides have to get through.
export function pathIsClear(map, x0, y0, x1, y1, radius, stops) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  if (length === 0) return true;
  const sideX = (-(y1 - y0) / length) * radius;
  const sideY = ((x1 - x0) / length) * radius;
  return (
    lineIsClear(map, x0 + sideX, y0 + sideY, x1 + sideX, y1 + sideY, stops) &&
    lineIsClear(map, x0 - sideX, y0 - sideY, x1 - sideX, y1 - sideY, stops)
  );
}
