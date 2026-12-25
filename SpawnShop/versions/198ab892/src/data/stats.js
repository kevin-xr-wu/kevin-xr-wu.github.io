// Every number a perk or a node can change, with its starting value. sim/stats.js
// works out what they come to. Perks only change the first group: the rest is what
// makes nodes different.

export const STATS = {
  maxHp: 100,
  armor: 0, // taken off every hit
  damage: 1, // 1.2 is 20% more, for every weapon
  haste: 1, // how fast weapons go off and stones circle
  area: 1, // how wide everything a weapon hits is
  extra: 0, // more knives, stones and bolts at once

  firstLevel: 1, // of the weapon you start with
  picks: 0, // perks to pick before the run starts
  revives: 0, // how often you get back up in one run

  time: 60, // seconds for the whole run, across all three floors. Nodes make it five minutes
  speed: 82, // crosses the forest in about 31 seconds
  sight: 320, // how far around you the minimap fills in. A little further than a laptop shows
  marked: 0, // chests that are on the minimap from the start
  chests: 0, // more on every floor
  heal: 35, // HP from a chest

  magnet: 44, // gems and coins this close fly to you
  greed: 1, // how much a coin gives you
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
