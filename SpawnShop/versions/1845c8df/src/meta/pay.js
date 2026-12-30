// Paying for something in town, with gold and with what you keep in your storeroom.
// A price is { gold, items: { id: count } }, and either can be left out.

import { hasAll, takeOut } from '../sim/bag.js';

export const canPay = (save, { gold = 0, items = {} }) => save.gold >= gold && hasAll(save.store, items);

// The save after paying, or null if you can't.
export function pay(save, price) {
  if (!canPay(save, price)) return null;
  const { gold = 0, items = {} } = price;
  return { ...save, gold: save.gold - gold, store: takeOut(save.store, items) };
}
