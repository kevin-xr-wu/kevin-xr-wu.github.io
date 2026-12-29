// What stays between runs. A save holds only ids, numbers and which squares you've
// seen, so the game can change around it.

import { FLOORS } from '../data/floors.js';
import { keyOf, listPlaces } from '../sim/stages.js';
import { NODES } from '../data/nodes.js';
import { OLD_PRICES } from '../data/old-prices.js';
import { areasFrom, reachAreas } from './areas.js';
import { ALL_SEEN } from './hints.js';
import { spentOn } from './nodes.js';

const VERSION = 3; // goes up when prices change. The earlier ones are in old-prices.js
const BESTS = ['gold', 'depth', 'level', 'kills'];

export function newSave() {
  return { runs: 0, earned: 0, nodes: {}, areas: {}, known: {}, hints: {}, best: Object.fromEntries(BESTS.map((name) => [name, 0])) };
}

export function writeSave(save) {
  return JSON.stringify({ version: VERSION, ...save });
}

// Always gives a save you can play with. Whatever is damaged or no longer exists
// is left out, and the rest is kept. Gold spent on a node that is gone comes back
// by itself, because only what you own counts as spent.
export function readSave(text) {
  const save = newSave();
  let found;
  try {
    found = JSON.parse(text);
  } catch {
    return save;
  }
  save.runs = wholeNumber(found?.runs);
  for (const [id, { costs }] of Object.entries(NODES)) {
    const rank = Math.min(wholeNumber(found?.nodes?.[id]), costs.length);
    if (rank > 0) save.nodes[id] = rank;
  }
  for (const key of FLOORS.flatMap((floor) => listPlaces(floor).map(({ id }) => keyOf(floor, id)))) {
    const { map, seen, found: ladders } = found?.known?.[key] ?? {};
    if (typeof map !== 'string' || typeof seen !== 'string') continue;
    save.known[key] = { map, seen, found: Array.isArray(ladders) ? ladders.filter((spot) => Number.isInteger(spot)) : [] };
  }
  // Never in debt, whatever the save says.
  const earned = wholeNumber(found?.earned);
  const prices = OLD_PRICES[found?.version];
  save.earned = prices ? atNewPrices(earned, save.nodes, prices) : Math.max(earned, spentOn(save.nodes));
  for (const name of BESTS) save.best[name] = wholeNumber(found?.best?.[name]);
  // Whoever finished a run before there were hints knows how to play.
  if (!found?.hints && save.runs > 0) save.hints = { ...ALL_SEEN };
  for (const id of Object.keys(ALL_SEEN)) if (found?.hints?.[id] === 1) save.hints[id] = 1;
  if (!found?.areas) save.areas = areasFrom(save, Object.keys(found?.known ?? {}));
  for (const { name } of FLOORS) {
    const runs = wholeNumber(found?.areas?.[name]);
    if (runs > 0) save.areas[name] = runs;
  }
  return save;
}

// For a save from before prices changed. What you still own is yours, whatever it costs now.
// The gold you hadn't spent, and what you paid for ranks that are gone, is left to spend.
function atNewPrices(earned, owned, prices) {
  let paid = 0;
  for (const [id, rank] of Object.entries(owned)) {
    for (const cost of (prices[id] ?? NODES[id].costs).slice(0, rank)) paid += cost;
  }
  return spentOn(owned) + Math.max(0, earned - paid);
}

function wholeNumber(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

// Adds a finished run, given as { gold, depth, level, kills } and the names of the areas it
// got to. `beaten` names the best results it beat, which the first run doesn't have, and `fresh`
// the areas you had never been to.
export function bankRun(save, { areas = [], ...result }) {
  const beaten = save.runs === 0 ? [] : BESTS.filter((name) => result[name] > save.best[name]);
  const best = Object.fromEntries(BESTS.map((name) => [name, Math.max(result[name], save.best[name])]));
  const reached = reachAreas(save, areas);
  return { save: { ...reached.save, runs: save.runs + 1, earned: save.earned + result.gold, best }, beaten, fresh: reached.fresh };
}
