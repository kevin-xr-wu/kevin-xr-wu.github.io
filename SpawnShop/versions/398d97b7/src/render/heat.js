// The ground that a boss heats up. Its cracks glow brighter and brighter, all but in a few cool
// spots, and then it goes up in flames.

import { TILE, isSolid } from '../sim/map.js';
import { createCanvas } from './art.js';
import { PALETTE as P } from './palette.js';
import { scatter } from './scatter.js';

const TINT = [0.12, 0.22, 0.4]; // how much of the ground's own colour goes, for each picture of the cracks
const FLAMES = { across: 20, down: 16, late: 0.45 }; // how close together they stand, and how much later the last ones start

// `cracks` are its pictures, from dim to bright. Each repeats on every side. Gives back the ground
// when it's this far along, from 0 to 1, with its top left corner.
export function createHeat(cracks) {
  const painted = new WeakMap(); // by the list of cool spots, which only one blast has
  return (map, { x, y, area, holes, hole }, part) => {
    if (!painted.has(holes)) painted.set(holes, cracks.map((picture, i) => paint(map, { x, y, area, holes, hole }, picture, TINT[i])));
    const image = painted.get(holes)[Math.min(cracks.length - 1, Math.floor(part * cracks.length))];
    return { image, x: Math.round(x) - area, y: Math.round(y) - area };
  };
}

function paint(map, { x, y, area, holes, hole }, picture, tint) {
  const canvas = createCanvas(area * 2, area * 2);
  const ctx = canvas.getContext('2d');
  const [left, top] = [Math.round(x) - area, Math.round(y) - area];
  const [cols, rows] = [picture.width / TILE, picture.height / TILE];
  for (let ty = Math.floor(top / TILE); ty * TILE < top + area * 2; ty++) {
    for (let tx = Math.floor(left / TILE); tx * TILE < left + area * 2; tx++) {
      if (isSolid(map, tx, ty)) continue;
      const [toX, toY] = [tx * TILE - left, ty * TILE - top];
      ctx.globalAlpha = tint;
      ctx.fillStyle = P.flame[1];
      ctx.fillRect(toX, toY, TILE, TILE);
      ctx.globalAlpha = 1;
      ctx.drawImage(picture, (tx % cols) * TILE, (ty % rows) * TILE, TILE, TILE, toX, toY, TILE, TILE);
    }
  }
  const around = createCanvas(area * 2, area * 2);
  fillDisc(around.getContext('2d'), area, area, area);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(around, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  for (const spot of holes) fillDisc(ctx, Math.round(spot.x) - left, Math.round(spot.y) - top, hole);
  return canvas;
}

function fillDisc(ctx, x, y, reach) {
  for (let row = -reach; row < reach; row++) {
    const half = Math.round(Math.sqrt(reach * reach - (row + 0.5) ** 2));
    ctx.fillRect(x - half, y + row, half * 2, 1);
  }
}

// Where flames come up when it goes off, each with how far along it is, from 0 to 1. Half of them
// are `turned` around, so they don't all look the same. There are none in a wall, and none that
// would hide a cool spot.
export function flamesOf(map, { x, y, size, holes, hole, age }) {
  const flames = [];
  for (let row = 0; row * FLAMES.down < size * 2; row++) {
    for (let col = 0; col * FLAMES.across < size * 2; col++) {
      const moved = scatter(col, row, 1) % 15;
      const spotX = x - size + (col + (row % 2) / 2) * FLAMES.across + moved - 7;
      const spotY = y - size + row * FLAMES.down + (scatter(col, row, 2) % 13) - 6;
      const part = age * (1 + FLAMES.late) - ((scatter(col, row, 3) % 10) / 9) * FLAMES.late;
      if (part < 0 || part >= 1 || Math.hypot(spotX - x, spotY - y) > size - 6) continue;
      if (holes.some((spot) => Math.hypot(spot.x - spotX, spot.y - spotY) < hole + 10)) continue;
      if (isSolid(map, Math.floor(spotX / TILE), Math.floor(spotY / TILE))) continue;
      flames.push({ x: spotX, y: spotY, part, turned: moved % 2 });
    }
  }
  return flames;
}
