// Where gold comes from. All of it is kept, however the run ends.

import { GOLD } from '../data/gold.js';
import { CHEST } from '../data/run.js';
import { MONSTERS } from '../data/monsters.js';
import { dropCoin, scatterCoins } from './pickups.js';

const coinWorth = (run) => GOLD.coin * run.floor.strength.gold;

export function dropGold(run, { kind, elite, x, y }) {
  if (elite) return scatterCoins(run, x, y, coinWorth(run), Math.round(GOLD.elite * run.stats.spoils));
  const { luck } = run.stats;
  if (run.time < run.coinAt || run.rng() >= GOLD.chance * MONSTERS[kind].xp * luck) return;
  run.coinAt = run.time + GOLD.gap / luck;
  dropCoin(run, x + 8, y + 4, coinWorth(run)); // beside the gem, not under it
}

export function chestGold(run, { x, y, rich }) {
  scatterCoins(run, x, y, coinWorth(run) * (rich ? CHEST.rich : 1), Math.round(GOLD.chest * run.stats.spoils));
}

// What the run has earned so far: the coins, and the pay for how deep you got. A run you leave
// doesn't get that pay, or starting and leaving over and over would be the best way to earn.
export function goldEarned(run) {
  const coins = Math.floor(run.gold);
  const reached = run.over === 'left' ? 0 : Math.round(GOLD.reached * run.floor.strength.gold * run.stats.purse);
  return { coins, reached, total: coins + reached };
}
