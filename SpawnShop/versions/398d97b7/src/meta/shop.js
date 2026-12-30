// Your shop. You put out some of what you brought up from the abyss and set the prices. Customers
// buy while you're on a trip, and their gold waits in the till until you come and get it.
//
// In a save it's { out, prices, till, sold }. `out` is how many of each resource are for sale. They
// stay in your store until someone buys them, so the blacksmith can still use them. `prices` are
// the ones you changed. `sold` is what went since you last emptied the till.

import { FLOORS } from '../data/floors.js';
import { CUSTOMERS, PRICES, deeper } from '../data/prices.js';
import { RESOURCES } from '../data/resources.js';
import { putIn, takeOut } from '../sim/bag.js';

const DEPTHS = Object.fromEntries(FLOORS.map(({ name, depth }) => [name, depth]));

export const newShop = () => ({ out: {}, prices: {}, till: 0, sold: {} });

// What people usually pay for one.
export function usualPrice(id) {
  const { kind, material, floor } = RESOURCES[id];
  return PRICES[material ?? kind] * deeper ** DEPTHS[floor];
}

// What you ask for one.
export const priceOf = ({ shop }, id) => shop.prices[id] ?? usualPrice(id);

// In whole gold, and never for nothing.
export function setPrice(save, id, price) {
  const { [id]: before, ...prices } = save.shop.prices;
  const asked = Math.max(1, Math.round(price));
  if (asked !== usualPrice(id)) prices[id] = asked;
  return { ...save, shop: { ...save.shop, prices } };
}

// How many are for sale. The blacksmith may have used some since you put them out.
export const forSale = ({ shop, store }, id) => Math.min(shop.out[id] ?? 0, store[id] ?? 0);

export function putOut(save, id, count) {
  const { [id]: before, ...out } = save.shop.out;
  const most = save.store[id] ?? 0;
  const next = Math.min(most, Math.max(0, count));
  if (next > 0) out[id] = next;
  return { ...save, shop: { ...save.shop, out } };
}

export const putAllOut = (save) => ({ ...save, shop: { ...save.shop, out: { ...save.store } } });

// How likely one is to sell on each trip, from 0 to 1.
export function chanceOf(save, id) {
  const { most } = CUSTOMERS;
  return Math.min(1, Math.max(0, (most - priceOf(save, id) / usualPrice(id)) / (most - 1)));
}

// Your customers' visit, once for every trip. What they leave stays out for the next one.
export function serveCustomers(save, rng) {
  const bought = {};
  const out = {};
  let paid = 0;
  for (const id of Object.keys(save.shop.out)) {
    const count = forSale(save, id);
    const chance = chanceOf(save, id);
    let sold = 0;
    for (let i = 0; i < count; i++) if (rng() < chance) sold++;
    if (sold > 0) bought[id] = sold;
    if (sold < count) out[id] = count - sold;
    paid += sold * priceOf(save, id);
  }
  const { till, sold, prices } = save.shop;
  return { ...save, store: takeOut(save.store, bought), shop: { out, prices, till: till + paid, sold: putIn(sold, bought) } };
}

// The gold is yours once you've been to the shop for it.
export const emptyTill = (save) => ({ ...save, gold: save.gold + save.shop.till, shop: { ...save.shop, till: 0, sold: {} } });
