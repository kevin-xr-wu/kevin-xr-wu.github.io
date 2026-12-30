// Where the trees, brush, rocks, ruins and flowers of a floor go, worked out from
// its map. Everything is { picture, frame, x, y, feetX, feetY }: a picture, and
// the point on the floor where it stands. `dark` ones are where you never go, so
// they stand out less.
//
// `flat` things are painted onto the ground. They never cover more than a sliver
// of a place you can walk, so nothing can hide behind them. `standing` things are
// tall and next to open ground, so whoever is behind them has to be drawn first.

import { TILE, findClumps } from '../sim/map.js';
import { scatter } from './scatter.js';

// `bulk` is the oval that hides what's behind it, and `up` is how far its middle
// is above the feet. `tall` ones always stand, unless they're out of reach.
const TREE = { feetX: 32, feetY: 75, bulk: { up: 47, across: 27, down: 25 } };
const LOW_ROCK = { feetX: 16, feetY: 23, bulk: { up: 10, across: 13, down: 10 } };
export const PLANTS = {
  oak: { picture: 'oak', ...TREE },
  'oak-tall': { picture: 'oak-tall', ...TREE },
  thicket: { picture: 'thicket', feetX: 28, feetY: 37, bulk: { up: 17, across: 26, down: 16 } },
  undergrowth: { picture: 'undergrowth', feetX: 15, feetY: 20, bulk: { up: 9, across: 13, down: 9 } },
  boulder: { picture: 'boulder', ...LOW_ROCK },
  'sandstone-boulder': { picture: 'sandstone-boulder', feetX: 16, feetY: 23, bulk: { up: 9, across: 14, down: 9 } },
  'snowy-boulder': { picture: 'snowy-boulder', ...LOW_ROCK },
  'dry-bush': { picture: 'dry-bush', feetX: 15, feetY: 20, bulk: { up: 9, across: 13, down: 9 } },
  cactus: { picture: 'cactus', feetX: 18, feetY: 49, bulk: { up: 25, across: 15, down: 25 }, tall: true },
  'prickly-pear': { picture: 'cactus', frame: 1, feetX: 20, feetY: 49, bulk: { up: 16, across: 16, down: 19 }, tall: true },
  pine: { picture: 'pine', feetX: 27, feetY: 74, bulk: { up: 38, across: 21, down: 35 }, tall: true },
  stalagmite: { picture: 'stalagmite', feetX: 19, feetY: 50, bulk: { up: 21, across: 13, down: 22 }, tall: true },
  'low-stalagmite': { picture: 'stalagmite', frame: 1, feetX: 20, feetY: 50, bulk: { up: 10, across: 13, down: 10 } },
  willow: { picture: 'willow', ...TREE },
  'dead-tree': { picture: 'dead-tree', ...TREE },
  cattails: { picture: 'cattails', feetX: 19, feetY: 50, bulk: { up: 20, across: 12, down: 20 }, tall: true },
  reeds: { picture: 'cattails', frame: 1, feetX: 20, feetY: 50, bulk: { up: 10, across: 13, down: 10 } },
  topiary: { picture: 'topiary', feetX: 19, feetY: 50, bulk: { up: 22, across: 13, down: 22 }, tall: true },
  'clipped-ball': { picture: 'topiary', frame: 1, feetX: 20, feetY: 50, bulk: { up: 10, across: 13, down: 10 } },
  urn: { picture: 'urn', ...LOW_ROCK },
  basalt: { picture: 'basalt', feetX: 19, feetY: 50, bulk: { up: 21, across: 12, down: 21 }, tall: true },
  'low-basalt': { picture: 'basalt', frame: 1, feetX: 20, feetY: 50, bulk: { up: 9, across: 13, down: 9 } },
  'ice-spike': { picture: 'ice-spike', feetX: 19, feetY: 50, bulk: { up: 21, across: 11, down: 21 }, tall: true },
  'low-ice-spike': { picture: 'ice-spike', frame: 1, feetX: 20, feetY: 50, bulk: { up: 9, across: 13, down: 9 } },
  palm: { picture: 'palm', feetX: 32, feetY: 75, bulk: { up: 46, across: 24, down: 24 }, tall: true },
  'young-palm': { picture: 'palm', frame: 1, feetX: 33, feetY: 75, bulk: { up: 28, across: 17, down: 26 }, tall: true },
  column: { picture: 'broken-column', feetX: 19, feetY: 50, bulk: { up: 20, across: 11, down: 21 }, tall: true },
  'fallen-column': { picture: 'broken-column', frame: 1, feetX: 20, feetY: 48, bulk: { up: 8, across: 13, down: 8 } },
  'small-pine': { picture: 'pine', frame: 1, feetX: 27, feetY: 74, bulk: { up: 35, across: 17, down: 30 }, tall: true },
};
const WALL_PIECES = 3; // then the standing stone, in ruined-wall.png
// What stands in the place of the standing stones on some floors.
export const STONES = {
  'lantern-post': { kinds: 1, feetX: 14, feetY: 44 },
  statue: { kinds: 3, feetX: 16, feetY: 50 },
};
// Large things that take up a block of loose squares, by the picture that has them. `glow` is which of
// them give light in the dark.
export const PIECES = {
  'desert-pieces': { kinds: 3, feetX: 36, feetY: 56 },
  'marsh-pieces': { kinds: 3, feetX: 36, feetY: 57 },
  'city-pieces': { kinds: 3, feetX: 36, feetY: 57 },
  'garden-pieces': { kinds: 3, feetX: 36, feetY: 57 },
  'caves-pieces': { kinds: 3, feetX: 36, feetY: 57, glow: [0, 1] },
  'ember-pieces': { kinds: 3, feetX: 36, feetY: 57 },
  'frozen-pieces': { kinds: 3, feetX: 36, feetY: 57 },
};
const BLOCK = { across: 3, down: 2 }; // squares
const SHORE = 3; // squares from water
const VENT_KINDS = 2;
const FLOWER_KINDS = 4;
const SCRAP_KINDS = 4;
const CRYSTAL_KINDS = 4;
const LOOSE = 8; // squares: a clump of wall up to this size is just rocks and bushes
const DEEP = 62; // game pixels from the middle of a crown to open ground
export const CLIFF = 20; // how much of a cliff's front shows, in game pixels
export const RAISED = 27; // and of raised ground's, which is lower than its two rows of edge

export function placeScenery(map, look) {
  const walls = look.walls === 'woods' ? placeWoods(map, look) : placeTops(map, look);
  const loose = placeLoose(map, look);
  const isTall = (prop) => PLANTS[prop.plant].tall;
  const flat = [...placeFlowers(map), ...placeCrystals(map), ...placeScraps(map, look), ...placeVents(map), ...loose.filter((prop) => !isTall(prop)), ...walls, ...placeStairs(map)];
  const standing = [...placeRuins(map, look), ...placeLandmarks(map, look), ...placePieces(map, look), ...loose.filter(isTall)];
  return { flat: flat.sort((a, b) => a.y - b.y), standing };
}

function kindAt(map, tx, ty) {
  return tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows ? 'wall' : map.ground[ty * map.cols + tx];
}

const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Squares of wall too few to be a wood or a cliff. The ground carries on under them.
export function looseSquares(map) {
  return findClumps(map, 'wall').filter((clump) => clump.length <= LOOSE).flat();
}

// Exactly a block of them: three across and two down.
const blocksOf = (map) =>
  findClumps(map, 'wall').filter((clump) => {
    if (clump.length !== BLOCK.across * BLOCK.down) return false;
    const columns = clump.map((tile) => tile % map.cols);
    return Math.max(...columns) - Math.min(...columns) === BLOCK.across - 1 && Math.max(...clump) - Math.min(...clump) === map.cols + BLOCK.across - 1;
  });

// A wagon, a well, a sunken boat and the like. The ones next to each other in a map are never the same.
function placePieces(map, { pieces }) {
  if (!pieces) return [];
  const { kinds, feetX, feetY } = PIECES[pieces];
  return blocksOf(map).map((clump, i) => {
    const first = Math.min(...clump);
    const x = ((first % map.cols) + BLOCK.across / 2) * TILE;
    const y = (Math.floor(first / map.cols) + BLOCK.down) * TILE;
    return { picture: pieces, frame: (i + map.cols) % kinds, x, y, feetX, feetY };
  });
}

function nearWater(map, tx, ty) {
  for (let dy = -SHORE; dy <= SHORE; dy++) {
    for (let dx = -SHORE; dx <= SHORE; dx++) if (kindAt(map, tx + dx, ty + dy) === 'water') return true;
  }
  return false;
}

// The squares that a large thing stands on. Nothing else grows there.
const takenSquares = (map, { pieces }) => new Set(pieces ? blocksOf(map).flat() : []);

function placeLoose(map, look) {
  const { loose, shore } = look;
  const taken = takenSquares(map, look);
  return looseSquares(map).filter((tile) => !taken.has(tile)).map((tile) => {
    const tx = tile % map.cols;
    const ty = Math.floor(tile / map.cols);
    const n = scatter(tx, ty, 6);
    const kinds = shore && nearWater(map, tx, ty) ? shore : loose;
    const name = kinds[n % kinds.length];
    // A little out of line, so a pile doesn't look like squares.
    return plant(name, tx * TILE + 6 + ((n >>> 4) % 5), ty * TILE + 12 + ((n >>> 8) % 5));
  });
}

const isWall = (map, x, y) => kindAt(map, Math.floor(x / TILE), Math.floor(y / TILE)) === 'wall';

// True if a plant here would stand on a wall and hide nothing but wall.
export function fits(map, name, x, y) {
  const { up, across, down } = PLANTS[name].bulk;
  if (!isWall(map, x - 4, y) || !isWall(map, x + 4, y)) return false;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    // Leaves may stick out a little, or every wood would have a bare edge.
    if (!isWall(map, x + Math.cos(angle) * across * 0.8, y - up + Math.sin(angle) * down * 0.8)) return false;
  }
  return true;
}

// Deep enough in a wood that you can't get near it.
function isDeep(map, x, y) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    if (!isWall(map, x + Math.cos(angle) * DEEP, y - 40 + Math.sin(angle) * DEEP)) return false;
  }
  return true;
}

function plant(name, x, y) {
  const { picture, frame = 0, feetX, feetY } = PLANTS[name];
  return { plant: name, picture, frame, x, y, feetX, feetY };
}

// Rows of trees as close as their crowns allow, with brush where a tree is too big.
function placeWoods(map, look) {
  const { trees, rock } = look;
  const taken = takenSquares(map, look);
  const placed = [];
  for (let row = 0, y = 0; y < map.height + 70; y += 24, row++) {
    for (let x = (row % 2) * 20; x < map.width + 20; x += 40) {
      const n = scatter(x, y);
      const atX = x + (n % 19) - 9;
      const atY = y + ((n >>> 5) % 13) - 6;
      if (taken.has(Math.floor(atY / TILE) * map.cols + Math.floor(atX / TILE))) continue;
      const small = (n >>> 10) % 6 === 0 ? rock : 'undergrowth';
      const name = [trees[(n >>> 14) % trees.length], 'thicket', small].find((each) => fits(map, each, atX, atY));
      if (name) placed.push({ ...plant(name, atX, atY), dark: isDeep(map, atX, atY) });
    }
  }
  return [...placed, ...placeEdging(map, rock)];
}

// Low brush along the edge, so you can see where a wood starts.
function placeEdging(map, rock) {
  const placed = [];
  const loose = new Set(looseSquares(map));
  map.ground.forEach((kind, tile) => {
    if (kind !== 'wall' || loose.has(tile)) return;
    const tx = tile % map.cols;
    const ty = Math.floor(tile / map.cols);
    const [right, left, below, above] = BESIDE.map(([dx, dy]) => kindAt(map, tx + dx, ty + dy) !== 'wall');
    if (!right && !left && !below && !above) return;
    const n = scatter(tx, ty, 1);
    // One square across: too thin for anything but a rock or a bush.
    if ((right && left) || (above && below)) {
      placed.push(plant(n % 2 ? rock : 'undergrowth', (tx + 0.5) * TILE, (ty + 1) * TILE - 1));
      return;
    }
    if (n % 5 < 2) return;
    const name = (n >>> 4) % 7 === 0 ? rock : 'undergrowth';
    const x = tx * TILE + 3 + ((n >>> 8) % 11);
    // As low as it goes: at the front of a wood, or just inside the back of it.
    const y = [15 - ((n >>> 12) % 4), 13, 22, 26].map((down) => ty * TILE + down).find((each) => fits(map, name, x, each));
    if (y !== undefined) placed.push(plant(name, x, y));
  });
  return placed;
}

// What grows and lies on top of the cliffs.
function placeTops(map, { tops }) {
  const placed = [];
  for (let y = 0; y < map.height; y += 48) {
    for (let x = 0; x < map.width; x += 60) {
      const n = scatter(x, y, 2);
      const atX = x + (n % 47);
      const atY = y + ((n >>> 6) % 37);
      if (!isWall(map, atX, atY + CLIFF + 4)) continue;
      const first = tops[(n >>> 12) % tops.length];
      const name = [first, ...tops].find((each) => fits(map, each, atX, atY));
      if (name) placed.push({ ...plant(name, atX, atY), dark: true });
    }
  }
  return placed;
}

// Small things lying about on open ground.
function placeScraps(map, { scraps, mostly }) {
  if (!scraps) return [];
  const placed = [];
  map.ground.forEach((ground, tile) => {
    if (ground !== 'open') return;
    const tx = tile % map.cols;
    const ty = Math.floor(tile / map.cols);
    const n = scatter(tx, ty, 7);
    if (n % 16) return;
    const x = tx * TILE + 3 + ((n >>> 4) % 11);
    const y = ty * TILE + 9 + ((n >>> 8) % 6);
    const kind = n >>> 12;
    const frame = mostly && (n >>> 20) % 8 ? mostly[kind % mostly.length] : kind % SCRAP_KINDS;
    placed.push({ picture: scraps, frame, x, y, feetX: 8, feetY: 14 });
  });
  return placed;
}

function placeFlowers(map) {
  const placed = [];
  map.ground.forEach((kind, tile) => {
    if (kind !== 'flowers') return;
    const tx = tile % map.cols;
    const ty = Math.floor(tile / map.cols);
    const n = scatter(tx, ty, 3);
    // Mostly one colour in each part of a meadow.
    const patch = scatter(Math.floor(tx / 5), Math.floor(ty / 3), 4);
    const frame = (n % 4 === 0 ? n >>> 3 : patch) % FLOWER_KINDS;
    const x = tx * TILE + 3 + ((n >>> 6) % 11);
    const y = ty * TILE + 9 + ((n >>> 10) % 9);
    placed.push({ picture: 'wild-flowers', frame, x, y, feetX: 8, feetY: 14 });
  });
  return placed;
}

// Pale crystals that have come up through the ground.
function placeCrystals(map) {
  const placed = [];
  map.ground.forEach((kind, tile) => {
    if (kind !== 'crystals') return;
    const tx = tile % map.cols;
    const ty = Math.floor(tile / map.cols);
    const n = scatter(tx, ty, 8);
    const x = tx * TILE + 5 + ((n >>> 6) % 7);
    placed.push({ picture: 'crystal-shards', frame: (n >>> 2) % CRYSTAL_KINDS, x, y: ty * TILE + 11 + ((n >>> 10) % 5), feetX: 8, feetY: 14 });
  });
  return placed;
}

// Cracks in the ground that throw up fire. They lie flat, so you can walk over them.
function placeVents(map) {
  return map.vents.map(({ x, y }) => ({ picture: 'ember-vent', frame: scatter(x, y, 9) % VENT_KINDS, x, y, feetX: 20, feetY: 14 }));
}

// Walls in a row are broken masonry. A stone on its own is a standing stone, or what this floor
// has in its place.
function placeRuins(map, { stone }) {
  const placed = [];
  map.ground.forEach((kind, tile) => {
    if (kind !== 'ruin') return;
    const tx = tile % map.cols;
    const ty = Math.floor(tile / map.cols);
    const joined = BESIDE.some(([dx, dy]) => kindAt(map, tx + dx, ty + dy) === 'ruin');
    const [x, y] = [(tx + 0.5) * TILE, (ty + 1) * TILE - 1];
    if (stone && !joined) {
      const { kinds, feetX, feetY } = STONES[stone];
      placed.push({ picture: stone, frame: scatter(tx, ty, 5) % kinds, x, y, feetX, feetY });
      return;
    }
    const frame = joined ? scatter(tx, ty, 5) % WALL_PIECES : WALL_PIECES;
    placed.push({ picture: 'ruined-wall', frame, x, y, feetX: 14, feetY: 36 });
  });
  return placed;
}

// Always three squares wide, through the two rows of edge at the front of raised ground.
function placeStairs(map) {
  return findClumps(map, 'stairs').map((clump) => {
    const top = Math.floor(clump[0] / map.cols);
    return { picture: 'stairs', frame: 0, x: ((clump[0] % map.cols) + 1.5) * TILE, y: (top + 2) * TILE, feetX: 28, feetY: 35 };
  });
}

// One giant thing for each clump of landmark squares.
function placeLandmarks(map, { landmark }) {
  return findClumps(map, 'landmark').map((clump) => {
    const xs = clump.map((at) => at % map.cols);
    const lowest = Math.floor(Math.max(...clump) / map.cols);
    const x = ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * TILE;
    return { picture: landmark, frame: 0, x, y: (lowest + 1) * TILE, feetX: 55, feetY: 93 };
  });
}
