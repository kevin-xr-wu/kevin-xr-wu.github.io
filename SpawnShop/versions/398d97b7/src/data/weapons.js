// The six weapons. You always have one of them in your hand, it goes off by itself, and each has
// attacks of its own. The knives are the ones you start with, so they do the least at first. What
// the blacksmith's work adds is in gear.js.
// Distances are in game pixels, times in seconds, speeds in game pixels a second.
//
//   way        how its attack works. sim/hand.js has one function for each
//     throw    something flies at what it's aimed at, and stops at the first hit
//     cut      a slice of a circle in front of you: `reach` far, and `half` an angle to each side
//     thrust   a line in front of you: `reach` long, and `area` to each side
//     slam     a circle around what it's aimed at
//     burst    something flies at what it's aimed at and goes off there, `burst` all around
//   range      it only goes off at something closer than this
//   knockback  how fast a hit pushes a monster away, before it fades
//   special    what it does instead every few attacks. `every` says how many, for each point of
//              the stat `special`. Its `damage` is next to the weapon's own
//     ring     `count` of what it throws, in every direction
//     around   a circle around you
//     hurl     flies on through everything
//     drop     comes down on the thickest group in range. Walls don't stop it

export const WEAPONS = {
  knives: {
    way: 'throw', look: 'knife', damage: 10, cooldown: 0.65, knockback: 70, range: 130,
    area: 4, speed: 240, life: 0.9, // before a knife that hits nothing is done
    special: { way: 'ring', count: 10, damage: 1, every: [0, 5, 3] },
  },
  sword: {
    way: 'cut', look: 'sword-cut', damage: 17, cooldown: 0.75, knockback: 90, range: 44,
    reach: 40, half: 1.2,
    special: { way: 'around', look: 'sword-spin', damage: 1.5, area: 47, knockback: 150, every: [0, 3, 2] },
    wave: { look: 'wave', damage: 1, area: 12, speed: 230, life: 0.55 }, // sent out by every cut, at level 5
  },
  spear: {
    way: 'thrust', look: 'spear-thrust', damage: 18, cooldown: 0.85, knockback: 110, range: 74,
    reach: 72, area: 7,
    special: { way: 'hurl', look: 'spear', shows: 'spear-path', damage: 2, area: 7, speed: 330, life: 0.7, every: [0, 4, 3] },
  },
  bow: {
    way: 'throw', look: 'arrow', damage: 34, cooldown: 1.1, knockback: 60, range: 210,
    area: 4, speed: 340, life: 0.8,
    special: { way: 'drop', look: 'arrow-rain', damage: 1, area: 42, every: [0, 4, 3] },
  },
  hammer: {
    way: 'slam', look: 'hammer-blow', damage: 36, cooldown: 1.5, knockback: 200, range: 42,
    area: 30,
    special: { way: 'around', look: 'hammer-quake', damage: 1, area: 72, knockback: 260, every: [0, 3, 2] },
  },
  staff: {
    way: 'burst', look: 'fireball', shows: 'staff-fire', damage: 20, cooldown: 1.3, knockback: 60, range: 140,
    area: 5, speed: 190, life: 0.9, burst: 24,
    special: { way: 'drop', look: 'staff-meteor', damage: 3, area: 48, knockback: 180, every: [0, 4, 3] },
  },
};

export const HAND = {
  fan: 0.2, // the angle between things thrown together, in radians
  spread: 0.5, // and between two thrusts
  jump: 110, // how far a knife looks for the next monster to jump to
  back: { life: 3, reach: 12, hurry: 1.25 }, // a knife on its way back to you, and how close is caught
  pinAgain: 1, // a monster can't be pinned again until this long after
};
