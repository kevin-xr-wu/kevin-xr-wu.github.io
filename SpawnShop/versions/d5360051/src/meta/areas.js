// Which areas you've reached, and how they connect. The save counts in how many runs you got to
// each of them.

import { FLOORS } from '../data/floors.js';
import { NODES } from '../data/nodes.js';
import { laddersOf } from '../sim/stages.js';

export const hasReached = (save, name) => save.areas[name] > 0;

const FIRST = FLOORS[0].name;

// True if only hidden ladders lead there.
export const isSecret = (name) =>
  name !== FIRST && FLOORS.every((floor) => laddersOf(floor).every(({ to, hidden }) => to !== name || hidden));

// The save with these areas added, all reached in one run. `fresh` names the new ones.
export function reachAreas(save, names) {
  const areas = { ...save.areas };
  for (const name of names) areas[name] = (areas[name] ?? 0) + 1;
  return { save: { ...save, areas }, fresh: names.filter((name) => name !== FIRST && !hasReached(save, name)) };
}

// The nodes that reaching these areas opens.
export const nodesFrom = (names) => Object.keys(NODES).filter((id) => names.includes(NODES[id].area));

// For a save from before areas were counted. You've been wherever you've seen something. In
// the oldest ones that wasn't kept either, but there was only one way down.
const ONLY_WAY = ['Forest', 'Desert', 'Mountain'];

// `seen` names them.
export function areasFrom({ runs, best }, seen) {
  const been = new Set(seen);
  if (been.size === 0 && runs > 0) ONLY_WAY.slice(0, best.depth + 1).forEach((name) => been.add(name));
  return Object.fromEntries(FLOORS.filter(({ name }) => been.has(name)).map(({ name }) => [name, 1]));
}

// How many levels there are, one under the other.
export const LEVELS = 1 + Math.max(...FLOORS.map(({ depth }) => depth));

// The areas as a map. Each stands in the column after the last one that leads to it, and
// `rows` is how many share that column.
export function areaMap() {
  const columnOf = (name) => {
    const before = FLOORS.filter((floor) => laddersOf(floor).some(({ to }) => to === name));
    return Math.max(0, ...before.map((floor) => columnOf(floor.name) + 1));
  };
  const placed = FLOORS.map((floor) => ({ name: floor.name, column: columnOf(floor.name), leads: [...new Set(laddersOf(floor).map(({ to }) => to))] }));
  return placed.map((area) => {
    const beside = placed.filter(({ column }) => column === area.column);
    return { ...area, row: beside.indexOf(area), rows: beside.length };
  });
}
