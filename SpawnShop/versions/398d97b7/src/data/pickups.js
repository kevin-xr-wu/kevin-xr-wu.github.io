// What lies on the floor for you to pick up. Distances in game pixels, speeds in game pixels a
// second.

export const PICKUPS = {
  reach: 9, // this close and it's yours
  pull: 90, // how fast one starts towards you
  hurry: 700, // how much faster it gets each second, so it always catches you
  // What breaks or falls throws what it had into the air, and it lies around that spot.
  air: 0.35, // seconds until one can fly to you
  around: 11, // how far from there the nearest lies, and how much further each one after it
  further: 1.6,
};
