// What stays between runs. A save holds only ids, numbers and which squares you've
// seen, so the game can change around it.

import { FLOORS } from '../data/floors.js';
import { NODES } from '../data/nodes.js';
import { spentOn } from './nodes.js';

const VERSION = 1; // for telling old saves apart, once there are any
const BESTS = ['gold', 'depth', 'level', 'kills'];

export function newSave() {
  return { runs: 0, earned: 0, nodes: {}, known: {}, best: Object.fromEntries(BESTS.map((name) => [name, 0])) };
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
  for (const { name } of FLOORS) {
    const { map, seen } = found?.known?.[name] ?? {};
    if (typeof map === 'string' && typeof seen === 'string') save.known[name] = { map, seen };
  }
  // Never in debt, even if a node you own has become dearer.
  save.earned = Math.max(wholeNumber(found?.earned), spentOn(save.nodes));
  for (const name of BESTS) save.best[name] = wholeNumber(found?.best?.[name]);
  return save;
}

function wholeNumber(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

// Adds a finished run, given as { gold, depth, level, kills }. `beaten` names the
// best results it beat, which the first run doesn't have.
export function bankRun(save, result) {
  const beaten = save.runs === 0 ? [] : BESTS.filter((name) => result[name] > save.best[name]);
  const best = Object.fromEntries(BESTS.map((name) => [name, Math.max(result[name], save.best[name])]));
  return { save: { ...save, runs: save.runs + 1, earned: save.earned + result.gold, best }, beaten };
}
