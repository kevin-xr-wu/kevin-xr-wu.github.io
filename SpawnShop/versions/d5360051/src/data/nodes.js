// The node tree. You buy nodes with gold between runs and keep them for good. There are few
// ranks and each one is large, so you can tell what you bought in the very next run. The
// second node of every branch changes how you play.
//
//   text     what one rank does
//   costs    the price of each rank, so also how many there are
//   after    owning any one of these lets you buy it. Only the first node has none
//   at       where it is on the screen, as column and row from the first node
//   changes  what one rank does to the stats in stats.js
//   area     reaching this area opens it, instead of another node. Each area opens one
//   clue     how to find that area, if only hidden ladders lead there. It's shown until you've been

export const NODES = {
  start: {
    branch: 'start', name: 'Head start', at: [0, 0], after: [], costs: [10],
    text: 'Pick a perk before each run',
    changes: [{ stat: 'picks', add: 1 }],
  },

  // Fight
  edge: {
    branch: 'fight', name: 'Sharp edge', at: [-1, 1], after: ['start'], costs: [30, 600],
    text: 'Your knives do 25% more damage',
    changes: [{ stat: 'damage', add: 0.25 }],
  },
  more: {
    branch: 'fight', name: 'Twin knives', at: [-2, 1], after: ['edge'], costs: [150],
    text: 'Throw two knives at a time',
    changes: [{ stat: 'knives', add: 1 }],
  },
  tough: {
    branch: 'fight', name: 'Hardy', at: [-2, 0], after: ['edge'], costs: [80, 900],
    text: '35 more max HP',
    changes: [{ stat: 'maxHp', add: 35 }],
  },
  quick: {
    branch: 'fight', name: 'Fast draw', at: [-2, 2], after: ['edge'], costs: [450],
    text: 'You throw 25% faster',
    changes: [{ stat: 'haste', add: 0.25 }],
  },
  mail: {
    branch: 'fight', name: 'Chain mail', at: [-3, 0], after: ['tough'], costs: [1200],
    text: 'Every hit hurts 3 HP less',
    changes: [{ stat: 'armor', add: 3 }],
  },
  practice: {
    branch: 'fight', name: 'Knife practice', at: [-3, 2], after: ['quick', 'more'], costs: [700, 3500],
    text: 'Start each run with one more random knife perk',
    changes: [{ stat: 'practice', add: 1 }],
  },
  wind: {
    branch: 'fight', name: 'Second wind', at: [-4, 1], after: ['mail', 'practice'], costs: [16000],
    text: 'Get back up once a run, with half your HP',
    changes: [{ stat: 'revives', add: 1 }],
  },

  // Explore
  boots: {
    branch: 'explore', name: 'Light boots', at: [0, -1], after: ['start'], costs: [30, 500],
    text: 'Walk 12% faster',
    changes: [{ stat: 'speed', add: 11.4 }],
  },
  map: {
    branch: 'explore', name: 'Old map', at: [0, -2], after: ['boots'], costs: [100],
    text: 'The map shows where four of the chests are on every floor',
    changes: [{ stat: 'marked', add: 4 }],
  },
  eyes: {
    branch: 'explore', name: 'Keen eyes', at: [-1, -2], after: ['boots'], costs: [250],
    text: 'See 50% further on the map',
    changes: [{ stat: 'sight', add: 200 }],
  },
  study: {
    branch: 'explore', name: 'Field notes', at: [1, -2], after: ['boots'], costs: [800],
    text: 'Gems give 25% more XP',
    changes: [{ stat: 'learning', add: 0.25 }],
  },
  chests: {
    branch: 'explore', name: 'Treasure nose', at: [-1, -3], after: ['map', 'eyes'], costs: [2000],
    text: 'Two more chests on every floor',
    changes: [{ stat: 'chests', add: 2 }],
  },
  herbs: {
    branch: 'explore', name: 'Herb pouch', at: [1, -3], after: ['map', 'study'], costs: [1500],
    text: 'Chests heal twice as much',
    changes: [{ stat: 'heal', times: 2 }],
  },

  // Time. A run starts at one minute, and all but one of these make it another minute longer
  early: {
    branch: 'time', name: 'Early start', at: [0, 1], after: ['start'], costs: [10, 80],
    text: '30 more seconds in every run',
    changes: [{ stat: 'time', add: 30 }],
  },
  last: {
    branch: 'time', name: 'Against the clock', at: [1, 2], after: ['early'], costs: [120],
    text: 'In the last 20 seconds you throw twice as fast and run 30% faster',
    changes: [{ stat: 'last', add: 0.3 }],
  },
  late: {
    branch: 'time', name: 'Long day', at: [0, 2], after: ['early'], costs: [700],
    text: 'A whole minute more in every run',
    changes: [{ stat: 'time', add: 60 }],
  },
  lantern: {
    branch: 'time', name: 'Torchlight', at: [0, 3], after: ['late'], costs: [3000],
    text: 'A whole minute more in every run',
    changes: [{ stat: 'time', add: 60 }],
  },
  oil: {
    branch: 'time', name: 'Midnight oil', at: [0, 4], after: ['lantern'], costs: [12000],
    text: 'A whole minute more in every run',
    changes: [{ stat: 'time', add: 60 }],
  },

  // Gold
  coins: {
    branch: 'gold', name: 'Heavy coins', at: [1, 1], after: ['start'], costs: [40, 1000],
    text: 'Coins are worth 30% more',
    changes: [{ stat: 'greed', add: 0.3 }],
  },
  fever: {
    branch: 'gold', name: 'Gold fever', at: [2, 1], after: ['coins'], costs: [100],
    text: 'Picking up a coin makes you 30% faster for 3 seconds',
    changes: [{ stat: 'fever', add: 0.3 }],
  },
  magnet: {
    branch: 'gold', name: 'Lodestone', at: [2, 0], after: ['coins'], costs: [200],
    text: 'Coins and gems come to you from twice as far',
    changes: [{ stat: 'magnet', add: 44 }],
  },
  pockets: {
    branch: 'gold', name: 'Loose pockets', at: [2, 2], after: ['coins'], costs: [400],
    text: 'Monsters drop coins 60% more often',
    changes: [{ stat: 'luck', add: 0.6 }],
  },
  spoils: {
    branch: 'gold', name: 'Big spoils', at: [3, 0], after: ['magnet'], costs: [1800],
    text: 'Elites and chests hold 75% more coins',
    changes: [{ stat: 'spoils', add: 0.75 }],
  },
  pay: {
    branch: 'gold', name: "Explorer's pay", at: [3, 1], after: ['fever'], costs: [500],
    text: 'Three times the gold for how deep you get',
    changes: [{ stat: 'purse', add: 2 }],
  },
  hunt: {
    branch: 'gold', name: 'Crown hunt', at: [3, 2], after: ['pockets'], costs: [1200],
    text: 'Elites arrive 50% more often',
    changes: [{ stat: 'elites', add: 0.5 }],
  },
  favour: {
    branch: 'gold', name: 'Called favour', at: [4, 1], after: ['spoils', 'pay', 'hunt'], costs: [18000],
    text: 'Pick one more perk before each run',
    changes: [{ stat: 'picks', add: 1 }],
  },

  // Pets
  fed: {
    branch: 'pets', name: 'Well fed', at: [1, -1], after: ['start'], costs: [40],
    text: 'Pets have 50% more HP and recover twice as fast',
    changes: [{ stat: 'petHp', add: 0.5 }, { stat: 'petRest', add: 1 }],
  },
  tracks: {
    branch: 'pets', name: 'Animal tracks', at: [2, -2], after: ['fed'], costs: [100],
    text: 'The map shows every wild pet on the floor',
    changes: [{ stat: 'petTracks', add: 1 }],
  },
  teeth: {
    branch: 'pets', name: 'Sharp teeth', at: [2, -1], after: ['fed'], costs: [180, 1500],
    text: 'Pets do 25% more damage',
    changes: [{ stat: 'petDamage', add: 0.25 }],
  },
  learner: {
    branch: 'pets', name: 'Quick learner', at: [3, -1], after: ['teeth'], costs: [700, 4000],
    text: 'Pets start two levels higher',
    changes: [{ stat: 'petLevel', add: 2 }],
  },
  friend: {
    branch: 'pets', name: 'Old friend', at: [3, -2], after: ['tracks', 'teeth'], costs: [2500],
    text: 'A random pet comes with you from the start of each run',
    changes: [{ stat: 'petFriend', add: 1 }],
  },
  loyal: {
    branch: 'pets', name: 'Loyal', at: [4, -2], after: ['friend', 'learner'], costs: [12000],
    text: 'Your pet gets back up once a run, with half its HP',
    changes: [{ stat: 'petRevives', add: 1 }],
  },

  // Allies
  warrior: {
    branch: 'allies', name: 'Warrior', at: [-1, -1], after: ['start'], costs: [150],
    text: 'A warrior fights beside you in every run',
    changes: [{ stat: 'warrior', add: 1 }],
  },
  blade: {
    branch: 'allies', name: 'Broad blade', at: [-2, -1], after: ['warrior'], costs: [1000],
    text: "The warrior's Slash gets 25% wider and does 50% more damage",
    changes: [{ stat: 'warriorSkill', add: 1 }],
  },
  archer: {
    branch: 'allies', name: 'Archer', at: [-2, -2], after: ['warrior'], costs: [900],
    text: 'An archer fights beside you in every run',
    changes: [{ stat: 'archer', add: 1 }],
  },
  arrows: {
    branch: 'allies', name: 'Spare arrows', at: [-3, -3], after: ['archer'], costs: [2200],
    text: 'The archer shoots two arrows at a time. They hit harder and go through a monster',
    changes: [{ stat: 'archerSkill', add: 1 }],
  },
  mage: {
    branch: 'allies', name: 'Mage', at: [-3, -2], after: ['archer'], costs: [2800],
    text: 'A mage fights beside you in every run',
    changes: [{ stat: 'mage', add: 1 }],
  },
  coals: {
    branch: 'allies', name: 'Hot coals', at: [-4, -2], after: ['mage'], costs: [4000],
    text: "The mage's Fireball bursts 30% wider and does 50% more damage",
    changes: [{ stat: 'mageSkill', add: 1 }],
  },
  banner: {
    branch: 'allies', name: 'War banner', at: [-3, -1], after: ['blade', 'mage'], costs: [10000],
    text: 'Your allies do 30% more damage',
    changes: [{ stat: 'allyDamage', add: 0.3 }],
  },

  // Places. What you bring back from an area makes the ones before it easier to explore
  skin: {
    branch: 'places', name: 'Waterskin', at: [-4, 4], area: 'Desert', after: [], costs: [150],
    text: 'Your HP comes back by itself when nothing has hurt you for 5 seconds',
    changes: [{ stat: 'rest', add: 0.03 }],
  },
  waders: {
    branch: 'places', name: 'Marsh boots', at: [-3, 4], area: 'Sunken marsh', after: [], costs: [150],
    text: "Mud doesn't slow you down, you don't slip on ice, and you walk 5% faster",
    changes: [{ stat: 'footing', add: 1 }, { stat: 'speed', add: 4.75 }],
  },
  crystal: {
    branch: 'places', name: 'Crystal lantern', at: [-2, 4], area: 'Crystal caves', after: [], costs: [1000],
    clue: 'Pale crystals in the forest and the sunken marsh lead to a hidden ladder. Something guards what is below',
    text: "See 50% further, also in the dark, and find hidden ladders before they're on your screen",
    changes: [{ stat: 'sight', add: 200 }, { stat: 'secrets', add: 2 }],
  },
  vane: {
    branch: 'places', name: 'Wind vane', at: [-1, 4], area: 'Walled garden', after: [], costs: [1000],
    text: 'When you get to a floor or a stage, an arrow points to the nearest way on for 12 seconds',
    changes: [{ stat: 'vane', add: 12 }],
  },
  key: {
    branch: 'places', name: 'Master key', at: [1, 4], area: 'Buried city', after: [], costs: [1000],
    clue: 'Broken paving and standing stones in the forest and the desert lead to a hidden ladder. Something guards what is below',
    text: 'Gates open when you walk up to them, and the map shows every rich chest',
    changes: [{ stat: 'keys', add: 1 }],
  },
  embers: {
    branch: 'places', name: 'Live embers', at: [2, 4], area: 'Ember depths', after: [], costs: [4000],
    text: 'One in five monsters you beat bursts and hurts the ones around it',
    changes: [{ stat: 'volatile', add: 0.2 }],
  },
  hourglass: {
    branch: 'places', name: 'Frozen hourglass', at: [3, 4], area: 'Frozen lake', after: [], costs: [4000],
    text: 'Every ladder you take gives you 15 more seconds',
    changes: [{ stat: 'ladderTime', add: 15 }],
  },
  rope: {
    branch: 'places', name: 'Climbing rope', at: [4, 4], area: 'Mountain', after: [], costs: [6000],
    text: 'Climb up raised ground anywhere, not only by the stairs',
    changes: [{ stat: 'climb', add: 1 }],
  },
};
