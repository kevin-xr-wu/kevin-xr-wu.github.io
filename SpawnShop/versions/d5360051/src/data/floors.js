// How much harder and richer each level is than the one above it. It multiplies
// again on every level, so the third one is this much squared.
export const DEEPER = {
  hp: 2.5, // of the monsters
  damage: 1.5, // that they do
  xp: 3, // from monsters and chests
  // In a coin, and for getting there. It can be less than the HP because a crowd drops no more
  // coins than one monster. At 3, a single run to the fifth level would buy most of the nodes.
  gold: 2,
};

const strengthAt = (depth) => Object.fromEntries(Object.entries(DEEPER).map(([what, times]) => [what, times ** depth]));

// Nothing arrives by itself where a boss is. It calls its own.
const NOBODY = { firstAfter: Infinity, perSecond: [0], kinds: [], elites: null, most: 0 };

// The stages of a floor in order, and the one with its boss at the end. Each is a little harder and
// richer than the one before it, in even steps, so that the next floor is one more step.
const inStages = (depth, stages, end) => [
  ...stages.map((stage, i) => ({
    id: String(i + 1),
    number: i + 1,
    next: i + 1 < stages.length ? String(i + 2) : 'boss',
    strength: strengthAt(depth + i / stages.length),
    ...stage,
  })),
  { id: 'boss', spawns: NOBODY, strength: strengthAt(depth + (stages.length - 1) / stages.length), ...end },
];

// The floors, sorted by how deep they are. A run starts on the first one. `look`
// is a set of colours in src/render/looks.js. `depth` is how many levels down it is, from zero.
// Several floors can be as deep as each other.
//
// A floor is either one large map or several stages, and sim/stages.js has how the two go together.
// `map` is a file in src/maps/. A floor in `stages` has one for each of them, and each stage can
// have anything of its own that a floor can have, instead of the floor's. Besides that:
//   kinds  which of the floor's monsters are there. All of them, if it's left out
//   pets   how many wild ones
//   pack   how many monsters come at once when you first walk into a room
//   boss   which one from data/bosses.js waits there. The ladders only open once it's beaten
// You leave a stage by the path that ends at its E.
//
// `guard` is a place like that in front of a hidden floor, with a boss that you have to beat to get in.
// Until then you haven't been to the floor itself, so it goes by its own `title`.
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

// Five levels, from the forest down to the mountain. Every floor above the last has at least two
// ways down. The ones to the caves and the city are all hidden, and from the forest they skip a level.
export const FLOORS = [
  {
    name: 'Forest',
    look: 'forest',
    depth: 0,
    // The first stage has only goblins, the wolves come with the second and the myconids with the
    // third. On the second, pale crystals lead over a hill to the hidden ladder to the caves. On the
    // fourth, broken paving and standing stones lead up to the one to the city.
    stages: inStages(
      0,
      [
        { map: 'forest-1', kinds: ['goblin'], chests: 4, pets: 2, pack: 6 },
        { map: 'forest-2', kinds: ['goblin', 'wolf'], chests: 4, riches: 1, pets: 2, pack: 8, ladders: [{ spot: 0, to: 'Crystal caves', hidden: true }] },
        { map: 'forest-3', chests: 5, riches: 1, pets: 2, pack: 10, kinds: ['goblin', 'wolf', 'myconid'] },
        { map: 'forest-4', chests: 5, riches: 1, pets: 2, pack: 12, kinds: ['goblin', 'wolf', 'myconid'], ladders: [{ spot: 0, to: 'Buried city', hidden: true }] },
        { map: 'forest-5', chests: 5, riches: 1, pets: 2, pack: 14, kinds: ['goblin', 'wolf', 'myconid'] },
      ],
      { map: 'forest-boss', boss: 'hollow-oak', ladders: [{ spot: 0, to: 'Desert' }, { spot: 1, to: 'Sunken marsh' }] },
    ),
    pets: { count: 0, kinds: ['fox', 'owl'], level: 1 },
    strength: strengthAt(0),
    spawns: {
      firstAfter: 1,
      perSecond: [1.1, 1.7, 2.4, 3.2, 4.5, 7],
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
    about: 'Coins are worth twice as much here, and pets are stronger',
    // The caravan road goes to the garden, and it gets greener on the way. Broken paving and
    // standing stones lead to the city.
    ladders: [{ spot: 1, to: 'Walled garden' }, { spot: 0, to: 'Buried city', hidden: true }],
    farApart: 55,
    chests: 12,
    riches: 1,
    pets: { count: 22, kinds: ['tortoise', 'hawk'], level: 4 },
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
    name: 'Sunken marsh',
    map: 'marsh',
    look: 'marsh',
    depth: 1,
    about: 'Mud slows you down. The lantern posts mark the firm way through',
    // The posts end at the garden's. Pale crystals in the mud lead to the caves.
    ladders: [{ spot: 1, to: 'Walled garden' }, { spot: 0, to: 'Crystal caves', hidden: true }],
    farApart: 75,
    chests: 12,
    riches: 1,
    pets: { count: 22, kinds: ['owl', 'tortoise'], level: 4 },
    strength: strengthAt(1),
    spawns: {
      firstAfter: 2,
      perSecond: [0.8, 1.3, 2, 3, 4.5, 7],
      kinds: [
        { kind: 'toad', share: 5 },
        { kind: 'dragonfly', share: 3 },
        { kind: 'troll', share: 1, from: 60 },
      ],
      elites: { first: 60, every: 40 },
      most: 180,
    },
  },
  {
    name: 'Buried city',
    map: 'city',
    look: 'city',
    depth: 2,
    about: 'Every gate has a lever somewhere that opens it',
    guard: { id: 'guard', title: 'The city gate', depth: 1, map: 'city-guard', boss: 'last-sentinel', spawns: NOBODY, strength: strengthAt(1), ladders: [{ spot: 0, within: true }] },
    // One is in the palace and one in the graveyard's crypt. A street of whole paving leads from
    // every gate towards the lever that opens it.
    ladders: [{ spot: 0, to: 'Frozen lake' }, { spot: 1, to: 'Ember depths', hidden: true }],
    levers: [{ spot: 0, gate: 0 }, { spot: 1, gate: 4 }, { spot: 2, gate: 1 }, { spot: 3, gate: 3 }, { spot: 4, gate: 2 }, { spot: 5, gate: 5 }],
    farApart: 70,
    chests: 13,
    riches: 3,
    pets: { count: 16, kinds: ['fox', 'leopard'], level: 8 },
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
    name: 'Walled garden',
    map: 'garden',
    look: 'garden',
    depth: 2,
    about: 'A maze of hedges. The statues line the ways that lead somewhere',
    // From the fountain, one row of statues goes to scorched ground and the other to ice.
    ladders: [{ spot: 1, to: 'Ember depths' }, { spot: 0, to: 'Frozen lake' }],
    farApart: 85,
    chests: 13,
    riches: 3,
    pets: { count: 16, kinds: ['fox', 'hawk'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.7, 1.1, 1.8, 2.9, 5, 8],
      kinds: [
        { kind: 'scarecrow', share: 4 },
        { kind: 'crow', share: 4 },
        { kind: 'snail', share: 2 },
      ],
      elites: { first: 45, every: 30 },
      most: 200,
    },
  },
  {
    name: 'Crystal caves',
    map: 'caves',
    look: 'caves',
    depth: 2,
    light: 0.36,
    about: 'You only see as far as your light. The crystals keep theirs',
    guard: { id: 'guard', title: 'The mouth of the caves', depth: 1, map: 'caves-guard', boss: 'pale-stag', light: undefined, spawns: NOBODY, strength: strengthAt(1), ladders: [{ spot: 0, within: true }] },
    // The crystals grow thicker the nearer you are to the first one. A frozen stream leads to the other.
    ladders: [{ spot: 0, to: 'Ember depths' }, { spot: 1, to: 'Frozen lake', hidden: true }],
    farApart: 80,
    chests: 13,
    riches: 3,
    pets: { count: 16, kinds: ['bear', 'hawk'], level: 8 },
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
    name: 'Ember depths',
    map: 'ember',
    look: 'ember',
    depth: 3,
    about: 'Stay off the vents when they glow. They burn monsters too',
    // Every river of lava runs down to the lake beside the first one. The other is past the
    // eastern peak, where most of the vents are.
    ladders: [{ spot: 1, to: 'Mountain' }, { spot: 0, to: 'Mountain', hidden: true }],
    farApart: 75,
    chests: 13,
    riches: 3,
    pets: { count: 16, kinds: ['bear', 'tortoise'], level: 12 },
    strength: strengthAt(3),
    spawns: {
      firstAfter: 2,
      perSecond: [0.7, 1.1, 1.8, 2.9, 5, 8],
      kinds: [
        { kind: 'imp', share: 5 },
        { kind: 'salamander', share: 3 },
        { kind: 'crab', share: 2 },
      ],
      elites: { first: 45, every: 30 },
      most: 200,
    },
  },
  {
    name: 'Frozen lake',
    map: 'frozen',
    look: 'frozen',
    depth: 3,
    about: 'You slide on the ice. The frozen river runs to the way down',
    // Standing stones lead over the snow to the other one, on top of the north shore.
    ladders: [{ spot: 1, to: 'Mountain' }, { spot: 0, to: 'Mountain', hidden: true }],
    farApart: 75,
    chests: 13,
    riches: 3,
    pets: { count: 16, kinds: ['leopard', 'owl'], level: 12 },
    strength: strengthAt(3),
    spawns: {
      firstAfter: 2,
      perSecond: [0.7, 1.1, 1.8, 2.9, 5, 8],
      kinds: [
        { kind: 'draugr', share: 4 },
        { kind: 'hare', share: 4 },
        { kind: 'walrus', share: 2 },
      ],
      elites: { first: 45, every: 30 },
      most: 200,
    },
  },
  {
    name: 'Mountain',
    map: 'mountain',
    look: 'mountain',
    depth: 4,
    about: 'There is no way further down. Hold out until time runs out',
    ladders: [],
    farApart: 0,
    chests: 10,
    riches: 3,
    pets: { count: 16, kinds: ['bear', 'leopard'], level: 16 },
    strength: strengthAt(4),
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
