// How much harder and richer each floor is than the one above it. It multiplies
// again on every floor, so the third one is this much squared.
export const DEEPER = {
  hp: 2.5, // of the monsters
  damage: 1.5, // that they do
  xp: 3, // from monsters and chests
  gold: 3, // in a coin, and for getting there
};

const strengthAt = (depth) => Object.fromEntries(Object.entries(DEEPER).map(([what, times]) => [what, times ** depth]));

// The three floors, from the top down. `map` is a file in src/maps/, and `look`
// is a set of colours in src/render/looks.js.
//
// `ladder` says which of the map's ladder spots (L) is used, counting from zero at
// the top left. It's the same one every run. `farApart` is the shortest walk allowed
// between the start and the ladder, in squares. `strength` multiplies what the
// monsters here have and give, and what a coin is worth.
//
// `pets` says how many wild ones there are, which kinds, and what level they are.
//
// `spawns` says who arrives and when:
//   perSecond  how many a second, at 0, 1, 2... minutes into the run. It slides
//              from one to the next, and stays at the last one after that
//   kinds      which ones, by share. `from` is how many seconds into the run a
//              kind first shows up
//   elites     the first one, in seconds into the run, and how long between them
//   most       never more than this many at once

export const FLOORS = [
  {
    name: 'Forest',
    map: 'forest',
    look: 'forest',
    ladder: 4,
    farApart: 70,
    chests: 9,
    pets: { count: 16, kinds: ['fox', 'owl'], level: 1 },
    strength: strengthAt(0),
    spawns: {
      firstAfter: 1,
      perSecond: [0.7, 1.1, 1.6, 2.3, 3.5, 6],
      kinds: [
        { kind: 'goblin', share: 6 },
        { kind: 'wolf', share: 2, from: 40 },
        { kind: 'myconid', share: 1, from: 80 },
      ],
      elites: { first: 75, every: 50 },
      most: 150,
    },
  },
  {
    name: 'Desert',
    map: 'desert',
    look: 'desert',
    ladder: 1,
    farApart: 50,
    chests: 6,
    pets: { count: 11, kinds: ['tortoise', 'hawk'], level: 4 },
    strength: strengthAt(1),
    spawns: {
      firstAfter: 2,
      perSecond: [0.8, 1.3, 2, 3, 4.5, 7],
      kinds: [
        { kind: 'cobra', share: 3 },
        { kind: 'scorpion', share: 5 },
        { kind: 'mummy', share: 1, from: 60 },
      ],
      elites: { first: 60, every: 40 },
      most: 180,
    },
  },
  {
    name: 'Mountain',
    map: 'mountain',
    look: 'mountain',
    ladder: null, // the last floor
    farApart: 0,
    chests: 4,
    pets: { count: 8, kinds: ['bear', 'leopard'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.8, 1.3, 2, 3.2, 5.5, 9],
      kinds: [
        { kind: 'goat', share: 4 },
        { kind: 'bat', share: 2 },
        { kind: 'golem', share: 2 },
      ],
      elites: { first: 45, every: 30 },
      most: 200,
    },
  },
];

// Where the speed test runs.
export const TRAINING = {
  name: 'Training room',
  map: 'training',
  look: 'mountain',
  ladder: 0,
  farApart: 0,
  chests: 0,
  pets: null,
  strength: strengthAt(0),
  spawns: { firstAfter: 1, perSecond: [0.7, 1.5], kinds: [{ kind: 'goblin', share: 1 }], elites: null, most: 120 },
};
