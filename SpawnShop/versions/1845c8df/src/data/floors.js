// How much harder each level is than the one above it. What it pays is in prices.js. It multiplies
// again on every level, so the third one is this much squared.
export const DEEPER = {
  hp: 2.5, // of the monsters
  damage: 1.5, // that they do
};

const strengthAt = (depth) => Object.fromEntries(Object.entries(DEEPER).map(([what, times]) => [what, times ** depth]));

// You get to a floor in gear from the one above it, and can make better gear once you've gathered
// some of what it has. So its first stage is easier than the floor's own strength by this much of
// a level, the next ones climb to it in even steps, and the boss has all of it.
const EASIER = 0.65;

// A floor that is still one large map is this much easier everywhere, until it gets its stages.
const WITHOUT_STAGES = 0.5;

// Nothing arrives by itself where a boss is. It calls its own.
const NOBODY = { firstAfter: Infinity, perSecond: [0], kinds: [], elites: null, most: 0 };

// The stages of a floor in order, and the one with its boss at the end. `from` and `to` are how
// strong the first and the last stage are, in levels.
const inStages = (depth, stages, end, { from = depth - EASIER, to = depth } = {}) => [
  ...stages.map((stage, i) => ({
    id: String(i + 1),
    number: i + 1,
    next: i + 1 < stages.length ? String(i + 2) : 'boss',
    strength: strengthAt(from + ((to - from) * i) / (stages.length - 1)),
    ...stage,
  })),
  { id: 'boss', spawns: NOBODY, strength: strengthAt(depth), ...end },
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
//   called what that place is called
// You leave a stage by the path that ends at its E.
//
// `guard` is a place like that in front of a hidden floor, with a boss that you have to beat to get in.
// Until then you haven't been to the floor itself, so it goes by its own `title`.
//
// `ladders` are the ways down, the same ones every run. `spot` says which of the map's
// ladder spots (L) it is, counting from zero at the top left, and `to` is the name of the
// floor it leads to. A `hidden` one only goes on the minimap once you've been close to it.
// A floor without any is a last floor. `farApart` is the shortest walk allowed between the
// start and any ladder, in squares. `strength` multiplies the monsters' HP and
// damage.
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
//   perSecond  how many a second, at 0, 1, 2... minutes after you got to this stage, or to
//              the floor if it has none. It slides from one to the next, and stays at
//              the last one after that
//   kinds      which ones, by share
//   elites     the first one, in seconds into the trip, and how long between them
//   most       never more than this many at once

// Five levels, from the forest down to the mountain. Down to the third, every floor has at least two
// ways on. The ones to the caves and the city are all hidden, and from the forest they skip a level.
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
        { map: 'forest-1', kinds: ['goblin'], chests: 4, pets: 2, pack: 4 },
        { map: 'forest-2', kinds: ['goblin', 'wolf'], chests: 4, riches: 1, pets: 2, pack: 5, ladders: [{ spot: 0, to: 'Crystal caves', hidden: true }] },
        { map: 'forest-3', chests: 5, riches: 1, pets: 2, pack: 5, kinds: ['goblin', 'wolf', 'myconid'] },
        { map: 'forest-4', chests: 5, riches: 1, pets: 2, pack: 6, kinds: ['goblin', 'wolf', 'myconid'], ladders: [{ spot: 0, to: 'Buried city', hidden: true }] },
        { map: 'forest-5', chests: 5, riches: 1, pets: 2, pack: 7, kinds: ['goblin', 'wolf', 'myconid'] },
      ],
      { map: 'forest-boss', called: 'the last clearing', boss: 'hollow-oak', ladders: [{ spot: 0, to: 'Desert' }, { spot: 1, to: 'Sunken marsh' }] },
      { from: 0, to: 0.25 }, // the first gear doesn't make you much stronger yet
    ),
    pets: { count: 0, kinds: ['fox', 'owl'], level: 1 },
    strength: strengthAt(0),
    spawns: {
      firstAfter: 1,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.8, 2.5],
      kinds: [
        { kind: 'goblin', share: 6 },
        { kind: 'wolf', share: 2 },
        { kind: 'myconid', share: 1 },
      ],
      elites: { first: 75, every: 50 },
      most: 150,
    },
  },
  {
    name: 'Desert',
    look: 'desert',
    depth: 1,
    about: 'The monsters are stronger here, and what you find is worth twice as much',
    // The cobras come with the second stage and the mummies with the third. The fifth is where the
    // garden's water starts, and it's greener there. On the fourth, broken paving and standing
    // stones lead up to the hidden ladder to the city.
    stages: inStages(
      1,
      [
        { map: 'desert-1', kinds: ['scorpion'], chests: 4, pets: 2, pack: 5 },
        { map: 'desert-2', kinds: ['scorpion', 'cobra'], chests: 4, riches: 1, pets: 2, pack: 6 },
        { map: 'desert-3', chests: 4, riches: 1, pets: 2, pack: 7 },
        { map: 'desert-4', chests: 5, riches: 1, pets: 2, pack: 7, ladders: [{ spot: 0, to: 'Buried city', hidden: true }] },
        { map: 'desert-5', chests: 5, riches: 1, pets: 2, pack: 8 },
      ],
      { map: 'desert-boss', called: 'the deep sand', boss: 'dune-wyrm', ladders: [{ spot: 0, to: 'Walled garden' }] },
    ),
    pets: { count: 0, kinds: ['tortoise', 'hawk'], level: 4 },
    strength: strengthAt(1),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
      kinds: [
        { kind: 'cobra', share: 3 },
        { kind: 'scorpion', share: 5 },
        { kind: 'mummy', share: 1 },
      ],
      elites: { first: 60, every: 40 },
      most: 180,
    },
  },
  {
    name: 'Sunken marsh',
    look: 'marsh',
    depth: 1,
    about: 'Mud slows you down. The lantern posts mark the firm way through',
    // The dragonflies come with the second stage and the trolls with the third. There the pale
    // crystals leave the way that the posts mark, and go over the mud to the hidden ladder to the
    // caves. The fifth ends on the garden's paving.
    stages: inStages(
      1,
      [
        { map: 'marsh-1', kinds: ['toad'], chests: 4, pets: 2, pack: 5 },
        { map: 'marsh-2', kinds: ['toad', 'dragonfly'], chests: 4, riches: 1, pets: 2, pack: 6 },
        { map: 'marsh-3', chests: 4, riches: 1, pets: 2, pack: 7, ladders: [{ spot: 0, to: 'Crystal caves', hidden: true }] },
        { map: 'marsh-4', chests: 5, riches: 1, pets: 2, pack: 7 },
        { map: 'marsh-5', chests: 5, riches: 1, pets: 2, pack: 8 },
      ],
      { map: 'marsh-boss', called: 'the old landing', boss: 'drowned-ferryman', ladders: [{ spot: 0, to: 'Walled garden' }] },
    ),
    pets: { count: 0, kinds: ['owl', 'tortoise'], level: 4 },
    strength: strengthAt(1),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
      kinds: [
        { kind: 'toad', share: 5 },
        { kind: 'dragonfly', share: 3 },
        { kind: 'troll', share: 1 },
      ],
      elites: { first: 60, every: 40 },
      most: 180,
    },
  },
  {
    name: 'Buried city',
    look: 'city',
    depth: 2,
    about: 'Every gate has a lever somewhere that opens it',
    guard: { id: 'guard', title: 'The city gate', depth: 1, map: 'city-guard', boss: 'last-sentinel', spawns: NOBODY, strength: strengthAt(1), ladders: [{ spot: 0, within: true }] },
    // A street of whole paving leads from every gate towards the lever that opens it. The gates in the
    // first, the fourth and the fifth stage are in your way. Behind the others is a yard with a rich
    // chest, the crypt with the ladder to the ember depths, and the treasury.
    stages: inStages(
      2,
      [
        { map: 'city-1', kinds: ['guard'], chests: 4, pets: 2, pack: 5, levers: [{ spot: 0, gate: 0 }] },
        { map: 'city-2', kinds: ['guard', 'wraith'], chests: 4, riches: 1, pets: 2, pack: 6, levers: [{ spot: 0, gate: 0 }] },
        { map: 'city-3', chests: 4, riches: 1, pets: 2, pack: 7, levers: [{ spot: 0, gate: 0 }], ladders: [{ spot: 0, to: 'Ember depths', hidden: true }] },
        { map: 'city-4', chests: 5, riches: 1, pets: 2, pack: 7, levers: [{ spot: 0, gate: 0 }] },
        { map: 'city-5', chests: 5, riches: 1, pets: 2, pack: 8, levers: [{ spot: 0, gate: 0 }, { spot: 1, gate: 1 }] },
      ],
      { map: 'city-boss', called: 'the throne room', boss: 'buried-king', ladders: [{ spot: 0, to: 'Frozen lake' }] },
    ),
    pets: { count: 0, kinds: ['fox', 'leopard'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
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
    look: 'garden',
    depth: 2,
    about: 'Lawns between high hedges, and a maze. The statues stand along the way through it',
    // In the fourth stage the statues stand along the way through the maze. In the last one the garden
    // is half burnt and half frozen, and behind the queen there is a ladder on either side.
    stages: inStages(
      2,
      [
        { map: 'garden-1', kinds: ['scarecrow'], chests: 4, pets: 2, pack: 5 },
        { map: 'garden-2', kinds: ['scarecrow', 'crow'], chests: 4, riches: 1, pets: 2, pack: 6 },
        { map: 'garden-3', chests: 4, riches: 1, pets: 2, pack: 7 },
        { map: 'garden-4', chests: 5, riches: 1, pets: 2, pack: 7 },
        { map: 'garden-5', chests: 5, riches: 1, pets: 2, pack: 8 },
      ],
      { map: 'garden-boss', called: 'the rose court', boss: 'thorn-queen', ladders: [{ spot: 1, to: 'Ember depths' }, { spot: 0, to: 'Frozen lake' }] },
    ),
    pets: { count: 0, kinds: ['fox', 'hawk'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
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
    look: 'caves',
    depth: 2,
    light: 0.36,
    about: 'You only see as far as your light. The crystals keep theirs',
    guard: { id: 'guard', title: 'The mouth of the caves', depth: 1, map: 'caves-guard', boss: 'pale-stag', light: undefined, spawns: NOBODY, strength: strengthAt(1), ladders: [{ spot: 0, within: true }] },
    // Crystals follow the way on, and every stage has more of them. In the third one a frozen stream
    // leaves the lake, and leads to the ladder to the frozen lake. You see further where the boss is,
    // because so many crystals are there.
    stages: inStages(
      2,
      [
        { map: 'caves-1', kinds: ['kobold'], chests: 4, pets: 2, pack: 5 },
        { map: 'caves-2', kinds: ['kobold', 'spider'], chests: 4, riches: 1, pets: 2, pack: 6 },
        { map: 'caves-3', chests: 4, riches: 1, pets: 2, pack: 7, ladders: [{ spot: 0, to: 'Frozen lake', hidden: true }] },
        { map: 'caves-4', chests: 5, riches: 1, pets: 2, pack: 7 },
        { map: 'caves-5', chests: 5, riches: 1, pets: 2, pack: 8 },
      ],
      { map: 'caves-boss', called: 'the nest', boss: 'brood-mother', light: 0.5, ladders: [{ spot: 0, to: 'Ember depths' }] },
    ),
    pets: { count: 0, kinds: ['bear', 'hawk'], level: 8 },
    strength: strengthAt(2),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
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
    look: 'ember',
    depth: 3,
    about: 'Stay off the vents when they glow. They burn monsters too',
    // Rivers of lava run through every stage, and in the fifth all of them run to the old furnace.
    // The fourth has the most vents, and a ledge that none of them reach.
    stages: inStages(
      3,
      [
        { map: 'ember-1', kinds: ['imp'], chests: 4, pets: 2, pack: 5 },
        { map: 'ember-2', kinds: ['imp', 'salamander'], chests: 4, riches: 1, pets: 2, pack: 6 },
        { map: 'ember-3', chests: 4, riches: 1, pets: 2, pack: 7 },
        { map: 'ember-4', chests: 5, riches: 1, pets: 2, pack: 7 },
        { map: 'ember-5', chests: 5, riches: 1, pets: 2, pack: 8 },
      ],
      { map: 'ember-boss', called: 'the forge', boss: 'cinder-smith', ladders: [{ spot: 0, to: 'Mountain' }] },
    ),
    pets: { count: 0, kinds: ['bear', 'tortoise'], level: 12 },
    strength: strengthAt(3),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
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
    look: 'frozen',
    depth: 3,
    about: 'You slide on the ice. The frozen river is the way on',
    // The river runs through every stage: a brook, then pools, then a lake with islands. In the fourth
    // the stones along the road of the dead lead away from it, up to a ring with a rich chest. The
    // fifth is the deep lake, where a mammoth stands in the ice.
    stages: inStages(
      3,
      [
        { map: 'frozen-1', kinds: ['draugr'], chests: 4, pets: 2, pack: 5 },
        { map: 'frozen-2', kinds: ['draugr', 'hare'], chests: 4, riches: 1, pets: 2, pack: 6 },
        { map: 'frozen-3', chests: 4, riches: 1, pets: 2, pack: 7 },
        { map: 'frozen-4', chests: 5, riches: 1, pets: 2, pack: 7 },
        { map: 'frozen-5', chests: 5, riches: 1, pets: 2, pack: 8 },
      ],
      { map: 'frozen-boss', called: 'the thaw', boss: 'rime-tusker', ladders: [{ spot: 0, to: 'Mountain' }] },
    ),
    pets: { count: 0, kinds: ['leopard', 'owl'], level: 12 },
    strength: strengthAt(3),
    spawns: {
      firstAfter: 2,
      perSecond: [0.4, 0.6, 0.9, 1.3, 1.9, 2.8],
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
    about: 'There is no way further down. Nothing is worth more than what you find here',
    ladders: [],
    farApart: 0,
    chests: 10,
    riches: 3,
    pets: { count: 16, kinds: ['bear', 'leopard'], level: 16 },
    strength: strengthAt(4 - WITHOUT_STAGES),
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
