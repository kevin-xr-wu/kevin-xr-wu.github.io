// Every number your gear can change, with its starting value. sim/stats.js
// works out what they come to.

export const STATS = {
  maxHp: 100,
  armor: 0, // taken off every hit
  safeTime: 0.5, // nothing can hurt you for this long after a hit
  revives: 0, // how often you get back up in one run

  // Your weapon. What each one starts with is in weapons.js.
  damage: 1, // 1.2 is 20% more
  haste: 1, // how fast it goes off
  area: 1, // how wide or long its usual attack is
  knock: 1, // how far it pushes a monster
  count: 1, // thrown or thrust at a time
  special: 0, // how often its special goes off. `every` in weapons.js says what that means
  pierce: 0, // monsters that something it throws goes through
  jumps: 0, // to another monster, after a hit
  returns: 0, // a knife goes through everyone and comes back to you
  waves: 0, // every cut sends out a blade of air
  pin: 0, // seconds that a monster it hits can't move
  gather: 1, // how much more it does to what you forage

  // Exploring
  speed: 95, // crosses the forest in about 47 seconds
  sight: 400, // how far around you the minimap fills in. Further than a laptop shows
  fresh: 0, // how much faster you are while the minimap is filling in
  find: 0, // HP for each piece of the map you fill in. `PIECE` in run.js says how much that is
  findAll: 0, // your pet gets it as well
  slip: 0, // how much faster you are while nothing can hurt you after a hit
  shove: 0, // a hit on you throws back the monsters around you
  guard: 0, // how many hits are stopped in the time that `guard` in player.js says
  senseChest: 0, // an arrow points to the nearest one
  sensePet: 0,
  feast: 0, // max HP for each chest you've opened
  pullAll: 0, // opening one brings you everything that lies on the floor

  // The ground, and everything hidden on it.
  rest: 0, // how much of your max HP comes back each second, once nothing has hurt you for a while
  secrets: 1, // from how far you find a hidden ladder that isn't on your screen. 2 is twice as far
  keys: 0, // gates open for you, and the rich chests are on the minimap from the start
  climb: 0, // you can go up raised ground anywhere
  footing: 0, // mud doesn't slow you down, and you don't slide on ice
  vane: 0, // seconds that an arrow points to the nearest ladder when you get to a floor
  volatile: 0, // how many of the monsters you beat burst and hurt the ones around them

  marked: 0, // chests that are on the minimap from the start
  chests: 0, // more on every floor
  heal: 35, // HP from a chest

  magnet: 44, // what lies this close flies to you
  elites: 1, // how often they arrive

  petHp: 1, // of any pet you have
  petDamage: 1,
  petRest: 1, // how fast it recovers
  petArmor: 0, // taken off every hit on it, on top of its own
  petLevel: 0, // levels above what the floor gives a wild one
  petTracks: 0, // the minimap shows where they all are
  petRevives: 0, // how often one gets back up in one run
  petFriend: 0, // one comes with you from the start
};
