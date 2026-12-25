// The node tree. You buy nodes with gold between runs and keep them for good.
//
//   text     what one rank does
//   costs    the price of each rank, so also how many there are
//   after    owning any one of these lets you buy it. Only the first node has none
//   at       where it is on the screen, as column and row from the first node
//   changes  what one rank does to the stats in stats.js

export const NODES = {
  start: {
    branch: 'start', name: 'Head start', at: [0, 0], after: [], costs: [10],
    text: 'Pick a perk before each run',
    changes: [{ stat: 'picks', add: 1 }],
  },

  // Fight
  edge: {
    branch: 'fight', name: 'Sharp edge', at: [-1, 1], after: ['start'], costs: [15, 40, 100, 250, 600],
    text: '8% more damage',
    changes: [{ stat: 'damage', add: 0.08 }],
  },
  tough: {
    branch: 'fight', name: 'Hardy', at: [-2, 0], after: ['edge'], costs: [20, 50, 120, 300, 700],
    text: '10 more max HP',
    changes: [{ stat: 'maxHp', add: 10 }],
  },
  quick: {
    branch: 'fight', name: 'Fast draw', at: [-2, 2], after: ['edge'], costs: [40, 100, 250, 600],
    text: 'Every weapon is 6% faster',
    changes: [{ stat: 'haste', add: 0.06 }],
  },
  practice: {
    branch: 'fight', name: 'Knife practice', at: [-3, 1], after: ['tough', 'quick'], costs: [100, 300, 900],
    text: 'Your knife starts one level higher',
    changes: [{ stat: 'firstLevel', add: 1 }],
  },
  mail: {
    branch: 'fight', name: 'Chain mail', at: [-3, 0], after: ['tough'], costs: [200, 600],
    text: 'Every hit hurts 1 HP less',
    changes: [{ stat: 'armor', add: 1 }],
  },
  reach: {
    branch: 'fight', name: 'Long reach', at: [-3, 2], after: ['quick'], costs: [120, 350, 1000],
    text: 'Everything your weapons hit with is 8% wider',
    changes: [{ stat: 'area', add: 0.08 }],
  },
  wind: {
    branch: 'fight', name: 'Second wind', at: [-4, 0], after: ['mail'], costs: [2500],
    text: 'Get back up once a run, with half your HP',
    changes: [{ stat: 'revives', add: 1 }],
  },
  more: {
    branch: 'fight', name: 'Full quiver', at: [-4, 1], after: ['practice', 'reach'], costs: [4000],
    text: 'One more knife, stone and lightning bolt at a time',
    changes: [{ stat: 'extra', add: 1 }],
  },

  // Explore
  boots: {
    branch: 'explore', name: 'Light boots', at: [0, -1], after: ['start'], costs: [15, 40, 110, 300],
    text: 'Walk 5% faster',
    changes: [{ stat: 'speed', add: 4.1 }],
  },
  eyes: {
    branch: 'explore', name: 'Keen eyes', at: [-1, -2], after: ['boots'], costs: [20, 60, 180],
    text: 'See 20% further on the map',
    changes: [{ stat: 'sight', add: 64 }],
  },
  map: {
    branch: 'explore', name: 'Old map', at: [-2, -3], after: ['eyes'], costs: [100, 400],
    text: 'The map shows where two of the chests are on every floor',
    changes: [{ stat: 'marked', add: 2 }],
  },
  chests: {
    branch: 'explore', name: 'Treasure nose', at: [-1, -3], after: ['eyes'], costs: [150, 500],
    text: 'One more chest on every floor',
    changes: [{ stat: 'chests', add: 1 }],
  },
  herbs: {
    branch: 'explore', name: 'Herb pouch', at: [0, -3], after: ['eyes', 'study'], costs: [60, 180, 500],
    text: 'Chests heal 10 more HP',
    changes: [{ stat: 'heal', add: 10 }],
  },
  study: {
    branch: 'explore', name: 'Field notes', at: [1, -2], after: ['boots'], costs: [40, 130, 400],
    text: 'Gems give 8% more XP',
    changes: [{ stat: 'learning', add: 0.08 }],
  },

  // Time. A run starts at one minute, and each of these is worth one more
  early: {
    branch: 'time', name: 'Early start', at: [0, 1], after: ['start'], costs: [10, 20, 40, 80],
    text: '15 more seconds in every run',
    changes: [{ stat: 'time', add: 15 }],
  },
  late: {
    branch: 'time', name: 'Long day', at: [0, 2], after: ['early'], costs: [120, 200, 320],
    text: '20 more seconds in every run',
    changes: [{ stat: 'time', add: 20 }],
  },
  lantern: {
    branch: 'time', name: 'Lantern', at: [0, 3], after: ['late'], costs: [500, 800, 1200],
    text: '20 more seconds in every run',
    changes: [{ stat: 'time', add: 20 }],
  },
  oil: {
    branch: 'time', name: 'Midnight oil', at: [0, 4], after: ['lantern'], costs: [2000, 3000],
    text: '30 more seconds in every run',
    changes: [{ stat: 'time', add: 30 }],
  },

  // Gold
  coins: {
    branch: 'gold', name: 'Heavy coins', at: [1, 1], after: ['start'], costs: [15, 40, 100, 250, 600],
    text: 'Coins are worth 10% more',
    changes: [{ stat: 'greed', add: 0.1 }],
  },
  magnet: {
    branch: 'gold', name: 'Lodestone', at: [2, 0], after: ['coins'], costs: [20, 60, 180],
    text: 'Coins and gems come to you from 25% further away',
    changes: [{ stat: 'magnet', add: 11 }],
  },
  pockets: {
    branch: 'gold', name: 'Loose pockets', at: [2, 2], after: ['coins'], costs: [40, 120, 350],
    text: 'Monsters drop coins 20% more often',
    changes: [{ stat: 'luck', add: 0.2 }],
  },
  pay: {
    branch: 'gold', name: "Explorer's pay", at: [3, 1], after: ['magnet', 'pockets'], costs: [80, 250, 700],
    text: '50% more gold for how deep you get',
    changes: [{ stat: 'purse', add: 0.5 }],
  },
  spoils: {
    branch: 'gold', name: 'Big spoils', at: [3, 0], after: ['magnet'], costs: [100, 300, 900],
    text: 'Elites and chests hold 25% more coins',
    changes: [{ stat: 'spoils', add: 0.25 }],
  },
  hunt: {
    branch: 'gold', name: 'Crown hunt', at: [3, 2], after: ['pockets'], costs: [200, 600],
    text: 'Elites arrive 25% more often',
    changes: [{ stat: 'elites', add: 0.25 }],
  },
  favour: {
    branch: 'gold', name: 'Called favour', at: [4, 0], after: ['spoils'], costs: [3000],
    text: 'Pick one more perk before each run',
    changes: [{ stat: 'picks', add: 1 }],
  },
  touch: {
    branch: 'gold', name: 'Golden touch', at: [4, 1], after: ['pay', 'hunt'], costs: [1500, 3500],
    text: 'Coins are worth 25% more',
    changes: [{ stat: 'greed', add: 0.25 }],
  },

  // Pets
  fed: {
    branch: 'pets', name: 'Well fed', at: [1, -1], after: ['start'], costs: [15, 40, 110, 300],
    text: 'Pets have 15% more HP',
    changes: [{ stat: 'petHp', add: 0.15 }],
  },
  teeth: {
    branch: 'pets', name: 'Sharp teeth', at: [2, -1], after: ['fed'], costs: [20, 60, 150, 400, 900],
    text: 'Pets do 10% more damage',
    changes: [{ stat: 'petDamage', add: 0.1 }],
  },
  rest: {
    branch: 'pets', name: 'Good rest', at: [2, -2], after: ['fed'], costs: [40, 130, 400],
    text: 'Pets recover 40% faster when nothing hurts them',
    changes: [{ stat: 'petRest', add: 0.4 }],
  },
  tracks: {
    branch: 'pets', name: 'Animal tracks', at: [2, -3], after: ['rest'], costs: [200],
    text: 'The map shows every wild pet on the floor',
    changes: [{ stat: 'petTracks', add: 1 }],
  },
  learner: {
    branch: 'pets', name: 'Quick learner', at: [3, -1], after: ['teeth'], costs: [150, 500, 1500],
    text: 'Pets start one level higher',
    changes: [{ stat: 'petLevel', add: 1 }],
  },
  fur: {
    branch: 'pets', name: 'Thick fur', at: [3, -2], after: ['rest'], costs: [120, 350],
    text: 'Every hit hurts your pet 1 HP less',
    changes: [{ stat: 'petArmor', add: 1 }],
  },
  loyal: {
    branch: 'pets', name: 'Loyal', at: [4, -2], after: ['fur', 'learner'], costs: [2000],
    text: 'Your pet gets back up once a run, with half its HP',
    changes: [{ stat: 'petRevives', add: 1 }],
  },
  friend: {
    branch: 'pets', name: 'Old friend', at: [4, -1], after: ['learner'], costs: [2500],
    text: 'A random pet comes with you from the start of each run',
    changes: [{ stat: 'petFriend', add: 1 }],
  },

  // Allies
  warrior: {
    branch: 'allies', name: 'Warrior', at: [-1, -1], after: ['start'], costs: [80],
    text: 'A warrior fights beside you in every run',
    changes: [{ stat: 'warrior', add: 1 }],
  },
  blade: {
    branch: 'allies', name: 'Broad blade', at: [-2, -1], after: ['warrior'], costs: [150, 500],
    text: "The warrior's Slash gets 25% wider, then does 50% more damage",
    changes: [{ stat: 'warriorSkill', add: 1 }],
  },
  archer: {
    branch: 'allies', name: 'Archer', at: [-2, -2], after: ['warrior'], costs: [400],
    text: 'An archer fights beside you in every run',
    changes: [{ stat: 'archer', add: 1 }],
  },
  arrows: {
    branch: 'allies', name: 'Spare arrows', at: [-3, -3], after: ['archer'], costs: [500, 1200],
    text: 'The archer shoots two arrows, then stronger ones that go through a monster',
    changes: [{ stat: 'archerSkill', add: 1 }],
  },
  mage: {
    branch: 'allies', name: 'Mage', at: [-3, -2], after: ['archer'], costs: [1200],
    text: 'A mage fights beside you in every run',
    changes: [{ stat: 'mage', add: 1 }],
  },
  coals: {
    branch: 'allies', name: 'Hot coals', at: [-4, -3], after: ['mage'], costs: [800, 2000],
    text: "The mage's Fireball bursts 30% wider, then does 50% more damage",
    changes: [{ stat: 'mageSkill', add: 1 }],
  },
  banner: {
    branch: 'allies', name: 'War banner', at: [-3, -1], after: ['blade', 'mage'], costs: [250, 700, 1800],
    text: 'Your allies do 10% more damage',
    changes: [{ stat: 'allyDamage', add: 0.1 }],
  },
};
