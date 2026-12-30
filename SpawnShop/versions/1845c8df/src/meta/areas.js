// Which areas you've reached, and how they connect. The save counts on how many trips you got to
// each of them.

import { FLOORS } from '../data/floors.js';
import { laddersOf } from '../sim/stages.js';

export const hasReached = (save, name) => save.areas[name] > 0;

const FIRST = FLOORS[0].name;

// True if only hidden ladders lead there.
export const isSecret = (name) =>
  name !== FIRST && FLOORS.every((floor) => laddersOf(floor).every(({ to, hidden }) => to !== name || hidden));

// The save with these areas added, all reached on one trip. `fresh` names the new ones.
export function reachAreas(save, names) {
  const areas = { ...save.areas };
  for (const name of names) areas[name] = (areas[name] ?? 0) + 1;
  return { save: { ...save, areas }, fresh: names.filter((name) => name !== FIRST && !hasReached(save, name)) };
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
