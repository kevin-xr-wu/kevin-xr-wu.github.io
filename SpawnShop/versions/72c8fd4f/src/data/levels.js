// XP, and the gems and coins on the floor. Distances in game pixels, speeds in
// game pixels a second.

// XP from level 1 to 2 is `first`, and each level needs `growth` times the one
// before. It multiplies because deeper floors multiply what monsters give.
export const LEVELS = {
  first: 6,
  growth: 1.42,
  // What every level gives you by itself, on top of the perk you pick.
  grow: [{ stat: 'damage', add: 0.04 }, { stat: 'maxHp', add: 3 }],
};

export const PICKUPS = {
  reach: 9, // this close and it's yours
  pull: 90, // how fast one starts towards you
  hurry: 700, // how much faster it gets each second, so it always catches you
  most: 250, // more than this on the floor, and the oldest merge into others
  largeGem: 16, // XP in one gem from which it's drawn large
};
