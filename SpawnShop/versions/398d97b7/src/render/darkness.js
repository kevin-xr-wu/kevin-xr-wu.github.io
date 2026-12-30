// The dark on a floor without daylight. Your own light goes with you. Ladders, landmarks and some
// other large things give a little too. So does lava, and so do crystals once you've passed them,
// which shows where you've been.
//
// It's drawn on a small canvas, one pixel for each game pixel, so its edges are as blocky
// as everything else.

import { TILE } from '../sim/map.js';
import { FLATTER, SEEN, partOfLight, sightOf } from '../sim/explore.js';
import { createCanvas, pixelColor, writePixels } from './art.js';
import { PALETTE as P } from './palette.js';
import { scatter } from './scatter.js';

const DARK = 0.86; // how dark it gets
// How much of the dark each ring of a light takes away, from the middle out.
const RINGS = [{ to: 0.62, less: 1 }, { to: 0.76, less: 0.72 }, { to: 0.9, less: 0.45 }, { to: 1, less: 0.2 }];
const LIGHTS = { crystals: 46, lava: 58, ladder: 70, landmark: 96, piece: 66 }; // how far they reach, in game pixels

// How much a light takes away at a distance from its middle, as a part of its reach.
export const lightAt = (far) => RINGS.find(({ to }) => far <= to)?.less ?? 0;

export function createDarkness() {
  const dark = createCanvas(1, 1);
  const ctx = dark.getContext('2d');
  const lights = new Map(); // by how far they reach
  let shownMap = null;
  let glowing = []; // the squares of crystals and lava

  function light(x, y, reach) {
    if (!lights.has(reach)) lights.set(reach, createLight(reach));
    const image = lights.get(reach);
    const [atX, atY] = [Math.round(x - image.width / 2), Math.round(y - image.height / 2)];
    if (atX > dark.width || atY > dark.height || atX + image.width < 0 || atY + image.height < 0) return;
    ctx.drawImage(image, atX, atY);
  }

  // `left` and `top` are the game pixel in the corner of the view, `landmarks` are where the giant
  // ones stand, and `pieces` the other things that glow.
  return function drawDarkness(run, playerX, playerY, landmarks, pieces, { left, top, width, height }) {
    const { map, seen } = run;
    if (shownMap !== map) {
      shownMap = map;
      glowing = map.ground.flatMap((kind, tile) => (kind === 'crystals' || kind === 'lava' ? [tile] : []));
    }
    if (dark.width !== width) dark.width = width;
    if (dark.height !== height) dark.height = height;
    ctx.globalCompositeOperation = 'copy';
    ctx.fillStyle = `${P.outline[0]}${Math.round(DARK * 255).toString(16)}`;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-out';
    light(playerX - left, playerY - top, Math.round(sightOf(run)));
    for (const { x, y } of run.ladders) light(x - left, y - top, LIGHTS.ladder);
    for (const { x, y } of landmarks) light(x - left, y - 36 - top, LIGHTS.landmark);
    for (const { x, y } of pieces) light(x - left, y - 28 - top, LIGHTS.piece);
    for (const tile of glowing) {
      const kind = map.ground[tile];
      if (kind === 'crystals' && seen.tiles[tile] !== SEEN) continue;
      light(((tile % map.cols) + 0.5) * TILE - left, (Math.floor(tile / map.cols) + 0.5) * TILE - top, LIGHTS[kind]);
    }
    return dark;
  };
}

// True if your light reaches this spot, well enough to tell what's there.
export function isLit(run, spot, playerX, playerY) {
  return partOfLight(run, spot, { x: playerX, y: playerY }) < RINGS[1].to;
}

function createLight(reach) {
  const [width, height] = [reach * 2, Math.round(reach * 2 * FLATTER)];
  const pixels = new Uint32Array(width * height);
  const shades = new Map(RINGS.map(({ less }) => [less, pixelColor(P.outline[0], less)]));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [dx, dy] = [(x + 0.5 - width / 2) / reach, (y + 0.5 - height / 2) / (reach * FLATTER)];
      // A little ragged, two pixels at a time.
      const ragged = ((scatter(x >> 1, y >> 1, 12) % 100) / 100 - 0.5) * (5 / reach);
      const less = lightAt(Math.hypot(dx, dy) + ragged);
      if (less > 0) pixels[y * width + x] = shades.get(less);
    }
  }
  return writePixels({ width, height, pixels });
}
