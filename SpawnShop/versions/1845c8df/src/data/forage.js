// What you gather on the ground: rocks, plants and the like. You hit one by standing near it, and
// it leaves its resource when it breaks. data/resources.js has which resource each floor has.
// Distances are in game pixels, unless it says squares. Its HP is multiplied by the floor's
// `strength.hp`, like a monster's.

export const FORAGE = {
  hard: { hp: 30, radius: 9, weight: 3, gives: 4, blocks: true }, // `blocks` means you walk around it
  soft: { hp: 20, radius: 9, weight: 1.5, gives: 3 },
  rare: { hp: 100, radius: 10, weight: 5, gives: 1, blocks: true },
};

// When your weapon goes for something to gather, and not for a monster.
export const GATHER = {
  near: 44, // you're this close to it
  threat: 60, // and no monster is closer to you than this
};

// Where they stand, in squares.
export const SPREAD = {
  each: 110, // squares of open ground for every one of them
  fewest: 3, // in any room
  room: 60, // a smaller one than this has none
  apart: 9, // from each other, where there's space for it
  least: 4, // and where there isn't
  // How far from the middle of anything else on the map.
  from: { starts: 4, doors: 4, ladders: 4, chests: 3, riches: 3, levers: 3, ways: 6, bosses: 6, vents: 3, gates: 5 },
};
