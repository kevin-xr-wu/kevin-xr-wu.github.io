// A floor, read from text. Anything outside it counts as wall.

export const TILE = 16;

// What each character stands for. `solid` stops walking and `tall` stops knives. `high` is
// raised ground, which has edges all around it. Only stairs lead up through them. No monster
// arrives on `calm` ground: it's the paths between the rooms of a stage.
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
  '^': { name: 'high', high: true },
  '%': { name: 'edge', solid: true, edge: true },
  '=': { name: 'stairs' },
  x: { name: 'crystals' },
  D: { name: 'gate', solid: true, tall: true },
  m: { name: 'mud' },
  i: { name: 'ice' },
  l: { name: 'lava', solid: true },
  v: { name: 'vent' },
  '-': { name: 'trail', calm: true },
  _: { name: 'verge', calm: true },
  '+': { name: 'street', calm: true },
  '/': { name: 'river', calm: true },
  H: { name: 'building', solid: true, tall: true },
  O: { name: 'abyss', solid: true },
};
const MARKS = { S: 'starts', L: 'ladders', C: 'chests', K: 'riches', V: 'levers', E: 'ways', B: 'bosses', P: 'doors', F: 'rares' };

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
    high: new Uint8Array(cols * rows),
    edge: new Uint8Array(cols * rows),
    calm: new Uint8Array(cols * rows),
    room: new Int16Array(cols * rows).fill(-1), // which room each square is in, from zero. -1 if none
    rooms: 0, // how many there are
    starts: [],
    ladders: [],
    chests: [],
    riches: [],
    levers: [],
    ways: [], // on to the next stage
    bosses: [], // where one waits
    doors: [], // in town
    rares: [], // where the floor's rare thing to gather stands
    gates: [], // each one with the `tiles` it fills. It stands in the middle of its lowest row
    vents: [],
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
      map.high[tile] = kind.high ? 1 : 0;
      map.edge[tile] = kind.edge ? 1 : 0;
      map.calm[tile] = kind.calm ? 1 : 0;
      if (kind.name === 'vent') map.vents.push(tileCentre(x, y));
      if (!kind.solid && !mark) before = character;
    });
  });
  if (map.starts.length === 0) throw new Error('Map has no start (S)');
  checkEdges(map);
  map.rooms = findRooms(map);
  map.gates = findClumps(map, 'gate').map((tiles) => {
    const lowest = Math.floor(Math.max(...tiles) / cols);
    const across = tiles.map((tile) => tile % cols);
    return { tiles, x: ((Math.min(...across) + Math.max(...across) + 1) / 2) * TILE, y: (lowest + 1) * TILE };
  });
  return map;
}

const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// The squares of each group of touching squares that are all this kind of ground.
export function findClumps(map, wanted) {
  const clumps = [];
  const seen = new Set();
  map.ground.forEach((kind, first) => {
    if (kind !== wanted || seen.has(first)) return;
    seen.add(first);
    const clump = [first];
    for (const tile of clump) {
      const tx = tile % map.cols;
      const ty = Math.floor(tile / map.cols);
      for (const [dx, dy] of BESIDE) {
        const next = (ty + dy) * map.cols + tx + dx;
        if (!inside(map, tx + dx, ty + dy) || map.ground[next] !== wanted || seen.has(next)) continue;
        seen.add(next);
        clump.push(next);
      }
    }
    clumps.push(clump);
  });
  return clumps;
}

// A room is any stretch of ground you can walk on without setting foot on a path. A map
// without paths is one large room.
function findRooms({ cols, solid, calm, room }) {
  const isIn = (tile) => !solid[tile] && !calm[tile] && room[tile] < 0;
  let count = 0;
  room.forEach((_, first) => {
    if (!isIn(first)) return;
    room[first] = count;
    const tiles = [first];
    for (const tile of tiles) {
      for (const next of [tile + 1, tile - 1, tile + cols, tile - cols]) {
        if (!isIn(next)) continue;
        room[next] = count;
        tiles.push(next);
      }
    }
    count++;
  });
  return count;
}

// Raised ground can't run straight into low ground, not even at a corner.
function checkEdges({ cols, high, solid, ground }) {
  high.forEach((up, tile) => {
    if (!up) return;
    for (const next of [-cols - 1, -cols, -cols + 1, -1, 1, cols - 1, cols, cols + 1]) {
      const other = tile + next;
      const low = !high[other] && ground[other] !== 'stairs' && (!solid[other] || ground[other] === 'water' || ground[other] === 'lava');
      if (low) throw new Error(`Map row ${Math.floor(tile / cols) + 1} has raised ground with no edge at column ${(tile % cols) + 1}`);
    }
  });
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

const inside = (map, tx, ty) => tx >= 0 && ty >= 0 && tx < map.cols && ty < map.rows;

// Raised ground, and the edge around it.
export const isHigh = (map, tx, ty) => inside(map, tx, ty) && map.high[ty * map.cols + tx] === 1;
export const isEdge = (map, tx, ty) => inside(map, tx, ty) && map.edge[ty * map.cols + tx] === 1;

// The name of what's under a point, or undefined outside the map.
export const groundUnder = (map, { x, y }) => map.ground[tileIndex(map, x, y)];

// Which room a point is in, or -1 on a path between two.
export const roomAt = (map, { x, y }) => map.room[tileIndex(map, x, y)] ?? -1;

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
