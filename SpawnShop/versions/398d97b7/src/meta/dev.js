// What the dev tab does to your save. Each gives the save it makes.

import { FLOORS } from '../data/floors.js';
import { GEAR } from '../data/gear.js';
import { RESOURCES } from '../data/resources.js';
import { putIn } from '../sim/bag.js';
import { newGear } from './gear.js';

export const addGold = (save, gold) => ({ ...save, gold: save.gold + gold });

export const fillStore = (save, count) => ({ ...save, store: putIn(save.store, Object.fromEntries(Object.keys(RESOURCES).map((id) => [id, count]))) });

// Every piece at its best. You go on wearing what you wear.
export function ownEverything(save) {
  const owned = Object.fromEntries(Object.entries(GEAR).map(([id, { levels }]) => [id, levels.length]));
  return { ...save, gear: { ...save.gear, owned } };
}

export const forgetGear = (save) => ({ ...save, gear: newGear() });

export function findAreas(save) {
  return { ...save, areas: { ...Object.fromEntries(FLOORS.map(({ name }) => [name, 1])), ...save.areas } };
}

// So you can reach them for the first time again.
export function forgetAreas(save) {
  const [{ name: first }] = FLOORS;
  return { ...save, areas: save.areas[first] ? { [first]: save.areas[first] } : {}, known: {} };
}

export const bringHintsBack = (save) => ({ ...save, hints: {} });
