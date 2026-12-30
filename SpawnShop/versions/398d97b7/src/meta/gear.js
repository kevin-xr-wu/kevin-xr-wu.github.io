// The gear you own and wear, as { owned: { id: level }, worn: { slot: id or null } }, and what the
// blacksmith does to it.

import { FIRST_GEAR, GEAR, SLOTS } from '../data/gear.js';
import { pay } from './pay.js';

export function newGear() {
  const worn = Object.fromEntries(SLOTS.map((slot) => [slot, FIRST_GEAR.worn[slot] ?? null]));
  return { owned: { ...FIRST_GEAR.owned }, worn };
}

// From a save. A piece that no longer exists is left out, and you never have less than at first.
export function readGear(found) {
  const gear = newGear();
  for (const [id, { levels }] of Object.entries(GEAR)) {
    const level = Math.min(found?.owned?.[id] ?? 0, levels.length);
    if (Number.isInteger(level) && level > 0) gear.owned[id] = level;
  }
  for (const slot of SLOTS) {
    const id = found?.worn?.[slot];
    if (Object.hasOwn(gear.owned, id) && GEAR[id].slot === slot) gear.worn[slot] = id;
  }
  return gear;
}

export const levelOf = ({ gear }, id) => gear.owned[id] ?? 0;

// What all you wear does to your stats on a trip.
export const changesFrom = (save) =>
  Object.values(save.gear.worn)
    .filter((id) => id !== null)
    .flatMap((id) => GEAR[id].levels.slice(0, levelOf(save, id)).flatMap(({ changes }) => changes));

// What is in each slot, as { id, level } or null, for createRun.
export const wornBy = (save) =>
  Object.fromEntries(Object.entries(save.gear.worn).map(([slot, id]) => [slot, id && { id, level: levelOf(save, id) }]));

// What the next level of a piece costs and does. Undefined once it can't get better.
export const nextOf = (save, id) => GEAR[id].levels[levelOf(save, id)];

// Makes a piece, or improves it if you have it. A new one goes on at once. Null if you can't pay.
export function forge(save, id) {
  const next = nextOf(save, id);
  const paid = next && pay(save, next.cost);
  if (!paid) return null;
  const level = levelOf(save, id) + 1;
  const { owned, worn } = save.gear;
  return { ...paid, gear: { owned: { ...owned, [id]: level }, worn: level === 1 ? { ...worn, [GEAR[id].slot]: id } : worn } };
}

// Puts on a piece you own, or takes it off if you wear it. There's always a weapon in your hand.
export function wear(save, id) {
  const { slot } = GEAR[id];
  const { owned, worn } = save.gear;
  if (!(id in owned)) return save;
  const off = worn[slot] === id;
  if (off && slot === 'weapon') return save;
  return { ...save, gear: { owned, worn: { ...worn, [slot]: off ? null : id } } };
}

// Your save as it would be with this piece on, even if you haven't made it yet. For trying it on.
export function tryOn(save, id) {
  const { owned, worn } = save.gear;
  return { ...save, gear: { owned: { ...owned, [id]: Math.max(1, levelOf(save, id)) }, worn: { ...worn, [GEAR[id].slot]: id } } };
}
