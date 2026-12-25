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
export const ALLIES = {
  warrior: {
    name: 'Warrior', hp: 85, speed: 110, armor: 2, radius: 7, place: 0,
    moves: {
      slash: {
        name: 'Slash', way: 'bite',
        start: { damage: 8, cooldown: 1, area: 40, width: 44, count: Infinity, knockback: 60 },
        levels: [
          { text: 'Slashes every monster in front of the warrior', changes: [] },
          { text: 'Slashes 25% wider', changes: [{ stat: 'width', times: 1.25 }] },
          { text: 'Slashes do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
        ],
      },
      whirl: {
        name: 'Whirl', way: 'sweep',
        start: { damage: 8, cooldown: 2.5, area: 36, knockback: 90 },
        levels: [
          { text: 'Spins and cuts every monster around the warrior', changes: [] },
          { text: 'Whirls 30% wider', changes: [{ stat: 'area', times: 1.3 }] },
          { text: 'Whirls do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      rush: {
        name: 'Shield rush', way: 'dash',
        start: { damage: 12, cooldown: 4.5, area: 10, knockback: 200, range: 80, speed: 260 },
        levels: [
          { text: 'Runs into a crowd, shield first', changes: [] },
          { text: 'Rushes 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Rushes do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
    },
  },

  archer: {
    name: 'Archer', hp: 45, speed: 105, armor: 0, radius: 6, place: 2.2, aloof: true,
    moves: {
      arrow: {
        name: 'Arrow', way: 'shoot', look: 'arrow',
        start: { damage: 7, cooldown: 0.9, area: 4, count: 1, knockback: 40, range: 160, speed: 320, life: 0.7, pierce: 0 },
        levels: [
          { text: 'Shoots an arrow at the nearest monster', changes: [] },
          { text: 'Shoots one more arrow', changes: [{ stat: 'count', add: 1 }] },
          {
            text: 'Arrows do 30% more damage and go through one more monster',
            changes: [{ stat: 'damage', times: 1.3 }, { stat: 'pierce', add: 1 }],
          },
        ],
      },
      piercing: {
        name: 'Piercing shot', way: 'shoot', look: 'arrow',
        start: { damage: 14, cooldown: 4, area: 7, count: 1, knockback: 60, range: 180, speed: 380, life: 0.65, pierce: Infinity },
        levels: [
          { text: 'Shoots an arrow through everything in its way', changes: [] },
          { text: 'Shoots it 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'It does 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      rain: {
        name: 'Arrow rain', way: 'drop',
        start: { damage: 11, cooldown: 4.5, area: 34, knockback: 0, range: 150 },
        levels: [
          { text: 'Arrows fall on a group of monsters', changes: [] },
          { text: 'They fall on a spot 25% wider', changes: [{ stat: 'area', times: 1.25 }] },
          { text: 'They do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
    },
  },

  mage: {
    name: 'Mage', hp: 40, speed: 100, armor: 0, radius: 6, place: -2.2, aloof: true,
    moves: {
      fireball: {
        name: 'Fireball', way: 'shoot', look: 'fireball',
        start: { damage: 9, cooldown: 1.5, area: 5, burst: 24, count: 1, knockback: 50, range: 140, speed: 190, life: 0.85, pierce: 0 },
        levels: [
          { text: 'Throws a fireball that bursts on the nearest monster', changes: [] },
          { text: 'Fireballs burst 30% wider', changes: [{ stat: 'burst', times: 1.3 }] },
          { text: 'Fireballs do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
        ],
      },
      flare: {
        name: 'Flare', way: 'sweep',
        start: { damage: 5, cooldown: 4, area: 44, knockback: 220 },
        levels: [
          { text: 'A burst of fire pushes back every monster around the mage', changes: [] },
          { text: 'Flares reach 25% further', changes: [{ stat: 'area', times: 1.25 }] },
          { text: 'Flares 50% more often', changes: [{ stat: 'cooldown', times: 1 / 1.5 }] },
        ],
      },
      meteor: {
        name: 'Meteor', way: 'drop',
        start: { damage: 21, cooldown: 6, area: 48, knockback: 80, range: 150 },
        levels: [
          { text: 'A burning rock falls on a group of monsters', changes: [] },
          { text: 'Meteors fall 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Meteors do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
    },
  },
};
