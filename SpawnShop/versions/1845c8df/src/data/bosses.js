// The bosses: one at the end of every floor that is made of stages, and one that guards the way
// into each hidden floor. Distances in game pixels, speeds in game pixels a second, times in
// seconds. The place's `strength` in floors.js multiplies hp and damage.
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
//   charge  aims, then runs along that line. `again` is how many more times it does. One that `slides`
//           only stops at a wall, but at most that far away, and then `count` of the `shot` in its
//           `crash` fly back over an `arc`
//   volley  throws `count` things at once, `spread` apart, or in every direction if `around`. A shot
//           with a `turn` comes after you, as many radians a second, until its `life` is over. One
//           with a `back` turns round after that many seconds and flies back to it. One that
//           `bounces` flies on from a wall that many times. One that `swells` gets that much larger in
//           a second, up to `most`, and at a wall or at the end of its `life` it may `burst` as well
//   march   a row of blasts that runs out from it, `rows` of them side by side. The `first` one is
//           that many times as far away as they are `apart`. If they `leaves` something that is
//           `sharp`, brambles stay there for that long, and hurt whoever is in them
//   crack   as many `cracks` run out from it, `spread` apart, by one spot `every` so often. The `first`
//           spot is that far away, and the others are `apart`. They bend by up to `bends`. Each spot
//           opens after `wait`
//   leap    jumps to where you are
//   sweep   blasts from one side of you to the other, over an `arc` that `takes` that many seconds,
//           in `rows` that are `apart`. `again` is how many more times, each from the other side
//   lob     throws `count` things high up, one `every` so often, that come down on you and around you,
//           `scatter` away at the most. Each leaves a puddle that slows you down, or `grows` for a
//           while and then bursts: `count` of a `shot`, in every direction
//   close   `rows` of rings around you, `apart` from each other. The outer one goes off first, then one
//           `every` so often, and your spot last. A lane that is `gap` wide leads out, never towards
//           it or into a wall
//   spiral  throws one thing after the other while it turns, `step` further each time, in as many
//           `arms`. The next one turns the other way
//   burrow  goes under the ground and follows you there, where nothing can hit it. Then it stops,
//           and comes up right there. `again` is how many more times it does
//   climb   the same, but up a thread into the dark. While it's up there it lets `eggs` fall: `count`
//           of them, one `every` so often. The rest about them is as for `lob`
//   reel    aims, then throws a thread along that line, `long` at the most. Whoever it catches is
//           pulled in at `pulls` for up to `holds` seconds, but no nearer than `near`. Walking the
//           other way slows that down
//   breathe breathes fire over an `arc` for as long as it `lasts`, a `shot` `every` so often, and
//           turns after you at `turn` radians a second. Walk around it, and it can't keep up. If it
//           `pushes`, it drives you away that fast
//   heat    makes all of the ground glow that is within `area` of it. It goes off after `windUp`, except in
//           a few `holes` near you, `hole` wide to each side and up to `scatter` away. `again` is how
//           many more times it does, with other holes
//
// What bursts can also let out one monster of a `kind`, as long as there are fewer than `most`.

export const BOSSES = {
  // A tree that has been dead for a long time. It's slow, so what you watch is the ground.
  'hollow-oak': {
    name: 'The Hollow Oak',
    line: 'It has stood here longer than the forest',
    radius: 17, speed: 26, speedSpread: 0, hp: 520, damage: 14, weight: 60,
    wakes: 170,
    rest: 1.5,
    angry: { rest: 0.9 },
    moves: [
      { way: 'roots', windUp: 0.5, count: 4, every: 0.42, wait: 0.75, area: 21, damage: 1, look: 'roots', angry: { count: 7, every: 0.34 } },
      { way: 'slam', windUp: 0.95, area: 66, damage: 1.5, recover: 0.6, look: 'slam', angry: { area: 78 } },
      { way: 'call', windUp: 0.8, kind: 'goblin', count: 2, most: 4, away: 46, recover: 0.3, angry: { count: 3 } },
    ],
  },

  // It ends the desert. While it's under the sand you can only run, so hit it when it's up.
  'dune-wyrm': {
    name: 'The Dune Wyrm',
    line: 'The sand here was never still',
    radius: 17, speed: 20, speedSpread: 0, hp: 600, damage: 15, weight: 80,
    wakes: 165,
    rest: 1.3,
    angry: { rest: 0.8 },
    moves: [
      { way: 'burrow', sink: 0.55, speed: 135, under: 1.7, rise: 0.7, area: 44, damage: 1.5, recover: 0.7, look: 'sand', again: 0, angry: { again: 1, under: 1.3 } },
      { way: 'volley', windUp: 0.6, count: 5, spread: 0.3, recover: 0.4, shot: { speed: 115, area: 5, life: 2.4, damage: 0.8, look: 'clod' }, angry: { count: 7 } },
      { way: 'slam', windUp: 0.8, area: 66, damage: 1.4, recover: 0.6, look: 'slam', angry: { windUp: 0.65 } },
      { way: 'burrow', sink: 0.55, speed: 135, under: 1.7, rise: 0.7, area: 44, damage: 1.5, recover: 0.7, look: 'sand', again: 0, angry: { again: 2, under: 1.1 } },
      { way: 'march', windUp: 0.8, rows: 6, spread: Math.PI / 3, count: 6, apart: 30, wait: 0.4, every: 0.13, area: 20, damage: 1.1, recover: 0.5, look: 'sand', angry: { rows: 9, spread: (Math.PI * 2) / 9 } },
    ],
  },

  // It ends the marsh. It fills the place with mud and lights that follow you, so keep some of the
  // ground free to run on.
  'drowned-ferryman': {
    name: 'The Drowned Ferryman',
    line: 'It still waits for its fare',
    radius: 16, speed: 24, speedSpread: 0, hp: 780, damage: 12, weight: 70,
    wakes: 165,
    rest: 1.3,
    angry: { rest: 0.8 },
    moves: [
      { way: 'sweep', windUp: 0.9, arc: Math.PI * 1.1, takes: 0.55, rows: 2, apart: 30, area: 19, damage: 1, recover: 0.6, look: 'pole', again: 0, angry: { again: 1, rows: 3 } },
      { way: 'lob', windUp: 0.5, count: 6, every: 0.15, scatter: 70, air: 1, area: 24, damage: 1, leaves: 7, recover: 0.4, look: 'mud', angry: { count: 9, every: 0.11 } },
      { way: 'volley', windUp: 0.7, count: 3, spread: 0.7, recover: 0.4, shot: { speed: 82, area: 5, life: 4.5, damage: 0.7, look: 'light', turn: 1.6 }, angry: { count: 5 } },
      { way: 'slam', windUp: 0.8, area: 66, damage: 1.1, recover: 0.6, look: 'slam', angry: { windUp: 0.65 } },
      { way: 'volley', windUp: 0.8, count: 8, around: true, recover: 0.4, shot: { speed: 78, area: 5, life: 3.2, damage: 0.7, look: 'light', turn: 0.8 }, angry: { count: 12 } },
    ],
  },

  // It ends the buried city. You have to look twice at what it does: where the hands leave a way out,
  // and where its crown will be when it comes back.
  'buried-king': {
    name: 'The Buried King',
    line: 'His guards still come when he calls',
    radius: 16, speed: 28, speedSpread: 0, hp: 940, damage: 14, weight: 80,
    wakes: 165,
    rest: 1.3,
    angry: { rest: 0.8 },
    moves: [
      { way: 'volley', windUp: 0.7, count: 1, spread: 0.55, recover: 0.4, shot: { speed: 165, area: 8, life: 5, damage: 0.8, look: 'crown', back: 0.95 }, angry: { count: 3 } },
      { way: 'close', windUp: 0.85, rows: 3, apart: 24, every: 0.2, gap: 30, area: 15, damage: 1.2, recover: 0.4, look: 'hands', again: 0, angry: { rows: 4, every: 0.16 } },
      { way: 'call', windUp: 0.8, kind: 'guard', count: 2, most: 4, away: 46, recover: 0.3, angry: { count: 3 } },
      { way: 'slam', windUp: 0.8, area: 66, damage: 1.2, recover: 0.6, look: 'slam', angry: { windUp: 0.65 } },
      { way: 'volley', windUp: 0.8, count: 5, around: true, recover: 0.4, shot: { speed: 140, area: 8, life: 5, damage: 0.8, look: 'crown', back: 0.8 }, angry: { count: 7 } },
      { way: 'close', windUp: 0.85, rows: 3, apart: 24, every: 0.2, gap: 30, area: 15, damage: 1.2, recover: 0.4, look: 'hands', again: 0, angry: { again: 1, every: 0.16 } },
    ],
  },

  // It ends the walled garden. The garden is on its side: its roses burst, and its brambles take away
  // the ground you'd like to stand on.
  'thorn-queen': {
    name: 'The Thorn Queen',
    line: 'Nobody has cut her back for a hundred years',
    radius: 16, speed: 26, speedSpread: 0, hp: 940, damage: 14, weight: 80,
    wakes: 165,
    rest: 1.3,
    angry: { rest: 0.8 },
    moves: [
      { way: 'lob', windUp: 0.5, count: 4, every: 0.18, scatter: 80, air: 0.8, grows: 1.1, area: 20, damage: 1, leaves: 0, recover: 0.4, look: 'bud', burst: { count: 5, shot: { speed: 100, area: 4, life: 1.2, damage: 0.6, look: 'petal' } }, angry: { count: 6, every: 0.12 } },
      { way: 'march', windUp: 0.8, rows: 4, spread: Math.PI / 2, first: 3, count: 6, apart: 22, wait: 0.5, every: 0.07, area: 15, damage: 1.1, leaves: 5, sharp: 0.6, recover: 0.5, look: 'briar', angry: { rows: 6, spread: Math.PI / 3 } },
      { way: 'slam', windUp: 0.8, area: 66, damage: 1.3, recover: 0.6, look: 'slam', angry: { windUp: 0.65 } },
      { way: 'spiral', windUp: 0.7, count: 24, every: 0.1, step: 0.36, arms: 1, recover: 0.7, shot: { speed: 100, area: 4, life: 2.2, damage: 0.6, look: 'petal' }, angry: { arms: 2 } },
      { way: 'call', windUp: 0.8, kind: 'crow', count: 2, most: 4, away: 46, recover: 0.3, angry: { count: 3 } },
    ],
  },

  // It ends the crystal caves. Its light is yours: all you see of it at first is its eyes. It wants
  // you close, so what counts is to step out of the line before the thread comes.
  'brood-mother': {
    name: 'The Brood Mother',
    line: 'All those eyes in the dark have a mother',
    radius: 17, speed: 30, speedSpread: 0, hp: 940, damage: 14, weight: 80,
    wakes: 165,
    rest: 1.2,
    angry: { rest: 0.8 },
    moves: [
      { way: 'reel', aim: 0.6, hold: 0.35, long: 190, area: 10, damage: 0.5, pulls: 165, holds: 1, near: 44, recover: 0.2, look: 'web', again: 0, angry: { again: 1, aim: 0.45 } },
      { way: 'slam', windUp: 0.85, area: 66, damage: 1.3, recover: 0.6, look: 'slam', angry: { windUp: 0.7 } },
      { way: 'lob', windUp: 0.5, count: 5, every: 0.15, scatter: 80, air: 0.9, area: 25, damage: 0.6, leaves: 8, recover: 0.4, look: 'web', angry: { count: 7, every: 0.11 } },
      { way: 'climb', sink: 0.6, speed: 120, under: 2, rise: 0.85, area: 54, damage: 1.5, recover: 0.7, look: 'slam', again: 0, eggs: { count: 3, every: 0.55, scatter: 60, air: 0.7, grows: 1.5, area: 15, damage: 0.6, look: 'egg', burst: { kind: 'spider', most: 6 } }, angry: { again: 1, under: 1.6 } },
    ],
  },

  // A giant with a furnace in his belly. What he throws comes back from the walls, his breath turns
  // after you, and in the end the whole floor of his forge glows, all but a few spots.
  'cinder-smith': {
    name: 'The Cinder Smith',
    line: 'He never let the fire go out',
    radius: 18, speed: 32, speedSpread: 0, hp: 1100, damage: 17, weight: 90,
    wakes: 165,
    rest: 1,
    angry: { rest: 0.6 },
    moves: [
      { way: 'volley', windUp: 0.7, count: 3, spread: 0.55, recover: 0.4, shot: { speed: 135, area: 6, life: 4.5, damage: 0.8, look: 'iron', bounces: 3 }, angry: { count: 4 } },
      { way: 'slam', windUp: 0.85, area: 66, damage: 1.4, recover: 0.6, look: 'slam', angry: { windUp: 0.7 } },
      { way: 'breathe', windUp: 0.8, lasts: 2.6, every: 0.05, arc: 0.5, turn: 0.95, recover: 0.5, shot: { speed: 210, area: 6, life: 0.62, damage: 0.7, look: 'flame' }, angry: { lasts: 3.6, turn: 1.15 } },
      { way: 'roots', windUp: 0.5, count: 4, every: 0.42, wait: 0.75, area: 20, damage: 0.9, leaves: 3.5, sharp: 0.5, look: 'coals', angry: { count: 6, every: 0.36 } },
      { way: 'heat', windUp: 1.9, area: 190, holes: 3, hole: 24, scatter: 85, damage: 1.4, recover: 0.6, look: 'heat', again: 0, angry: { again: 1, windUp: 1.7 } },
    ],
  },

  // A mammoth that came out of the lake. It can't stop on the ice any better than you can, and what it
  // breaks open stays open for a while.
  'rime-tusker': {
    name: 'The Rime Tusker',
    line: 'The ice held it for ten thousand winters',
    radius: 20, speed: 38, speedSpread: 0, hp: 860, damage: 17, weight: 110,
    wakes: 165,
    rest: 1,
    angry: { rest: 0.6 },
    moves: [
      { way: 'charge', aim: 0.6, hold: 0.5, speed: 290, past: 0, slides: 640, damage: 1.5, daze: 2, again: 0, crash: { count: 7, arc: 2.6, shot: { speed: 130, area: 4, life: 1.6, damage: 0.7, look: 'icicle' } }, angry: { speed: 340, crash: { count: 11, arc: 2.8, shot: { speed: 140, area: 4, life: 1.6, damage: 0.7, look: 'icicle' } } } },
      { way: 'crack', windUp: 0.75, cracks: 3, spread: 0.75, first: 32, count: 7, apart: 25, every: 0.08, bends: 0.55, wait: 0.75, area: 17, damage: 1, leaves: 6, recover: 0.5, look: 'water', angry: { cracks: 5, spread: 0.65, count: 9 } },
      { way: 'breathe', windUp: 0.7, lasts: 1.9, every: 0.05, arc: 0.65, turn: 0.4, pushes: 46, recover: 0.5, shot: { speed: 220, area: 5, life: 0.68, damage: 0.35, look: 'snow' }, angry: { lasts: 2.6, turn: 0.6 } },
      { way: 'volley', windUp: 0.7, count: 3, spread: 0.6, recover: 0.4, shot: { speed: 105, area: 5, swells: 5, most: 13, life: 3, damage: 0.8, look: 'snowball', burst: { count: 6, shot: { speed: 115, area: 4, life: 1, damage: 0.6, look: 'icicle' } } }, angry: { count: 5, spread: 0.5 } },
      { way: 'slam', windUp: 0.85, area: 66, damage: 1.4, recover: 0.6, look: 'slam', angry: { windUp: 0.7, area: 78 } },
    ],
  },

  // It guards the crystal caves. The fastest: it's never where you last saw it.
  'pale-stag': {
    name: 'The Pale Stag',
    line: 'The crystals have grown right through it',
    radius: 14, speed: 58, speedSpread: 0, hp: 900, damage: 14, weight: 40,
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
    radius: 15, speed: 38, speedSpread: 0, hp: 950, damage: 16, weight: 60,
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
