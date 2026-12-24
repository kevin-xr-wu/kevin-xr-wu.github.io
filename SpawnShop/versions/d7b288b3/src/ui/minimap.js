// The map in the corner. What you've never seen stays dark, and what you only know
// from earlier runs is dimmer. The ladder and chests move between runs, so they only
// show up once you've seen them in this one.

import { LOOKS } from '../render/looks.js';
import { PALETTE as P } from '../render/palette.js';
import { REMEMBERED } from '../sim/explore.js';

const DIM = 0.45;

export function createMinimap() {
  const canvas = document.querySelector('#minimap');
  const ctx = canvas.getContext('2d');
  // One pixel per square, stretched to fit.
  const tiles = document.createElement('canvas');
  let drawn = '';
  let shownMap = null;
  let painted = null; // what each square was when it was painted

  function paintTiles(run) {
    const { map, seen } = run;
    const paint = tiles.getContext('2d');
    if (shownMap !== map || painted?.seen !== seen) {
      shownMap = map;
      painted = { seen, tiles: new Uint8Array(seen.tiles.length) };
      tiles.width = map.cols;
      tiles.height = map.rows;
    }
    const colors = LOOKS[run.floor.look].minimap;
    seen.tiles.forEach((now, tile) => {
      if (now === painted.tiles[tile]) return;
      painted.tiles[tile] = now;
      paint.globalAlpha = now === REMEMBERED ? DIM : 1;
      paint.fillStyle = colors[map.ground[tile]];
      paint.fillRect(tile % map.cols, Math.floor(tile / map.cols), 1, 1);
    });
  }

  return function drawMinimap(run) {
    const { map, seen, player } = run;
    const ratio = devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    const state = [run.depth, seen.changes, seen.at, width, height].join();
    if (state === drawn && painted?.seen === seen) return;
    drawn = state;
    paintTiles(run);

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    const zoom = Math.min(width / map.cols, height / map.rows);
    ctx.imageSmoothingEnabled = zoom < 1;
    const left = (width - map.cols * zoom) / 2;
    const top = (height - map.rows * zoom) / 2;
    ctx.drawImage(tiles, left, top, map.cols * zoom, map.rows * zoom);

    const at = ({ x, y }) => [left + (x / map.width) * map.cols * zoom, top + (y / map.height) * map.rows * zoom];
    for (const chest of run.chests) if (chest.found && !chest.open) drawChest(...at(chest), ratio);
    if (run.hint && !run.ladder.found) drawHint(...at(run.hint), (run.hint.radius / map.width) * map.cols * zoom, ratio);
    if (run.ladder?.found) drawLadder(...at(run.ladder), ratio);
    drawPlayer(...at(player), ratio);
  };

  function box(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function drawChest(x, y, u) {
    box(P.outline[0], x - 4 * u, y - 3.5 * u, 8 * u, 7 * u);
    box(P.gold[2], x - 3 * u, y - 2.5 * u, 6 * u, 5 * u);
  }

  function drawLadder(x, y, u) {
    box(P.outline[0], x - 6 * u, y - 7 * u, 12 * u, 14 * u);
    for (const side of [-4, 2]) box(P.linen[3], x + side * u, y - 6 * u, 2 * u, 12 * u);
    for (const rung of [-4, -0.5, 3]) box(P.linen[3], x - 4 * u, y + rung * u, 8 * u, 1.5 * u);
  }

  // "Somewhere in here."
  function drawHint(x, y, radius, u) {
    ctx.setLineDash([4 * u, 3 * u]);
    for (const [width, color] of [[4, P.outline[0]], [2, P.linen[3]]]) {
      ctx.lineWidth = width * u;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function drawPlayer(x, y, u) {
    for (const [radius, color] of [[5, P.outline[0]], [4, P.linen[3]], [2.5, P.red[2]]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
