// The bosses: one at the end of every floor that is made of stages, and one that guards the way
// into each hidden floor. Distances in game pixels, speeds in game pixels a second, times in
// seconds. The place's `strength` in floors.js multiplies hp, damage and xp.
//
// A boss stands still until you come within `wakes` of it. Then it walks up to you, and does its
// `moves` one after the other, always in the same order, with a pause of `rest` between two of
// them. At half its HP it gets angry, and what is listed under `angry` changes.
//
// Every move shows what it's about to hit before it does. `damage` is times the boss's own, which
// is what touching it does. sim/boss.js has the rules for each `way`:
//
//   slam    hits everything around it
//   roots   goes off under your feet, `count` times in a row, so keep walking
//   call    brings `count` monsters of a `kind`, but never more than `most` are there at once
//   charge  aims, then runs along that line. `again` is how many more times it does
//   volley  throws `count` things at once, `spread` apart, or in every direction if `around`
//   march   a row of blasts that runs out from it, `rows` of them side by side
//   leap    jumps to where you are

export const BOSSES = {
  // A tree that has been dead for a long time. It's slow, so what you watch is the ground.
  'hollow-oak': {
    name: 'The Hollow Oak',
    line: 'It has stood here longer than the forest',
    radius: 17, speed: 26, speedSpread: 0, hp: 2200, damage: 14, xp: 90, weight: 60,
    wakes: 170,
    rest: 1.5,
    angry: { rest: 0.9 },
    moves: [
      { way: 'roots', windUp: 0.5, count: 4, every: 0.42, wait: 0.75, area: 21, damage: 1, look: 'roots', angry: { count: 7, every: 0.34 } },
      { way: 'slam', windUp: 0.95, area: 66, damage: 1.5, recover: 0.6, look: 'slam', angry: { area: 78 } },
      { way: 'call', windUp: 0.8, kind: 'myconid', count: 2, most: 8, away: 46, recover: 0.3, angry: { count: 3 } },
    ],
  },

  // It guards the crystal caves. The fastest: it's never where you last saw it.
  'pale-stag': {
    name: 'The Pale Stag',
    line: 'The crystals have grown right through it',
    radius: 14, speed: 58, speedSpread: 0, hp: 1700, damage: 14, xp: 120, weight: 40,
    wakes: 180,
    rest: 1.2,
    angry: { rest: 0.7 },
    moves: [
      { way: 'charge', aim: 0.5, hold: 0.35, speed: 300, past: 80, damage: 1.5, daze: 0.8, again: 0, angry: { again: 1, aim: 0.35 } },
      { way: 'volley', windUp: 0.65, count: 5, spread: 0.26, recover: 0.4, shot: { speed: 125, area: 4, life: 2.4, damage: 0.8, look: 'crystal' }, angry: { count: 7 } },
      { way: 'charge', aim: 0.5, hold: 0.35, speed: 300, past: 80, damage: 1.5, daze: 0.8, again: 0, angry: { again: 2, aim: 0.35 } },
      { way: 'volley', windUp: 0.8, count: 14, around: true, recover: 0.4, shot: { speed: 100, area: 4, life: 2.6, damage: 0.8, look: 'crystal' }, angry: { count: 20 } },
    ],
  },

  // It guards the buried city. Its blows run along the ground towards you.
  'last-sentinel': {
    name: 'The Last Sentinel',
    line: 'Nobody told it that the city fell',
    radius: 15, speed: 38, speedSpread: 0, hp: 1900, damage: 16, xp: 120, weight: 60,
    wakes: 170,
    rest: 1.3,
    angry: { rest: 0.8 },
    moves: [
      { way: 'march', windUp: 0.7, rows: 1, spread: 0.5, count: 8, apart: 25, wait: 0.35, every: 0.1, area: 18, damage: 1.2, recover: 0.5, look: 'stone', angry: { rows: 3 } },
      { way: 'slam', windUp: 0.75, area: 54, damage: 1.4, recover: 0.5, look: 'slam', angry: { windUp: 0.6 } },
      { way: 'leap', crouch: 0.55, air: 0.8, area: 40, damage: 1.5, look: 'slam', angry: { crouch: 0.4 } },
      { way: 'march', windUp: 0.7, rows: 3, spread: 0.5, count: 7, apart: 25, wait: 0.35, every: 0.1, area: 18, damage: 1.2, recover: 0.5, look: 'stone', angry: { rows: 5 } },
    ],
  },
};

export const ANGRY_AT = 0.5; // of its HP
export const SPOILS = { gems: 16, coins: 20 }; // what a beaten one leaves. Its XP is split over the gems
