// The town above the abyss. It's made like a floor in floors.js, but nobody attacks you here and
// nothing runs out. Distances in game pixels, times in seconds.

export const DOOR = {
  reach: 22, // in front of it. That's about the width of a door
  rope: 14, // of the rope home. It's less, so you don't leave by accident
  hold: 0.55, // stand there for this long and it opens. Walking across takes 0.46
  away: 32, // step this far away from it before it opens again
};

// `doors` say what is behind each P on the map, from the top left.
export const TOWN = {
  name: 'Town',
  map: 'town',
  look: 'town',
  depth: 0,
  doors: ['shop', 'smith', 'abyss'],
  ladders: [],
  farApart: 0,
  chests: 0,
  riches: 0,
  pets: null,
  strength: { hp: 1, damage: 1 },
  spawns: { firstAfter: Infinity, perSecond: [0], kinds: [], elites: null, most: 0 },
};
