// A trip into the abyss, as your save sees it: what you take down, and what you keep of what
// you gathered once you're back.

import { KEEP } from '../data/trips.js';
import { putIn } from '../sim/bag.js';
import { reachAreas } from './areas.js';
import { changesFrom, wornBy } from './gear.js';
import { rideTo } from './oxygen.js';

// What createRun needs to know about you. `oxygen` is how many seconds of it you bring, and `floor`
// the name of the one the winch takes you to, if it isn't the first.
export const packFor = (save, { oxygen, floor }) => ({
  changes: changesFrom(save),
  worn: wornBy(save),
  oxygen,
  ...(floor && { start: floor, ride: rideTo(floor) }),
});

// What's in the bag, as what you keep and what you lose of it.
export function splitBag(bag, reason) {
  const entries = Object.entries(bag);
  const kept = Object.fromEntries(entries.map(([id, count]) => [id, Math.ceil(count * KEEP[reason])]));
  const lost = Object.fromEntries(entries.map(([id, count]) => [id, count - kept[id]]).filter(([, count]) => count > 0));
  return { kept, lost };
}

// Adds a trip that is over. `fresh` names the areas you had never been to.
export function endTrip(save, { over, bag, visited }) {
  const { kept, lost } = splitBag(bag, over);
  const reached = reachAreas(save, visited);
  return { save: { ...reached.save, trips: save.trips + 1, store: putIn(save.store, kept) }, kept, lost, fresh: reached.fresh };
}
