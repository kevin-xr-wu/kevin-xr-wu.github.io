// Your knife. It goes off by itself at the nearest monster, and perks change what it does.
// What happens to one in the air is in weapons.js.

import { KNIFE } from '../data/knife.js';
import { throwAround, throwAt } from './weapons.js';

export const createKnife = () => ({
  wait: KNIFE.cooldown, // until the next throw
  throws: 0, // so far
  thrownAt: -Infinity,
  rushUntil: 0, // you throw faster until this time
  now: null, // its numbers, worked out from your stats
});

export function knifeFrom(stats) {
  const { cooldown, range, speed, life, shard, smash } = KNIFE;
  const now = {
    look: stats.knock > 1 ? 'heavy-knife' : 'knife', // for the screen
    damage: Math.max(1, Math.round(KNIFE.damage * stats.damage)),
    cooldown: cooldown / stats.haste,
    area: KNIFE.area * stats.area,
    knockback: KNIFE.knockback * stats.knock,
    count: stats.knives,
    range, speed, life,
    returns: stats.returns > 0,
    catches: stats.catches,
    jumps: stats.jumps,
    pin: stats.pin,
    shard: null, // the numbers of what breaks off, and of the blow around a hit
    smash: null,
  };
  const part = (share) => Math.max(1, Math.round(now.damage * share));
  if (stats.shards > 0) {
    now.shard = { look: 'shard', damage: part(shard.damage), area: shard.area, knockback: KNIFE.knockback, speed, life: shard.life, count: stats.shards };
  }
  if (stats.smash > 0) now.smash = { look: 'smash', damage: part(smash.damage), area: smash.area, knockback: now.knockback };
  return now;
}

// `last` is for the end of the clock, which can make you throw faster.
export function stepKnife(run, dt, last = false) {
  const { knife, player, stats } = run;
  const running = player.moving ? 1 + stats.running : 1;
  const rush = last || run.time < knife.rushUntil ? KNIFE.rush : 1;
  knife.wait -= dt * running * rush;
  if (knife.wait > 0) return;
  const target = throwAt(run, knife.now, player, 'knife');
  if (!target) {
    knife.wait = 0; // ready, so it goes off the moment something comes close
    return;
  }
  knife.wait += knife.now.cooldown;
  knife.throws++;
  knife.thrownAt = run.time;
  if (!player.moving && target.x !== player.x) player.facing = Math.sign(target.x - player.x);
  const every = KNIFE.ringEvery[stats.ring];
  if (every > 0 && knife.throws % every === 0) throwAround(run, knife.now, player, KNIFE.ring, 'knife', knife.throws);
}
