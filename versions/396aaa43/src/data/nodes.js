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
    branch: 'fight', name: 'Sharp edge', at: [-1, 1], after: ['start'], costs: [15, 35, 70, 130, 220],
    text: '8% more damage',
    changes: [{ stat: 'damage', add: 0.08 }],
  },
  tough: {
    branch: 'fight', name: 'Hardy', at: [-2, 0], after: ['edge'], costs: [20, 40, 80, 140, 220],
    text: '10 more max HP',
    changes: [{ stat: 'maxHp', add: 10 }],
  },
  quick: {
    branch: 'fight', name: 'Fast draw', at: [-2, 2], after: ['edge'], costs: [40, 80, 150, 250],
    text: 'Every weapon is 6% faster',
    changes: [{ stat: 'haste', add: 0.06 }],
  },
  practice: {
    branch: 'fight', name: 'Knife practice', at: [-3, 1], after: ['tough', 'quick'], costs: [60, 150, 300],
    text: 'Your knife starts one level higher',
    changes: [{ stat: 'firstLevel', add: 1 }],
  },
  mail: {
    branch: 'fight', name: 'Chain mail', at: [-3, 0], after: ['tough'], costs: [120, 260],
    text: 'Every hit hurts 1 HP less',
    changes: [{ stat: 'armor', add: 1 }],
  },
  reach: {
    branch: 'fight', name: 'Long reach', at: [-3, 2], after: ['quick'], costs: [80, 160, 300],
    text: 'Everything your weapons hit with is 8% wider',
    changes: [{ stat: 'area', add: 0.08 }],
  },
  wind: {
    branch: 'fight', name: 'Second wind', at: [-4, 0], after: ['mail'], costs: [600],
    text: 'Get back up once a run, with half your HP',
    changes: [{ stat: 'revives', add: 1 }],
  },
  more: {
    branch: 'fight', name: 'Full quiver', at: [-4, 1], after: ['practice', 'reach'], costs: [800],
    text: 'One more knife, stone and lightning bolt at a time',
    changes: [{ stat: 'extra', add: 1 }],
  },

  // Explore
  boots: {
    branch: 'explore', name: 'Light boots', at: [0, -1], after: ['start'], costs: [15, 35, 75, 140],
    text: 'Walk 5% faster',
    changes: [{ stat: 'speed', add: 4.1 }],
  },
  eyes: {
    branch: 'explore', name: 'Keen eyes', at: [-1, -2], after: ['boots'], costs: [20, 45, 90],
    text: 'See 20% further on the map',
    changes: [{ stat: 'sight', add: 48 }],
  },
  early: {
    branch: 'explore', name: 'Early start', at: [1, -2], after: ['boots'], costs: [30, 70, 140],
    text: '20 more seconds in every run',
    changes: [{ stat: 'time', add: 20 }],
  },
  map: {
    branch: 'explore', name: 'Old map', at: [-2, -3], after: ['eyes'], costs: [80, 220],
    text: 'The map circles where the ladder is. The second rank does it more closely',
    changes: [{ stat: 'hint', add: 1 }],
  },
  chests: {
    branch: 'explore', name: 'Treasure nose', at: [-1, -3], after: ['eyes'], costs: [90, 220],
    text: 'One more chest on every floor',
    changes: [{ stat: 'chests', add: 1 }],
  },
  herbs: {
    branch: 'explore', name: 'Herb pouch', at: [0, -3], after: ['eyes', 'early'], costs: [40, 90, 170],
    text: 'Chests heal 10 more HP',
    changes: [{ stat: 'heal', add: 10 }],
  },
  study: {
    branch: 'explore', name: 'Field notes', at: [1, -3], after: ['early'], costs: [60, 130, 250],
    text: 'Gems give 8% more XP',
    changes: [{ stat: 'learning', add: 0.08 }],
  },
  late: {
    branch: 'explore', name: 'Long day', at: [1, -4], after: ['study'], costs: [300, 600],
    text: '30 more seconds in every run',
    changes: [{ stat: 'time', add: 30 }],
  },

  // Gold
  coins: {
    branch: 'gold', name: 'Heavy coins', at: [1, 1], after: ['start'], costs: [15, 35, 70, 130, 220],
    text: 'Coins are worth 10% more',
    changes: [{ stat: 'greed', add: 0.1 }],
  },
  magnet: {
    branch: 'gold', name: 'Lodestone', at: [2, 0], after: ['coins'], costs: [20, 45, 90],
    text: 'Coins and gems come to you from 25% further away',
    changes: [{ stat: 'magnet', add: 11 }],
  },
  pockets: {
    branch: 'gold', name: 'Loose pockets', at: [2, 2], after: ['coins'], costs: [40, 90, 180],
    text: 'Monsters drop coins 20% more often',
    changes: [{ stat: 'luck', add: 0.2 }],
  },
  pay: {
    branch: 'gold', name: "Explorer's pay", at: [3, 1], after: ['magnet', 'pockets'], costs: [50, 110, 220],
    text: '50% more gold for how deep you get',
    changes: [{ stat: 'purse', add: 0.5 }],
  },
  spoils: {
    branch: 'gold', name: 'Big spoils', at: [3, 0], after: ['magnet'], costs: [60, 140, 280],
    text: 'Elites and chests hold 25% more coins',
    changes: [{ stat: 'spoils', add: 0.25 }],
  },
  hunt: {
    branch: 'gold', name: 'Crown hunt', at: [3, 2], after: ['pockets'], costs: [120, 280],
    text: 'Elites arrive 25% more often',
    changes: [{ stat: 'elites', add: 0.25 }],
  },
  favour: {
    branch: 'gold', name: 'Called favour', at: [4, 0], after: ['spoils'], costs: [700],
    text: 'Pick one more perk before each run',
    changes: [{ stat: 'picks', add: 1 }],
  },
  touch: {
    branch: 'gold', name: 'Golden touch', at: [4, 1], after: ['pay', 'hunt'], costs: [300, 600],
    text: 'Coins are worth 25% more',
    changes: [{ stat: 'greed', add: 0.25 }],
  },
};
