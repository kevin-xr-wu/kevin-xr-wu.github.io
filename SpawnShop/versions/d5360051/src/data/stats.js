// Every number a perk or a node can change, with its starting value. sim/stats.js
// works out what they come to.

export const STATS = {
  maxHp: 100,
  armor: 0, // taken off every hit
  safeTime: 0.5, // nothing can hurt you for this long after a hit
  revives: 0, // how often you get back up in one run
  picks: 0, // perks to pick before the run starts
  practice: 0, // random knife perks you start with

  // The knife. What it starts with is in knife.js.
  damage: 1, // 1.2 is 20% more
  haste: 1, // how fast you throw
  area: 1, // how wide a knife is
  knock: 1, // how far it pushes a monster
  knives: 1, // thrown at a time
  returns: 0, // they go through everyone and come back to you
  catches: 0, // seconds off the wait for the next throw, for each one you catch
  jumps: 0, // to another monster, after a hit
  shards: 0, // that break off at the first hit
  pin: 0, // seconds that a monster it hits can't move
  pinHurt: 0, // how much more damage a pinned monster takes
  smash: 0, // it also hurts what's around the monster it hits
  running: 0, // how much faster you throw while you run
  ring: 0, // how often a throw goes in every direction. `ringEvery` in knife.js says what that means

  // Exploring
  speed: 95, // crosses the forest in about 47 seconds
  sight: 400, // how far around you the minimap fills in. Further than a laptop shows
  fresh: 0, // how much faster you are while the minimap is filling in
  find: 0, // HP for each piece of the map you fill in. `PIECE` in run.js says how much that is
  findAll: 0, // your pet and allies get it as well
  slip: 0, // how much faster you are while nothing can hurt you after a hit
  shove: 0, // a hit on you throws back the monsters around you
  guard: 0, // how many hits are stopped in the time that `guard` in player.js says
  senseChest: 0, // an arrow points to the nearest one
  sensePet: 0,
  feast: 0, // max HP for each chest you've opened
  trap: 0, // rounds of knives from a chest you open
  rush: 0, // seconds that you throw faster after opening one
  pullAll: 0, // opening one brings you every gem and coin

  // From the nodes that new areas open.
  rest: 0, // how much of your max HP comes back each second, once nothing has hurt you for a while
  secrets: 1, // from how far you find a hidden ladder that isn't on your screen. 2 is twice as far
  keys: 0, // gates open for you, and the rich chests are on the minimap from the start
  climb: 0, // you can go up raised ground anywhere
  footing: 0, // mud doesn't slow you down, and you don't slide on ice
  vane: 0, // seconds that an arrow points to the nearest ladder when you get to a floor
  volatile: 0, // how many of the monsters you beat burst and hurt the ones around them
  ladderTime: 0, // seconds more on the clock for each ladder you take

  time: 60, // seconds for the whole run, across all its floors. Nodes make it five minutes
  last: 0, // how much faster you are when it's nearly up. You also throw faster
  marked: 0, // chests that are on the minimap from the start
  chests: 0, // more on every floor
  heal: 35, // HP from a chest

  magnet: 44, // gems and coins this close fly to you
  greed: 1, // how much a coin gives you
  fever: 0, // how much faster you are after picking one up
  luck: 1, // how often monsters drop a coin
  spoils: 1, // how many coins elites and chests hold
  purse: 1, // the pay for how deep you got
  elites: 1, // how often they arrive
  learning: 1, // how much XP a gem gives you

  petHp: 1, // of any pet you have
  petDamage: 1,
  petRest: 1, // how fast it recovers
  petArmor: 0, // taken off every hit on it, on top of its own
  petLevel: 0, // levels above what the floor gives a wild one
  petTracks: 0, // the minimap shows where they all are
  petRevives: 0, // how often one gets back up in one run
  petFriend: 0, // one comes with you from the start

  warrior: 0, // comes with you from the start
  archer: 0,
  mage: 0,
  warriorSkill: 0, // how often their first attack got better (`better` in allies.js)
  archerSkill: 0,
  mageSkill: 0,
  allyDamage: 1, // of all three
};
