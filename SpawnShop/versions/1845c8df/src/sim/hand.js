// The weapon in your hand. It goes off by itself at the nearest monster, or at something to
// gather when nothing is close enough to worry about. What each one does is in data/weapons.js,
// and what happens to something in the air in weapons.js.

import { GATHER } from '../data/forage.js';
import { WIDEST } from '../data/monsters.js';
import { HAND, WEAPONS } from '../data/weapons.js';
import { visitNear } from './crowd.js';
import { hurtForage, nearestForage, visitForage } from './forage.js';
import { isTall, pathIsClear } from './map.js';
import { chooseGroup, chooseTarget, hurtAround, launch, showAttack, strike } from './weapons.js';

// Which weapon it is, is in `run.worn`.
export const createHand = () => ({
  wait: 0, // until the next attack
  uses: 0, // attacks so far
  usedAt: -Infinity,
  side: 1, // where the last one went: 1 is right
  now: null, // the weapon's numbers, worked out from your stats
});

// Which of its numbers grows with the stat `area`.
const GROWS = { throw: 'area', cut: 'reach', thrust: 'area', slam: 'area', burst: 'burst' };

export function handFrom(id, stats) {
  const { special, wave, ...base } = WEAPONS[id];
  const damage = (part) => Math.max(1, Math.round(base.damage * stats.damage * part));
  const size = GROWS[base.way];
  const now = {
    ...base,
    [size]: base[size] * stats.area,
    range: base.range + (base.way === 'cut' ? base.reach * (stats.area - 1) : 0),
    damage: damage(1),
    cooldown: base.cooldown / stats.haste,
    knockback: base.knockback * stats.knock,
    count: stats.count,
    pierce: stats.pierce,
    jumps: stats.jumps,
    returns: stats.returns > 0,
    pin: stats.pin,
    gathers: true, // it can break what you forage
    special: null,
    wave: null,
  };
  // The special has only its own numbers, so it isn't changed twice.
  const { range, pin, gathers } = now;
  const more = { range, pin, gathers, knockback: (special.knockback ?? base.knockback) * stats.knock };
  const every = special.every[Math.min(stats.special, special.every.length - 1)];
  if (every > 0) {
    now.special = { ...(special.way === 'ring' ? now : more), ...special, ...more, damage: damage(special.damage), every };
  }
  if (stats.waves > 0 && wave) now.wave = { ...wave, gathers, damage: damage(wave.damage), knockback: base.knockback / 2, pierce: Infinity };
  return now;
}

export function stepHand(run, dt) {
  const { hand, player } = run;
  const { now } = hand;
  hand.wait -= dt;
  if (hand.wait > 0) return;
  const target = aim(run, now);
  if (!target) {
    hand.wait = 0; // ready, so it goes off the moment something comes close
    return;
  }
  hand.wait += now.cooldown;
  hand.uses++;
  hand.usedAt = run.time;
  if (target.x !== player.x) hand.side = Math.sign(target.x - player.x);
  if (!player.moving) player.facing = hand.side;
  const special = now.special && hand.uses % now.special.every === 0;
  const attack = special ? now.special : now;
  WAYS[attack.way](run, attack, target, Math.atan2(target.y - player.y, target.x - player.x));
}

// The nearest monster, or something to gather if you stand beside it and no monster is close, or
// if there's no monster at all. As { x, y, node }, with a `node` if it's something to gather.
function aim(run, { range, reach = range, way, area }) {
  const { player } = run;
  const monster = chooseTarget(run, { range, area: way === 'throw' || way === 'burst' ? area : 1 });
  const threat = chooseTarget(run, { range: GATHER.threat, area: 1 });
  const near = (far) => nearestForage(run, player, Math.min(far, reach));
  const node = (threat ? null : near(GATHER.near)) ?? (monster ? null : near(range));
  const { x, y } = node ?? monster ?? {};
  return node || monster ? { x, y, node } : null;
}

const throwOne = (run, now, angle, { node }) => launch(run, now, run.player, angle, { look: now.look, shows: now.shows, aim: node });

// The angles of `count` attacks at once.
const fan = (middle, count, apart) => Array.from({ length: count }, (_, i) => middle + (i - (count - 1) / 2) * apart);

const WAYS = {
  throw(run, now, target, angle) {
    for (const one of fan(angle, now.count, HAND.fan)) throwOne(run, now, one, target);
  },

  burst(run, now, target, angle) {
    for (const one of fan(angle, now.count, HAND.fan)) throwOne(run, now, one, target);
  },

  cut(run, now, target, angle) {
    const { reach, half, wave } = now;
    strikeAll(run, now, reach, (dx, dy, radius) => {
      const far = Math.hypot(dx, dy);
      if (far > reach + radius) return false;
      const off = Math.abs(turnBetween(Math.atan2(dy, dx), angle));
      return off <= half + Math.asin(Math.min(1, radius / (far || 1)));
    });
    showAttack(run, now.look, run.player, reach, angle);
    if (wave) launch(run, wave, run.player, angle, { look: wave.look });
  },

  thrust(run, now, target, angle) {
    for (const one of fan(angle, now.count, HAND.spread)) {
      const [dirX, dirY] = [Math.cos(one), Math.sin(one)];
      strikeAll(run, now, now.reach, (dx, dy, radius) => {
        const along = dx * dirX + dy * dirY;
        const past = Math.max(0, along - now.reach + now.area, -along); // its tip is round
        return Math.hypot(past, dx * dirY - dy * dirX) <= now.area + radius;
      });
      showAttack(run, now.look, run.player, now.reach, one);
    }
  },

  slam(run, now, { x, y }) {
    hurtAround(run, x, y, now);
    showAttack(run, now.look, { x, y }, now.area);
  },

  around(run, now) {
    hurtAround(run, run.player.x, run.player.y, now);
    showAttack(run, now.look, run.player, now.area);
  },

  ring(run, now, target, angle) {
    for (let i = 0; i < now.count; i++) throwOne(run, now, angle + (i / now.count) * Math.PI * 2, target);
  },

  hurl(run, now, target, angle) {
    throwOne(run, { ...now, pierce: Infinity }, angle, target);
  },

  drop(run, now, target) {
    const { x, y } = (!target.node && chooseGroup(run, run.player, now)) || target;
    hurtAround(run, x, y, now);
    showAttack(run, now.look, { x, y }, now.area);
  },
};

const turnBetween = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Everything within `reach` of you that is `inside` the blow, given as how far off it is and how
// wide. Walls are in the way.
function strikeAll(run, now, reach, inside) {
  const { player, map, crowd } = run;
  const { x, y } = player;
  const reaches = (one) => inside(one.x - x, one.y - y, one.radius) && pathIsClear(map, x, y, one.x, one.y, 1, isTall);
  const away = (one) => {
    const far = Math.hypot(one.x - x, one.y - y) || 1;
    return [(one.x - x) / far, (one.y - y) / far];
  };
  visitNear(crowd, x, y, reach + WIDEST, (monster) => {
    if (monster.hp > 0 && reaches(monster)) strike(run, monster, now, ...away(monster));
  });
  visitForage(run, x, y, reach, (node) => {
    if (inside(node.x - x, node.y - y, node.radius)) hurtForage(run, node, now.damage, ...away(node), now.look);
  });
}
