// The throwing knife, your only attack. These are its numbers before any perk or node.
// Distances are in game pixels, times in seconds, speeds in game pixels a second.

export const KNIFE = {
  damage: 10,
  cooldown: 0.8,
  area: 4, // how wide it is, to each side
  knockback: 70, // how fast a hit pushes the monster away, before it fades
  range: 130, // only aims at monsters closer than this
  speed: 240,
  life: 0.9, // before a knife that hits nothing is done

  // What the knife's perks in perks.js bring.
  back: { life: 3, reach: 12, hurry: 1.25 }, // on its way back to you, and how close is caught
  jump: 110, // how far it looks for the next monster to jump to
  shard: { damage: 0.5, life: 0.22, area: 3, spread: 0.7 }, // a part of the knife's damage, and the angle between two
  pinAgain: 1, // a monster can't be pinned again until this long after
  smash: { area: 30, damage: 0.5 }, // around the monster it hit, as a part of the knife's damage
  ring: 10, // knives in a throw that goes in every direction
  ringEvery: [0, 5, 3], // throws, for each level of that perk
  rush: 2, // how much faster you throw during a rush
};
