// How much harder and richer each floor is than the one above it. It multiplies
// again on every floor, so the third one is this much squared.
export const DEEPER = {
  hp: 2.5, // of the monsters
  damage: 1.5, // that they do
  xp: 3, // from monsters and chests
  gold: 3, // in a coin, and for getting there
};

const strengthAt = (depth) => Object.fromEntries(Object.entries(DEEPER).map(([what, times]) => [what, times ** depth]));

// The floors. A run starts on the first one. `map` is a file in src/maps/, and `look`
// is a set of colours in src/render/looks.js. `depth` is how far down it is, from zero.
// Two floors can be as deep as each other.
//
// `ladders` are the ways down, the same ones every run. `spot` says which of the map's
// ladder spots (L) it is, counting from zero at the top left, and `to` is the name of the
// floor it leads to. A `hidden` one only goes on the minimap once you've been close to it.
// A floor without any is a last floor. `farApart` is the shortest walk allowed between the
// start and any ladder, in squares. `strength` multiplies what the monsters here have and
// give, and what a coin is worth.
//
// `light` makes a floor dark: it's the share of your sight that your light reaches. Crystals
// (x) on it light up when you pass them.
//
// `levers` say which gate each one opens. Both count from zero at the top left: `spot` is one of
// the map's levers (V), and `gate` is one of its gates (D).
//
// `about` is what you're told when you get there for the first time.
//
// `chests` and `riches` say how many of the map's spots hold a chest or a rich one (C and K).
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
    depth: 0,
    // The way to the caves is over a hill, where the pale crystals lead. The one to the city is on
    // top of a hill, where the broken road and the standing stones lead.
    ladders: [{ spot: 0, to: 'Desert' }, { spot: 1, to: 'Crystal caves', hidden: true }, { spot: 2, to: 'Buried city', hidden: true }],
    farApart: 70,
    chests: 12,
    riches: 3,
    pets: { count: 22, kinds: ['fox', 'owl'], level: 1 },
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
    depth: 1,
    about: 'Coins are worth three times as much here, and pets are stronger',
    ladders: [{ spot: 1, to: 'Mountain' }],
    farApart: 50,
    chests: 6,
    riches: 0,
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
  // The two hidden areas skip the desert, so they're as hard and as rich as the mountain.
  {
    name: 'Crystal caves',
    map: 'caves',
    look: 'caves',
    depth: 2,
    light: 0.36,
    about: 'You only see as far as your light. The crystals keep theirs',
    // The crystals grow thicker the nearer you are to it.
    ladders: [{ spot: 0, to: 'Mountain' }],
    farApart: 100,
    chests: 8,
    riches: 2,
    pets: { count: 9, kinds: ['bear', 'hawk'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.7, 1.1, 1.8, 2.9, 5, 8],
      kinds: [
        { kind: 'kobold', share: 3 },
        { kind: 'spider', share: 5 },
        { kind: 'beetle', share: 2 },
      ],
      elites: { first: 45, every: 30 },
      most: 200,
    },
  },
  {
    name: 'Buried city',
    map: 'city',
    look: 'city',
    depth: 2,
    about: 'Every gate has a lever somewhere that opens it',
    // In the palace. A street of whole paving leads from every gate to the lever that opens it.
    ladders: [{ spot: 0, to: 'Mountain' }],
    levers: [{ spot: 0, gate: 0 }, { spot: 1, gate: 3 }, { spot: 2, gate: 1 }, { spot: 3, gate: 2 }],
    farApart: 80,
    chests: 8,
    riches: 2,
    pets: { count: 9, kinds: ['fox', 'leopard'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.7, 1.1, 1.8, 2.9, 5, 8],
      kinds: [
        { kind: 'guard', share: 5 },
        { kind: 'wraith', share: 3 },
        { kind: 'gargoyle', share: 2 },
      ],
      elites: { first: 45, every: 30 },
      most: 200,
    },
  },
  {
    name: 'Mountain',
    map: 'mountain',
    look: 'mountain',
    depth: 2,
    about: 'There is no way further down. Hold out until time runs out',
    ladders: [],
    farApart: 0,
    chests: 4,
    riches: 0,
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
  depth: 0,
  ladders: [],
  farApart: 0,
  chests: 0,
  riches: 0,
  pets: null,
  strength: strengthAt(0),
  spawns: { firstAfter: 1, perSecond: [0.7, 1.5], kinds: [{ kind: 'goblin', share: 1 }], elites: null, most: 120 },
};
