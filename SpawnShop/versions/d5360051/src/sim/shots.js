// What monsters throw. They fly straight and slowly, so you can step out of the way. Only
// walls stop them, like your knives.

import { TILE, isTall } from './map.js';
import { companionsOf } from './companions.js';

// `look` is what it looks like, and `damage` how much it hurts, times what touching whoever threw it does.
export function spit(run, { x, y, damage }, { dirX, dirY }, { speed, area, life, damage: times = 1, look = 'spit' }) {
  run.shots.push({ x, y, fromX: x, fromY: y, dirX, dirY, speed, area, life, damage: Math.round(damage * times), look });
}

// `land` hurts whoever a shot reaches, and says whether that stopped it.
export function stepShots(run, dt, land) {
  if (run.shots.length === 0) return;
  for (const shot of run.shots) {
    shot.fromX = shot.x;
    shot.fromY = shot.y;
    shot.x += shot.dirX * shot.speed * dt;
    shot.y += shot.dirY * shot.speed * dt;
    shot.life -= dt;
    if (isTall(run.map, Math.floor(shot.x / TILE), Math.floor(shot.y / TILE))) shot.life = 0;
    for (const body of [run.player, ...companionsOf(run)]) {
      if (shot.life <= 0) break;
      if (Math.hypot(body.x - shot.x, body.y - shot.y) > body.radius + shot.area) continue;
      if (land(run, body, shot)) shot.life = 0;
    }
  }
  run.shots = run.shots.filter(({ life }) => life > 0);
}
