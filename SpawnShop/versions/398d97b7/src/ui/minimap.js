// The map in the corner. What you've never seen stays dark, and what you only know
// from earlier runs is dimmer. The ladders never move, so once you've seen one, it's
// marked in every run. The hidden ones are gold, and the path to the next stage is an arrow. The rope
// that takes you home is marked from the start. Levers
// stay marked too, and gates until you open them. A gem is the floor's rare thing to gather. The
// chests and wild pets do move, so you have
// to find them again.

import { LOOKS } from '../render/looks.js';
import { PALETTE as P } from '../render/palette.js';
import { REMEMBERED, knows } from '../sim/explore.js';
import { tileIndex } from '../sim/map.js';
import { outOf } from '../sim/stages.js';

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
    const state = [run.key, seen.changes, seen.at, run.boss && tileIndex(map, run.boss.x, run.boss.y), width, height].join();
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
    for (const chest of run.chests) if (chest.found && !chest.open) drawChest(...at(chest), chest.rich ? ratio * 1.5 : ratio, chest.rich ? P.gold[3] : P.gold[2]);
    for (const node of run.forage) if (node.kind === 'rare' && node.found && node.hp > 0) drawRare(...at(node), ratio);
    for (const pet of run.wild) if (pet.found) drawPet(...at(pet), ratio);
    for (const gate of run.gates) if (!gate.open && knows(map, seen, gate)) drawGate(...at(gate), ratio);
    for (const lever of run.levers) if (lever.found && !lever.pulled) drawLever(...at(lever), ratio);
    for (const ladder of run.ladders) {
      if (!ladder.found) continue;
      if (ladder.path) drawWay(...at(ladder), ratio, ladder, map);
      else drawLadder(...at(ladder), ratio, ladder.hidden ? P.gold[3] : P.linen[3]);
    }
    for (const { to, x, y } of run.doors) if (to === 'home') drawRope(...at({ x, y }), ratio);
    if (run.boss?.boss.awake) drawBoss(...at(run.boss), ratio);
    drawPlayer(...at(player), ratio);
  };

  function box(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function drawChest(x, y, u, color) {
    box(P.outline[0], x - 4 * u, y - 3.5 * u, 8 * u, 7 * u);
    box(color, x - 3 * u, y - 2.5 * u, 6 * u, 5 * u);
  }

  // A gem.
  function drawRare(x, y, u) {
    for (const [size, color] of [[5, P.outline[0]], [3.5, P.gem[2]], [1.5, P.gem[3]]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - size * u);
      ctx.lineTo(x + size * u, y);
      ctx.lineTo(x, y + size * u);
      ctx.lineTo(x - size * u, y);
      ctx.fill();
    }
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

  function drawGate(x, y, u) {
    box(P.outline[0], x - 5 * u, y - 5 * u, 10 * u, 7 * u);
    for (const bar of [-4, -1, 2]) box(P.gold[2], x + bar * u, y - 4 * u, 2 * u, 5 * u);
  }

  function drawLever(x, y, u) {
    box(P.outline[0], x - 4 * u, y - 5 * u, 8 * u, 8 * u);
    box(P.gem[2], x - 3 * u, y - 4 * u, 3 * u, 3 * u);
    box(P.gem[2], x - u, y - 2 * u, 2 * u, 3 * u);
    box(P.stone[3], x - 3 * u, y, 6 * u, 2 * u);
  }

  function drawLadder(x, y, u, color) {
    box(P.outline[0], x - 6 * u, y - 7 * u, 12 * u, 14 * u);
    for (const side of [-4, 2]) box(color, x + side * u, y - 6 * u, 2 * u, 12 * u);
    for (const rung of [-4, -0.5, 3]) box(color, x - 4 * u, y + rung * u, 8 * u, 1.5 * u);
  }

  // The rope home: an arrow that points up.
  function drawRope(x, y, u) {
    for (const [edge, color] of [[1, P.outline[0]], [0, P.ice[2]]]) {
      box(color, x - (1 + edge) * u, y - edge * u, (2 + 2 * edge) * u, (5 + 2 * edge) * u);
      for (const row of [0, 1, 2, 3]) box(color, x - (row + 1 + edge) * u, y + (row - 4 - edge) * u, (2 * row + 2 + 2 * edge) * u, (1 + 2 * edge) * u);
    }
  }

  // An arrow that points off the edge of the map, where the path goes on.
  function drawWay(x, y, u, way, map) {
    const [outX, outY] = outOf(map, way);
    for (const [size, color] of [[7, P.outline[0]], [5, P.linen[3]]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x + outX * size * u, y + outY * size * u);
      ctx.lineTo(x + (outY - outX * 0.7) * size * u, y + (outX - outY * 0.7) * size * u);
      ctx.lineTo(x - (outY + outX * 0.7) * size * u, y - (outX + outY * 0.7) * size * u);
      ctx.fill();
    }
  }

  function drawBoss(x, y, u) {
    box(P.outline[0], x - 5 * u, y - 5 * u, 10 * u, 10 * u);
    box(P.red[3], x - 4 * u, y - 4 * u, 8 * u, 8 * u);
    for (const side of [-3, 1]) box(P.outline[0], x + side * u, y - 2 * u, 2 * u, 2 * u);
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
