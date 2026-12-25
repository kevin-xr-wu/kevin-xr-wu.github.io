// Allies. A node unlocks each of them for good, and from then on it's with you at the start
// of every run. They work like pets (pets.js says what each `way` is, companions.js has
// what they share), but each keeps a place of its own around you.

export const ALLY = {
  distance: 44, // from you to their places
  apart: 20, // between two places, when walls push them together
  settle: 8, // while you stand still, they only move if their place is this far away
  stray: 70, // the warrior steps out to monsters this close to you
  hold: 24, // and steps back from them until it's only this far in front of you
  room: 20, // but it never fights closer to you than this, or it would hide you

  // The places turn around you, so that the warrior is between you and the nearest
  // monster, or in front of you when there is none.
  notice: 170, // how near that monster has to be
  turn: 2.6, // how fast they turn, in radians a second
  swap: 24, // how much nearer another monster has to be before they turn to it instead
};

// `place` is the angle from the front, in radians. `aloof` ones attack from their place.
// `better` is what each rank of the node for their first attack adds to it.
export const ALLIES = {
  warrior: {
    name: 'Warrior', hp: 85, speed: 110, armor: 2, radius: 7, place: 0,
    moves: {
      slash: {
        name: 'Slash', way: 'bite',
        start: { damage: 8, cooldown: 1, area: 40, width: 44, count: Infinity, knockback: 60 },
        better: [[{ stat: 'width', times: 1.25 }], [{ stat: 'damage', times: 1.5 }]],
      },
      whirl: {
        name: 'Whirl', way: 'sweep',
        start: { damage: 16, cooldown: 2.2, area: 47, knockback: 90 },
      },
      rush: {
        name: 'Shield rush', way: 'dash',
        start: { damage: 19, cooldown: 3.2, area: 10, knockback: 200, range: 80, speed: 260 },
      },
    },
    subclasses: {
      guardian: {
        name: 'Guardian', move: 'rush', text: 'Runs into a crowd, shield first. Also gets 40% more HP and 2 more armor',
        changes: [{ stat: 'hp', add: 0.4 }, { stat: 'armor', add: 2 }],
      },
      berserker: {
        name: 'Berserker', move: 'whirl', text: 'Cuts every monster around them. Also does 50% more damage',
        changes: [{ stat: 'damage', add: 0.5 }],
      },
    },
  },

  archer: {
    name: 'Archer', hp: 45, speed: 105, armor: 0, radius: 6, place: 2.2, aloof: true,
    moves: {
      arrow: {
        name: 'Arrow', way: 'shoot', look: 'arrow',
        start: { damage: 7, cooldown: 0.9, area: 4, count: 1, knockback: 40, range: 160, speed: 320, life: 0.7, pierce: 0 },
        better: [[{ stat: 'count', add: 1 }], [{ stat: 'damage', times: 1.3 }, { stat: 'pierce', add: 1 }]],
      },
      piercing: {
        name: 'Piercing shot', way: 'shoot', look: 'arrow',
        start: { damage: 22, cooldown: 2.9, area: 7, count: 1, knockback: 60, range: 180, speed: 380, life: 0.65, pierce: Infinity },
      },
      rain: {
        name: 'Arrow rain', way: 'drop',
        start: { damage: 18, cooldown: 4.5, area: 42, knockback: 0, range: 150 },
      },
    },
    subclasses: {
      sniper: { name: 'Sniper', move: 'piercing', text: 'Shoots an arrow through everything in its way' },
      ranger: { name: 'Ranger', move: 'rain', text: 'Arrows fall on a group of monsters' },
    },
  },

  mage: {
    name: 'Mage', hp: 40, speed: 100, armor: 0, radius: 6, place: -2.2, aloof: true,
    moves: {
      fireball: {
        name: 'Fireball', way: 'shoot', look: 'fireball',
        start: { damage: 9, cooldown: 1.5, area: 5, burst: 24, count: 1, knockback: 50, range: 140, speed: 190, life: 0.85, pierce: 0 },
        better: [[{ stat: 'burst', times: 1.3 }], [{ stat: 'damage', times: 1.5 }]],
      },
      flare: {
        name: 'Flare', way: 'sweep',
        start: { damage: 12, cooldown: 2.7, area: 55, knockback: 220 },
      },
      meteor: {
        name: 'Meteor', way: 'drop',
        start: { damage: 34, cooldown: 4.3, area: 48, knockback: 80, range: 150 },
      },
    },
    subclasses: {
      pyromancer: { name: 'Pyromancer', move: 'meteor', text: 'A burning rock falls on a group of monsters' },
      warder: { name: 'Warder', move: 'flare', text: 'A burst of fire pushes back every monster around them' },
    },
  },
};
