// What monsters throw. They fly slowly, and nearly all of them straight, so you can step out of
// the way. Only walls stop them, like your knives, and some come back even from those.

import { TILE, isTall } from './map.js';
import { companionsOf } from './companions.js';

// `look` is what it looks like, and `damage` how much it hurts, times what touching whoever threw it
// does. `turn` is how far it comes round after you in a second, as an angle. After `back` seconds it
// turns round and flies to whoever threw it, who catches it. It starts `from` there too, unless you
// give it another place. It flies on from the first walls it reaches, as many as it `bounces` from.
// One that `swells` gets that much larger in a second, up to `most`. What is in its `burst` flies out
// of it at a wall or when its time is up, but not when it hits someone.
export function spit(run, by, { dirX, dirY }, { speed, area, life, damage: times = 1, look = 'spit', turn = 0, back = Infinity, bounces = 0, swells = 0, most = area, burst = null }, from = by) {
  const { x, y } = from;
  const { damage } = by;
  run.shots.push({ x, y, fromX: x, fromY: y, dirX, dirY, speed, area, life, damage: Math.round(damage * times), look, turn, back, bounces, swells, most, burst, lasts: life, by });
}

// `count` of a `shot` at once, over an `arc` around (dirX, dirY), or in every direction.
export function scatter(run, by, { count, shot, arc = Math.PI * 2 }, from, { dirX, dirY }) {
  const middle = Math.atan2(dirY, dirX);
  for (let i = 0; i < count; i++) {
    const angle = middle + ((i + 0.5) / count - 0.5) * arc;
    spit(run, by, { dirX: Math.cos(angle), dirY: Math.sin(angle) }, shot, from);
  }
}

const isTallAt = ({ map }, x, y) => isTall(map, Math.floor(x / TILE), Math.floor(y / TILE));

// A wall it reached from the side turns it round to that side, and one in a corner all the way.
function bounce(run, shot) {
  const { x, y, fromX, fromY } = shot;
  const side = isTallAt(run, x, fromY);
  const front = isTallAt(run, fromX, y);
  if (side || !front) shot.dirX = -shot.dirX;
  if (front || !side) shot.dirY = -shot.dirY;
  Object.assign(shot, { x: fromX, y: fromY, bounces: shot.bounces - 1 });
  run.events.push({ type: 'bounce', x: fromX, y: fromY });
}

const SLOWS = 0.35; // seconds that it takes to stop before it turns round, and to be as fast again after that
const SLOWEST = 0.15; // of its speed

// How fast one that comes back is right now, as a share of its speed.
function comeBack(shot, dt) {
  const { by } = shot;
  shot.back -= dt;
  if (shot.back <= 0) {
    const far = Math.hypot(by.x - shot.x, by.y - shot.y);
    if (far <= by.radius) shot.life = 0;
    else Object.assign(shot, { dirX: (by.x - shot.x) / far, dirY: (by.y - shot.y) / far });
  }
  return Math.max(SLOWEST, Math.min(1, Math.abs(shot.back) / SLOWS));
}

function follow({ player }, shot, dt) {
  const now = Math.atan2(shot.dirY, shot.dirX);
  const to = Math.atan2(player.y - shot.y, player.x - shot.x);
  const off = Math.atan2(Math.sin(to - now), Math.cos(to - now)); // the short way round
  const angle = now + Math.sign(off) * Math.min(Math.abs(off), shot.turn * dt);
  shot.dirX = Math.cos(angle);
  shot.dirY = Math.sin(angle);
}

// `land` hurts whoever a shot reaches, and says whether that stopped it.
export function stepShots(run, dt, land) {
  if (run.shots.length === 0) return;
  const breaks = [];
  for (const shot of run.shots) {
    shot.fromX = shot.x;
    shot.fromY = shot.y;
    if (shot.turn > 0) follow(run, shot, dt);
    if (shot.swells > 0) shot.area = Math.min(shot.most, shot.area + shot.swells * dt);
    const stride = shot.speed * dt * (shot.back < Infinity ? comeBack(shot, dt) : 1);
    shot.x += shot.dirX * stride;
    shot.y += shot.dirY * stride;
    shot.life -= dt;
    if (isTallAt(run, shot.x, shot.y)) {
      if (shot.bounces > 0) bounce(run, shot);
      else shot.life = 0;
    }
    if (shot.life <= 0 && shot.burst) breaks.push(shot);
    for (const body of [run.player, ...companionsOf(run)]) {
      if (shot.life <= 0) break;
      if (Math.hypot(body.x - shot.x, body.y - shot.y) > body.radius + shot.area) continue;
      if (land(run, body, shot)) shot.life = 0;
    }
  }
  run.shots = run.shots.filter(({ life }) => life > 0);
  // Out of the last spot that was still in the open, or they'd all be stuck in the wall.
  for (const { by, burst, fromX: x, fromY: y, dirX, dirY, area: size } of breaks) {
    run.events.push({ type: 'burst', x, y, size });
    scatter(run, by, burst, { x, y }, { dirX, dirY });
  }
}
