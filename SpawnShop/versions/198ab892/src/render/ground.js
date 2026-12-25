// The floor, painted once in large pieces as they come into view.
//
// The map is squares, but the picture shouldn't look like it. So the edge between
// two kinds of ground cuts across the corners of the squares, and wobbles.

import { TILE } from '../sim/map.js';
import { createCanvas, pixelColor, readPixels, writePixels } from './art.js';
import { PALETTE as P } from './palette.js';
import { scatter } from './scatter.js';
import { CLIFF, looseSquares } from './scenery.js';

const PIECE = 256; // game pixels
const MARGIN = 28; // how far around a piece to look, at least the front of a cliff
const WIDE = PIECE + MARGIN * 2;
const CLIFF_ROWS = 24; // the front of a cliff, below the top in its picture
const WALL_SHADE = 5;

const KINDS = ['open', 'path', 'paving', 'water', 'wall'];
const [OPEN, PATH, PAVING, WATER, WALL] = KINDS.keys();

const color = (ramp, step) => pixelColor(P[ramp][step]);
const BANK = [color('grass', 1), color('earth', 2), color('earth', 1), color('earth', 0)];
const ROAD_EDGE = [color('earth', 1), color('earth', 2)];
const SHALLOWS = color('navy', 0);
const CRACK = color('stone', 0);
const THICK_SHADE = color('leaf', 0);

// Each colour one step darker.
const darker = new Map(
  Object.values(P).flatMap((ramp) => ramp.map((hex, step) => [pixelColor(hex), pixelColor(ramp[Math.max(0, step - 1)])])),
);

// A picture in the shade.
export function darkened(image) {
  const picture = readPixels(image);
  picture.pixels.forEach((pixel, i) => {
    picture.pixels[i] = darker.get(pixel) ?? pixel;
  });
  return writePixels(picture);
}

const wobble = createWobble();

export function createGround(map, look, art, scenery) {
  const pieces = new Map();
  const kinds = groundKinds(map);
  const textures = KINDS.map((kind) => readPixels(art[look.ground[kind]]));
  const countX = Math.ceil(map.width / PIECE);
  const countY = Math.ceil(map.height / PIECE);

  function pieceAt(px, py) {
    const key = py * 1000 + px;
    if (!pieces.has(key)) {
      const canvas = paintGround(map, kinds, look, textures, px * PIECE, py * PIECE);
      stampScenery(canvas, scenery, px * PIECE, py * PIECE);
      pieces.set(key, canvas);
    }
    return pieces.get(key);
  }

  // `left` and `top` are where the camera is, in screen pixels.
  return function drawGround(ctx, left, top, { deviceWidth, deviceHeight, scale }) {
    const size = PIECE * scale;
    const firstX = Math.max(0, Math.floor(left / size));
    const firstY = Math.max(0, Math.floor(top / size));
    const lastX = Math.min(Math.floor((left + deviceWidth - 1) / size), countX - 1);
    const lastY = Math.min(Math.floor((top + deviceHeight - 1) / size), countY - 1);
    const before = pieces.size;
    for (let py = firstY; py <= lastY; py++) {
      for (let px = firstX; px <= lastX; px++) {
        ctx.drawImage(pieceAt(px, py), px * size - left, py * size - top, size, size);
      }
    }
    // With time to spare, paint the next piece you could walk to.
    for (let py = Math.max(0, firstY - 1); py <= Math.min(lastY + 1, countY - 1); py++) {
      for (let px = Math.max(0, firstX - 1); px <= Math.min(lastX + 1, countX - 1); px++) {
        if (pieces.size > before) return;
        pieceAt(px, py);
      }
    }
  };
}

// The kind of ground in each square, as a position in KINDS. Ruins stand on the
// paving next to them, if there is any. Landmarks and loose rocks stand in the open.
function groundKinds(map) {
  const loose = new Set(looseSquares(map));
  const paved = (tile) => map.ground[tile] === 'paving';
  return Uint8Array.from(map.ground, (kind, tile) => {
    if (kind === 'ruin') {
      const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => tile + dy * map.cols + dx));
      return around.some(paved) ? PAVING : OPEN;
    }
    return loose.has(tile) ? OPEN : Math.max(OPEN, KINDS.indexOf(kind));
  });
}

// How far each pixel looks to the side, to make edges ragged.
function createWobble() {
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y, cells, seed) => {
    const [u, v] = [(x * cells) / PIECE, (y * cells) / PIECE];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [smooth(u - i), smooth(v - j)];
    const at = (a, b) => scatter(a % cells, b % cells, seed) / 2 ** 32;
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
  const field = (seed) => {
    const out = new Float32Array(PIECE * PIECE);
    for (let y = 0; y < PIECE; y++) {
      for (let x = 0; x < PIECE; x++) {
        const even = x & ~1; // two pixels at a time, like the ground itself
        out[y * PIECE + x] = (noise(even, y, 16, seed) - 0.5) * 11 + (noise(even, y, 64, seed + 1) - 0.5) * 6;
      }
    }
    return out;
  };
  return { x: field(10), y: field(20) };
}

// Which kind of ground shows at a point: the one with the most of it nearby.
function kindNear(map, kinds, x, y) {
  const gx = (x - TILE / 2) / TILE;
  const gy = (y - TILE / 2) / TILE;
  const tx = Math.floor(gx);
  const ty = Math.floor(gy);
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= map.cols || cy >= map.rows ? WALL : kinds[cy * map.cols + cx]);
  const a = at(tx, ty);
  const b = at(tx + 1, ty);
  const c = at(tx, ty + 1);
  const d = at(tx + 1, ty + 1);
  if (a === b && b === c && c === d) return a;
  const fx = gx - tx;
  const fy = gy - ty;
  const wa = (1 - fx) * (1 - fy);
  const wb = fx * (1 - fy);
  const wc = (1 - fx) * fy;
  const wd = fx * fy;
  const share = (kind) => (a === kind ? wa : 0) + (b === kind ? wb : 0) + (c === kind ? wc : 0) + (d === kind ? wd : 0);
  let best = a;
  for (const kind of [b, c, d]) if (share(kind) > share(best)) best = kind;
  return best;
}

function paintGround(map, kinds, look, textures, left, top) {
  // What's where, with a margin so each pixel can see what's next to it.
  const near = new Uint8Array(WIDE * WIDE);
  for (let y = 0; y < WIDE; y++) {
    for (let x = 0; x < WIDE; x++) {
      const wx = left + x - MARGIN;
      const wy = top + y - MARGIN;
      const i = (wy & (PIECE - 1)) * PIECE + (wx & (PIECE - 1));
      near[y * WIDE + x] = kindNear(map, kinds, wx + wobble.x[i], wy + wobble.y[i]);
    }
  }

  const pixels = new Uint32Array(PIECE * PIECE);
  const below = new Uint8Array(WIDE); // how much more wall there is under each pixel
  const cliffs = look.walls === 'cliffs';
  const isBeside = (at, far, kind) => near[at - far] === kind || near[at + far] === kind || near[at - far * WIDE] === kind || near[at + far * WIDE] === kind;
  const isEdge = (at, far) => near[at - far] !== near[at] || near[at + far] !== near[at] || near[at - far * WIDE] !== near[at] || near[at + far * WIDE] !== near[at];
  const depth = (at, most) => {
    // How many pixels down from the top edge of its own kind of ground.
    let down = 0;
    while (down < most && near[at - (down + 1) * WIDE] === near[at]) down++;
    return down;
  };

  for (let y = WIDE - 1; y >= MARGIN; y--) {
    for (let x = MARGIN; x < MARGIN + PIECE; x++) {
      const at = y * WIDE + x;
      const kind = near[at];
      const under = below[x];
      below[x] = kind === WALL ? Math.min(255, under + 1) : 0;
      if (y >= MARGIN + PIECE) continue;

      const wx = left + x - MARGIN;
      const wy = top + y - MARGIN;
      const texture = textures[kind];
      const column = wx & (texture.width - 1);
      const wobbleHere = wobble.x[(wy & (PIECE - 1)) * PIECE + (wx & (PIECE - 1))];
      let pixel = texture.pixels[(wy & ((kind === WALL && cliffs ? 128 : texture.height) - 1)) * texture.width + column];

      if (kind === WALL && cliffs) {
        const front = CLIFF + Math.round(wobble.y[(wx & (PIECE - 1)) + PIECE * 7] / 3);
        if (under < front) {
          const row = Math.floor(((front - 1 - under) / front) * CLIFF_ROWS);
          pixel = texture.pixels[(128 + row) * texture.width + column];
        } else if (isEdge(at, 1)) pixel = darker.get(darker.get(pixel));
        else if (isEdge(at, 2)) pixel = darker.get(pixel);
      } else if (kind === WALL) {
        if (isEdge(at, 2)) pixel = THICK_SHADE;
      } else if (kind === WATER) {
        const down = depth(at, BANK.length);
        if (down < BANK.length) pixel = BANK[down];
        else if (isEdge(at, 2)) pixel = SHALLOWS;
      } else if (kind === PATH) {
        if (near[at - 3 * WIDE] !== PATH) pixel = ROAD_EDGE[0];
        else if (isEdge(at, 2)) pixel = ROAD_EDGE[1];
      } else if (kind === PAVING) {
        if (isEdge(at, 1)) pixel = CRACK;
      } else if (isBeside(at, 2, PATH) || isBeside(at, 1, PAVING) || isBeside(at, 1, WATER)) pixel = darker.get(pixel);

      // Shade at the foot of a wall.
      if (kind !== WALL && kind !== WATER && (near[at - Math.max(1, WALL_SHADE + Math.round(wobbleHere / 2)) * WIDE] === WALL || isBeside(at, 1, WALL))) {
        pixel = darker.get(pixel);
      }
      pixels[(y - MARGIN) * PIECE + x - MARGIN] = pixel;
    }
  }
  return writePixels({ width: PIECE, height: PIECE, pixels });
}

function stampScenery(canvas, scenery, left, top) {
  const ctx = canvas.getContext('2d');
  for (const { image, x, y, feetX, feetY } of scenery) {
    const atX = x - feetX - left;
    const atY = y - feetY - top;
    if (atX < PIECE && atY < PIECE && atX + image.width > 0 && atY + image.height > 0) ctx.drawImage(image, atX, atY);
  }
}
