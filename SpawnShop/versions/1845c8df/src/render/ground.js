// The floor, painted once in large pieces as they come into view.
//
// The map is squares, but the picture shouldn't look like it. So the edge between
// two kinds of ground cuts across the corners of the squares, and wobbles.

import { TILE } from '../sim/map.js';
import { createCanvas, pixelColor, readPixels, writePixels } from './art.js';
import { PALETTE as P } from './palette.js';
import { scatter } from './scatter.js';
import { CLIFF, RAISED, looseSquares } from './scenery.js';

const PIECE = 256; // game pixels
const MARGIN = 36; // how far around a piece to look, more than any front of a cliff
const WIDE = PIECE + MARGIN * 2;
const CLIFF_ROWS = 24; // the front of a cliff, below the top in its picture
const WALL_SHADE = 5;

const KINDS = ['open', 'path', 'paving', 'water', 'wall', 'high', 'mud', 'ice', 'lava'];
const [OPEN, PATH, PAVING, WATER, WALL, HIGH, MUD, ICE, LAVA] = KINDS.keys();
const MOST_PIECES = 64; // kept, about 16 MB. A large screen shows 12

const color = (ramp, step) => pixelColor(P[ramp][step]);
const BANK = [P.grass[1], P.earth[2], P.earth[1], P.earth[0]];
const LAVA_BANK = [color('stone', 0), color('outline', 0), color('outline', 0), color('flame', 0)];
const HOT = [color('flame', 2), color('flame', 0)]; // the edge of the lava, and of the ground next to it
const FROST = [color('snow', 1), color('snow', 3)];
const ROAD_EDGE = [color('earth', 1), color('earth', 2)];
const SHALLOWS = color('navy', 0);
const CRACK = color('stone', 0);
const THICK_SHADE = color('leaf', 0);

// Each colour a step darker or lighter.
const shifted = (by) =>
  new Map(
    Object.values(P).flatMap((ramp) => ramp.map((hex, step) => [pixelColor(hex), pixelColor(ramp[Math.min(Math.max(0, step + by), ramp.length - 1)])])),
  );
const darker = shifted(-1);
const lighter = shifted(1);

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
  const pieces = new Map(); // the ones that were painted, by where they are
  let painted = 0; // in all
  const kinds = groundKinds(map);
  // Raised ground is the same as low ground, but nearer the light.
  const textures = KINDS.map((kind) => readPixels(art[look.ground[kind === 'high' ? 'open' : kind]]));
  textures[HIGH].pixels = textures[HIGH].pixels.map((pixel) => lighter.get(pixel) ?? pixel);
  const front = readPixels(art[look.front]);
  const countX = Math.ceil(map.width / PIECE);
  const countY = Math.ceil(map.height / PIECE);

  function pieceAt(px, py) {
    const key = py * 1000 + px;
    if (!pieces.has(key)) {
      const canvas = paintGround(map, kinds, look, textures, front, px * PIECE, py * PIECE);
      stampScenery(canvas, scenery, px * PIECE, py * PIECE);
      painted++;
      pieces.set(key, canvas);
      if (pieces.size > MOST_PIECES) pieces.delete(pieces.keys().next().value);
      return canvas;
    }
    // The one that was last used goes to the back, so the first is always the one to forget.
    const piece = pieces.get(key);
    pieces.delete(key);
    pieces.set(key, piece);
    return piece;
  }

  // `left` and `top` are where the camera is, in screen pixels.
  return function drawGround(ctx, left, top, { deviceWidth, deviceHeight, scale }) {
    const size = PIECE * scale;
    const firstX = Math.max(0, Math.floor(left / size));
    const firstY = Math.max(0, Math.floor(top / size));
    const lastX = Math.min(Math.floor((left + deviceWidth - 1) / size), countX - 1);
    const lastY = Math.min(Math.floor((top + deviceHeight - 1) / size), countY - 1);
    const before = painted;
    for (let py = firstY; py <= lastY; py++) {
      for (let px = firstX; px <= lastX; px++) {
        ctx.drawImage(pieceAt(px, py), px * size - left, py * size - top, size, size);
      }
    }
    // With time to spare, paint the next piece you could walk to.
    for (let py = Math.max(0, firstY - 1); py <= Math.min(lastY + 1, countY - 1); py++) {
      for (let px = Math.max(0, firstX - 1); px <= Math.min(lastX + 1, countX - 1); px++) {
        if (painted > before) return;
        pieceAt(px, py);
      }
    }
  };
}

// The kind of ground in each square, as a position in KINDS. Ruins, gates and buildings stand on the
// paving next to them, if there is any. Landmarks and loose rocks stand in the open. All of
// these can be on raised ground too, which includes its edges and its stairs.
function groundKinds(map) {
  const loose = new Set(looseSquares(map));
  const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => dy * map.cols + dx));
  const stands = (kind, tile) => kind === 'ruin' || kind === 'gate' || kind === 'landmark' || kind === 'building' || loose.has(tile);
  const kinds = Uint8Array.from(map.ground, (kind, tile) => {
    if (kind === 'edge' || kind === 'stairs') return HIGH;
    if (kind === 'trail') return PATH;
    if (kind === 'street') return PAVING;
    if (kind === 'river') return ICE;
    if (kind === 'abyss') return PAVING; // its picture lies over this
    if ((kind === 'ruin' || kind === 'gate' || kind === 'building') && around.some((by) => map.ground[tile + by] === 'paving')) return PAVING;
    return stands(kind, tile) ? OPEN : Math.max(OPEN, KINDS.indexOf(kind));
  });
  // From the edge of a landmark to its middle takes two rounds.
  for (let round = 0; round < 3; round++) {
    const before = kinds.slice();
    map.ground.forEach((kind, tile) => {
      if (stands(kind, tile) && around.some((by) => before[tile + by] === HIGH)) kinds[tile] = HIGH;
    });
  }
  return kinds;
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
  // What's at the edge of the map goes on past it, so a path leads right off it.
  const at = (cx, cy) => kinds[Math.min(Math.max(0, cy), map.rows - 1) * map.cols + Math.min(Math.max(0, cx), map.cols - 1)];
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

function paintGround(map, kinds, look, textures, face, left, top) {
  const { ragged = 1 } = look;
  // What's where, with a margin so each pixel can see what's next to it.
  const near = new Uint8Array(WIDE * WIDE);
  for (let y = 0; y < WIDE; y++) {
    for (let x = 0; x < WIDE; x++) {
      const wx = left + x - MARGIN;
      const wy = top + y - MARGIN;
      const i = (wy & (PIECE - 1)) * PIECE + (wx & (PIECE - 1));
      near[y * WIDE + x] = kindNear(map, kinds, wx + wobble.x[i] * ragged, wy + wobble.y[i] * ragged);
    }
  }

  const pixels = new Uint32Array(PIECE * PIECE);
  const below = new Uint8Array(WIDE); // how much more of the same ground there is under each pixel
  const kindBelow = new Uint8Array(WIDE);
  const foot = new Uint8Array(WIDE); // what comes after that
  const cliffs = look.walls === 'cliffs';
  const bank = (look.bank ?? BANK).map((hex) => pixelColor(hex));
  const isBeside = (at, far, kind) => near[at - far] === kind || near[at + far] === kind || near[at - far * WIDE] === kind || near[at + far * WIDE] === kind;
  const isEdge = (at, far) => near[at - far] !== near[at] || near[at + far] !== near[at] || near[at - far * WIDE] !== near[at] || near[at + far * WIDE] !== near[at];
  // The back and the sides of raised ground, where you look past the edge.
  const isRim = (at, far) => [at - far, at + far, at - far * WIDE].some((other) => near[other] !== HIGH && near[other] !== WALL);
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
      if (kind !== kindBelow[x]) {
        foot[x] = kindBelow[x];
        kindBelow[x] = kind;
        below[x] = 0;
      }
      const under = below[x];
      below[x] = Math.min(255, under + 1);
      if (y >= MARGIN + PIECE) continue;

      const wx = left + x - MARGIN;
      const wy = top + y - MARGIN;
      const texture = textures[kind];
      const column = wx & (texture.width - 1);
      const wobbleHere = wobble.x[(wy & (PIECE - 1)) * PIECE + (wx & (PIECE - 1))];
      let pixel = texture.pixels[(wy & ((kind === WALL && cliffs ? 128 : texture.height) - 1)) * texture.width + column];

      if (kind === WALL && cliffs) {
        const front = CLIFF + Math.round((wobble.y[(wx & (PIECE - 1)) + PIECE * 7] * ragged) / 3);
        if (under < front) {
          const row = Math.floor(((front - 1 - under) / front) * CLIFF_ROWS);
          pixel = texture.pixels[(128 + row) * texture.width + column];
        } else if (isEdge(at, 1)) pixel = darker.get(darker.get(pixel));
        else if (isEdge(at, 2)) pixel = darker.get(pixel);
      } else if (kind === HIGH) {
        const front = RAISED + Math.round((wobble.y[(wx & (PIECE - 1)) + PIECE * 7] * ragged) / 4);
        if (under < front && foot[x] !== WALL) {
          const row = Math.floor(((front - 1 - under) / front) * CLIFF_ROWS);
          pixel = face.pixels[(face.height - CLIFF_ROWS + row) * face.width + (wx & (face.width - 1))];
        } else if (isRim(at, 1)) pixel = darker.get(darker.get(pixel));
        else if (isRim(at, 2)) pixel = darker.get(pixel);
      } else if (kind === WALL) {
        if (isEdge(at, 2)) pixel = THICK_SHADE;
      } else if (kind === WATER) {
        const down = depth(at, bank.length);
        if (down < bank.length) pixel = bank[down];
        else if (isEdge(at, 2)) pixel = SHALLOWS;
      } else if (kind === LAVA) {
        const down = depth(at, LAVA_BANK.length);
        if (down < LAVA_BANK.length) pixel = LAVA_BANK[down];
        else if (isEdge(at, 2)) pixel = HOT[0];
      } else if (kind === PATH) {
        if (near[at - 3 * WIDE] !== PATH) pixel = ROAD_EDGE[0];
        else if (isEdge(at, 2)) pixel = ROAD_EDGE[1];
      } else if (kind === PAVING) {
        if (isEdge(at, 1)) pixel = CRACK;
      } else if (kind === ICE) {
        if (isEdge(at, 1)) pixel = FROST[0];
        else if (isEdge(at, 3)) pixel = FROST[1];
      } else if (kind === MUD) {
        if (isEdge(at, 1)) pixel = darker.get(darker.get(pixel));
        else if (isEdge(at, 2)) pixel = darker.get(pixel);
      } else if (isBeside(at, 1, LAVA)) pixel = HOT[1];
      else if (isBeside(at, 2, PATH) || isBeside(at, 1, PAVING) || isBeside(at, 1, WATER)) pixel = darker.get(pixel);

      // Raised ground throws its shadow to the lower right.
      if (kind !== HIGH && kind !== WALL && (near[at - 4] === HIGH || near[at - 5 * WIDE] === HIGH || near[at - 4 * WIDE - 3] === HIGH)) {
        pixel = darker.get(pixel) ?? pixel;
      }
      // Shade at the foot of a wall.
      if (kind !== WALL && kind !== WATER && kind !== LAVA && (near[at - Math.max(1, WALL_SHADE + Math.round(wobbleHere / 2)) * WIDE] === WALL || isBeside(at, 1, WALL))) {
        pixel = darker.get(pixel) ?? pixel;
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
