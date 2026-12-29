// What the dev tab does to your save. Each gives the save it makes.

import { FLOORS } from '../data/floors.js';
import { NODES } from '../data/nodes.js';
import { goldLeft, spentOn } from './nodes.js';

export const addGold = (save, gold) => ({ ...save, earned: save.earned + gold });

// Every rank of every node, and every area they come from. Your gold stays as it is.
export function ownEverything(save) {
  const nodes = Object.fromEntries(Object.entries(NODES).map(([id, { costs }]) => [id, costs.length]));
  return { ...findAreas(save), nodes, earned: goldLeft(save) + spentOn(nodes) };
}

// What they cost comes back by itself.
export const sellNodes = (save) => ({ ...save, nodes: {} });

export function findAreas(save) {
  return { ...save, areas: { ...Object.fromEntries(FLOORS.map(({ name }) => [name, 1])), ...save.areas } };
}

// So you can reach them for the first time again. The nodes they opened go too, and their gold
// comes back.
export function forgetAreas(save) {
  const [{ name: first }] = FLOORS;
  const nodes = Object.fromEntries(Object.entries(save.nodes).filter(([id]) => !NODES[id].area));
  return { ...save, nodes, areas: save.areas[first] ? { [first]: save.areas[first] } : {}, known: {} };
}

export const bringHintsBack = (save) => ({ ...save, hints: {} });
