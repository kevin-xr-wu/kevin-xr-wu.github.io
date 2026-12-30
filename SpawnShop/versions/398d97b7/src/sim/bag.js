// What you carry, and what you keep in town: how many you have of each resource, as { id: count }.
// Nothing here changes a bag. Everything gives a new one, apart from gainResource.

import { RESOURCES } from '../data/resources.js';

export const inBag = (bag, id) => bag[id] ?? 0;

export const countAll = (bag) => Object.values(bag).reduce((sum, count) => sum + count, 0);

export const hasAll = (bag, items) => Object.entries(items).every(([id, count]) => inBag(bag, id) >= count);

export function putIn(bag, items) {
  const next = { ...bag };
  for (const [id, count] of Object.entries(items)) if (count > 0) next[id] = inBag(next, id) + count;
  return next;
}

// Null if there isn't enough.
export function takeOut(bag, items) {
  if (!hasAll(bag, items)) return null;
  const left = Object.entries(bag).map(([id, count]) => [id, count - (items[id] ?? 0)]);
  return Object.fromEntries(left.filter(([, count]) => count > 0));
}

// As [id, count], in the order of data/resources.js.
export const listBag = (bag) => Object.keys(RESOURCES).filter((id) => inBag(bag, id) > 0).map((id) => [id, bag[id]]);

// Something you gathered or hunted on this trip.
export function gainResource(run, id, count = 1) {
  if (!Object.hasOwn(RESOURCES, id)) throw new Error(`There is no resource called "${id}"`);
  run.bag[id] = inBag(run.bag, id) + count;
  run.events.push({ type: 'gain', id, count });
}
