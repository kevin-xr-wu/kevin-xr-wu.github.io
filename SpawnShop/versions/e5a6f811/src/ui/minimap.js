// The map in the corner. What you've never seen stays dark, and what you only know
// from earlier runs is dimmer. The ladder never moves, so once you've seen it, it's
// marked in every run. The chests and wild pets do move, so you have to find them again.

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
    for (const pet of run.wild) if (pet.found) drawPet(...at(pet), ratio);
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

  // A small paw print.
  function drawPet(x, y, u) {
    for (const [color, edge] of [[P.outline[0], 1], [P.linen[3], 0]]) {
      box(color, x - (2 + edge) * u, y - edge * u, (4 + 2 * edge) * u, (3 + 2 * edge) * u);
      for (const toe of [-3.5, -1, 1.5]) {
        box(color, x + (toe - edge) * u, y - (toe === -1 ? 3.5 : 2.5) * u - edge * u, (2 + 2 * edge) * u, (2 + edge) * u);
      }
    }
  }

  function drawLadder(x, y, u) {
    box(P.outline[0], x - 6 * u, y - 7 * u, 12 * u, 14 * u);
    for (const side of [-4, 2]) box(P.linen[3], x + side * u, y - 6 * u, 2 * u, 12 * u);
    for (const rung of [-4, -0.5, 3]) box(P.linen[3], x - 4 * u, y + rung * u, 8 * u, 1.5 * u);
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
