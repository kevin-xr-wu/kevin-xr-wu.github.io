// What stays between trips. A save holds only ids, numbers and which squares you've
// seen, so the game can change around it.

import { FLOORS } from '../data/floors.js';
import { OLD_PRICES } from '../data/old-prices.js';
import { RESOURCES } from '../data/resources.js';
import { keyOf, listPlaces } from '../sim/stages.js';
import { newGear, readGear } from './gear.js';
import { ALL_SEEN } from './hints.js';
import { newShop } from './shop.js';

const VERSION = 4; // the first with a town. Up to 3 there were nodes instead of gear

export function newSave() {
  return {
    trips: 0, // finished
    gold: 0,
    store: {}, // what you keep in town, as { id: count }
    shop: newShop(),
    gear: newGear(),
    areas: {}, // on how many trips you got to each
    known: {}, // of the maps, for the minimap
    hints: {}, // that you've had
  };
}

// `text` is a save as it was written, or null.
export function isFromBeforeTown(text) {
  try {
    return JSON.parse(text)?.version < VERSION;
  } catch {
    return false;
  }
}

export function writeSave(save) {
  return JSON.stringify({ version: VERSION, ...save });
}

// Always gives a save you can play with. Whatever is damaged or no longer exists
// is left out, and the rest is kept. From before the town that's only the maps and your gold: you
// start in the forest again, because without gear you wouldn't get far anywhere else.
export function readSave(text) {
  const save = newSave();
  let found;
  try {
    found = JSON.parse(text);
  } catch {
    return save;
  }
  const old = OLD_PRICES[found?.version];
  save.gold = old ? goldFromBefore(found, old) : wholeNumber(found?.gold);
  save.store = readCounts(found?.store);
  for (const key of FLOORS.flatMap((floor) => listPlaces(floor).map(({ id }) => keyOf(floor, id)))) {
    const { map, seen, found: ladders } = found?.known?.[key] ?? {};
    if (typeof map !== 'string' || typeof seen !== 'string') continue;
    save.known[key] = { map, seen, found: Array.isArray(ladders) ? ladders.filter((spot) => Number.isInteger(spot)) : [] };
  }
  if (old) return save;
  save.trips = wholeNumber(found?.trips);
  save.shop.till = wholeNumber(found?.shop?.till);
  for (const what of ['out', 'prices', 'sold']) save.shop[what] = readCounts(found?.shop?.[what]);
  save.gear = readGear(found?.gear);
  for (const id of Object.keys(ALL_SEEN)) if (found?.hints?.[id] === 1) save.hints[id] = 1;
  for (const { name } of FLOORS) {
    const trips = wholeNumber(found?.areas?.[name]);
    if (trips > 0) save.areas[name] = trips;
  }
  return save;
}

// The gold you hadn't spent yet, in a save from when there were nodes. What you paid for them
// doesn't come back: it would buy everything in town.
function goldFromBefore({ earned, nodes }, prices) {
  let paid = 0;
  for (const [id, rank] of Object.entries(nodes ?? {})) {
    for (const cost of (prices[id] ?? []).slice(0, wholeNumber(rank))) paid += cost;
  }
  return Math.max(0, wholeNumber(earned) - paid);
}

// A number for each resource, without the ones that don't make sense.
const readCounts = (found) => Object.fromEntries(Object.keys(RESOURCES).map((id) => [id, wholeNumber(found?.[id])]).filter(([, count]) => count > 0));

function wholeNumber(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}
