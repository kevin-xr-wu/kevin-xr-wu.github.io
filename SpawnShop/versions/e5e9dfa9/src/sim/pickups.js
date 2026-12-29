// Gems and coins: how they land on the floor, and how they get to you.

import { PICKUPS } from '../data/levels.js';
import { TILE, isSolid } from './map.js';
import { gainCompanionXp } from './companions.js';
import { gainXp } from './xp.js';

export function dropGem(run, x, y, xp) {
  drop(run, 'gem', x, y, { xp });
}

export function dropCoin(run, x, y, gold) {
  drop(run, 'coin', x, y, { gold });
}

function drop(run, kind, x, y, { xp = 0, gold = 0 }) {
  if (xp + gold <= 0) return;
  if (run.pickups.length >= PICKUPS.most) mergeOldest(run.pickups);
  run.pickups.push({ kind, x, y, fromX: x, fromY: y, xp, gold, speed: 0 });
}

// Splits XP over a ring of gems, for the big rewards.
export function scatterGems(run, x, y, xp, count) {
  // Whole numbers only: the first gems take what doesn't divide evenly.
  const share = (i) => Math.floor(xp / count) + (i < xp % count ? 1 : 0);
  ringOf(run, x, y, count, 20, 0.4, (gemX, gemY, i) => dropGem(run, gemX, gemY, share(i)));
}

// A ring of coins, outside the gems.
export function scatterCoins(run, x, y, gold, count) {
  ringOf(run, x, y, count, 32, 0, (coinX, coinY) => dropCoin(run, coinX, coinY, gold));
}

function ringOf(run, x, y, count, radius, turn, place) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + turn;
    const atX = x + Math.cos(angle) * radius;
    const atY = y + Math.sin(angle) * radius;
    const blocked = isSolid(run.map, Math.floor(atX / TILE), Math.floor(atY / TILE));
    place(blocked ? x : atX, blocked ? y : atY, i);
  }
}

// The oldest one that isn't already on its way joins the nearest of its kind, so
// nothing is ever lost.
function mergeOldest(pickups) {
  const coins = pickups.filter(({ kind }) => kind === 'coin').length;
  const alone = coins === 1 ? 'coin' : coins === pickups.length - 1 ? 'gem' : null; // nothing to join
  const able = pickups.filter(({ kind }) => kind !== alone);
  const oldest = able.find((one) => one.speed === 0) ?? able[0];
  let nearest = null;
  let best = Infinity;
  for (const one of pickups) {
    if (one === oldest || one.kind !== oldest.kind) continue;
    const distance = Math.hypot(one.x - oldest.x, one.y - oldest.y);
    if (distance >= best) continue;
    best = distance;
    nearest = one;
  }
  nearest.xp += oldest.xp;
  nearest.gold += oldest.gold;
  pickups.splice(pickups.indexOf(oldest), 1);
}

export function stepPickups(run, dt) {
  const { player, pickups, stats } = run;
  let xp = 0;
  let any = false;
  for (const one of pickups) {
    one.fromX = one.x;
    one.fromY = one.y;
    const dx = player.x - one.x;
    const dy = player.y - one.y;
    const distance = Math.hypot(dx, dy);
    // Once it has started towards you it keeps coming.
    if (one.speed === 0 && distance > stats.magnet) continue;
    one.speed = one.speed === 0 ? PICKUPS.pull : one.speed + PICKUPS.hurry * dt;
    const stride = one.speed * dt;
    if (distance <= PICKUPS.reach + stride) {
      one.taken = true;
      any = true;
      xp += one.xp;
      run.gold += one.gold * stats.greed;
      if (one.kind === 'coin') run.richAt = run.time;
      continue;
    }
    one.x += (dx / distance) * stride;
    one.y += (dy / distance) * stride;
  }
  if (!any) return;
  run.pickups = pickups.filter((one) => !one.taken);
  gainXp(run, xp * stats.learning);
  gainCompanionXp(run, xp * stats.learning); // the same again, at no cost to you
}
