// Buying oxygen for a trip, at the edge of the abyss, and where the winch takes you.

import { FLOORS } from '../data/floors.js';
import { OXYGEN } from '../data/oxygen.js';
import { hasReached } from './areas.js';
import { canPay, pay } from './pay.js';

const { free, step, most, price, dearer, round, ride } = OXYGEN;

const stepPrice = (index) => Math.round((price * dearer ** index) / round) * round;

// In gold, for a trip with this many seconds of it. The free minute costs nothing.
export function oxygenPrice(seconds) {
  let gold = 0;
  for (let index = 0; free + index * step < seconds; index++) gold += stepPrice(index);
  return gold;
}

// Every amount you can take down.
export const AMOUNTS = Array.from({ length: (most - free) / step + 1 }, (_, index) => free + index * step);

// The most you can pay for.
export const mostOxygen = (save) => AMOUNTS.findLast((seconds) => canPay(save, { gold: oxygenPrice(seconds) }));

// The floors the winch takes you straight to: the first one, and all you've been to before.
export const floorsBelow = (save) => FLOORS.filter(({ name }, index) => index === 0 || hasReached(save, name)).map(({ name }) => name);

// How much of it the way down to a floor uses.
export const rideTo = (name) => ride * FLOORS.find((floor) => floor.name === name).depth;

// The least you can take there. The free minute is always left when you arrive.
export const leastOxygen = (name) => free + rideTo(name);

// The save after paying for a trip with this much, or null if you can't.
export function buyOxygen(save, seconds) {
  return AMOUNTS.includes(seconds) ? pay(save, { gold: oxygenPrice(seconds) }) : null;
}
