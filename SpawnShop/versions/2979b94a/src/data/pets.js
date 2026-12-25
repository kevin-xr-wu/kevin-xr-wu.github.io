// Pets. Each has moves of its own: it knows the first one when you find it, and the
// others come from the picks at its level ups. Distances are in game pixels, times in
// seconds, speeds in game pixels a second.

export const PET = {
  // XP for its first level up, and how much more each one after that needs. It gets
  // as much from a gem as you do, and levels up about half as often.
  first: 10,
  growth: 2,
  grow: 0.2, // HP and damage it gains with every level, besides the pick

  reach: 20, // stand this close to a wild one
  hold: 0.6, // for this long, and it comes with you. Running past takes 0.5 at most
  apart: 18, // squares between two wild ones
  fromStart: 10, // squares you walk to the nearest one, at least
  fromSpots: 4, // squares between a wild one and a ladder or chest

  near: 38, // how close it follows you, so you never hide its head
  stray: 110, // it only goes for monsters this close to you
  hurry: 1.2, // how much faster than you it is when it has to catch up

  // The three parts of an attack, one for each of its pictures. It hurts during the
  // strike, and a pet stands still for a close one until that's over.
  attack: { windUp: 0.12, strike: 0.1, recover: 0.12 },
  inside: 5, // how far into its reach a pet lets a monster come before it steps back
  backOff: 0.6, // how fast it does that, next to its usual speed

  safeTime: 0.8, // nothing can hurt it for this long after a hit
  safeAfterRevive: 2.5,
  restAfter: 4, // this long after its last hit it starts to recover
  rest: 0.03, // of its max HP a second
};

// `way` is how a move works, in src/sim/pet-fight.js:
//   bite   strikes at a box in front of it, `area` long from its middle and `width`
//          across, and hits the nearest `count` monsters in there
//   sweep  hits every monster within `area` of it
//   shoot  throws something, with the same numbers as the knife in weapons.js
//   dash   runs at a monster up to `range` away and hits all it passes within `area`.
//          If it `lands`, it hits everything within `area` of the end instead
//
// Every move has pictures that show how far it reaches (src/render/attack-looks.js), so
// a move that gets another `area` or `width` needs new ones.
//
// `aloof` ones stay near you instead of walking up to monsters.

export const PETS = {
  // Forest
  fox: {
    name: 'Fox', hp: 75, speed: 125, armor: 0, radius: 6,
    moves: {
      bite: {
        name: 'Bite', way: 'bite',
        start: { damage: 10, cooldown: 0.6, area: 32, width: 22, count: 1, knockback: 30 },
        levels: [
          { text: 'Bites the nearest monster', changes: [] },
          { text: 'Bites do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
          { text: 'Bites two monsters at once', changes: [{ stat: 'count', add: 1 }] },
        ],
      },
      pounce: {
        name: 'Pounce', way: 'dash',
        start: { damage: 20, cooldown: 3.5, area: 8, knockback: 60, range: 110, speed: 300 },
        levels: [
          { text: 'Jumps at a monster and through all behind it', changes: [] },
          { text: 'Pounces 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Pounces do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      tail: {
        name: 'Tail sweep', way: 'sweep',
        start: { damage: 9, cooldown: 1.6, area: 26, knockback: 90 },
        levels: [
          { text: 'Knocks back every monster around it', changes: [] },
          { text: 'The sweep is 30% wider', changes: [{ stat: 'area', times: 1.3 }] },
          { text: 'Sweeps do 80% more damage', changes: [{ stat: 'damage', times: 1.8 }] },
        ],
      },
    },
  },
  owl: {
    name: 'Owl', hp: 55, speed: 115, armor: 0, radius: 5, aloof: true,
    moves: {
      feathers: {
        name: 'Sharp feathers', way: 'shoot', look: 'feather',
        start: { damage: 8, cooldown: 0.9, area: 4, count: 1, knockback: 40, range: 130, speed: 220, life: 0.9, pierce: 0 },
        levels: [
          { text: 'Shoots a feather at the nearest monster', changes: [] },
          { text: 'Shoots one more feather', changes: [{ stat: 'count', add: 1 }] },
          {
            text: 'Feathers do 30% more damage and go through one more monster',
            changes: [{ stat: 'damage', times: 1.3 }, { stat: 'pierce', add: 1 }],
          },
        ],
      },
      swoop: {
        name: 'Swoop', way: 'dash',
        start: { damage: 14, cooldown: 4, area: 8, knockback: 50, range: 120, speed: 320 },
        levels: [
          { text: 'Flies through a row of monsters', changes: [] },
          { text: 'Swoops 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Swoops do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      screech: {
        name: 'Screech', way: 'sweep',
        start: { damage: 4, cooldown: 5, area: 60, knockback: 260 },
        levels: [
          { text: 'Pushes away every monster near it', changes: [] },
          { text: 'Reaches 25% further', changes: [{ stat: 'area', times: 1.25 }] },
          { text: 'Screeches 50% more often', changes: [{ stat: 'cooldown', times: 1 / 1.5 }] },
        ],
      },
    },
  },

  // Desert
  tortoise: {
    name: 'Tortoise', hp: 140, speed: 95, armor: 2, radius: 8,
    moves: {
      bash: {
        name: 'Shell bash', way: 'bite',
        start: { damage: 16, cooldown: 1.1, area: 29, width: 26, count: 1, knockback: 160 },
        levels: [
          { text: 'Knocks the nearest monster away', changes: [] },
          { text: 'Bashes do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
          { text: 'Bashes two monsters at once', changes: [{ stat: 'count', add: 1 }] },
        ],
      },
      spin: {
        name: 'Shell spin', way: 'sweep',
        start: { damage: 10, cooldown: 1.6, area: 28, knockback: 120 },
        levels: [
          { text: 'Spins and hits every monster around it', changes: [] },
          { text: 'The spin is 30% wider', changes: [{ stat: 'area', times: 1.3 }] },
          { text: 'Spins do 80% more damage', changes: [{ stat: 'damage', times: 1.8 }] },
        ],
      },
      stomp: {
        name: 'Stomp', way: 'sweep',
        start: { damage: 22, cooldown: 4, area: 52, knockback: 60 },
        levels: [
          { text: 'Shakes the ground under a whole crowd', changes: [] },
          { text: 'Stomps do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
          { text: 'Stomps 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
        ],
      },
    },
  },
  hawk: {
    name: 'Hawk', hp: 75, speed: 130, armor: 0, radius: 5,
    moves: {
      talons: {
        name: 'Talons', way: 'bite',
        start: { damage: 9, cooldown: 0.6, area: 32, width: 24, count: 1, knockback: 20 },
        levels: [
          { text: 'Claws at the nearest monster', changes: [] },
          { text: 'Talons do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
          { text: 'Claws at two monsters at once', changes: [{ stat: 'count', add: 1 }] },
        ],
      },
      dive: {
        name: 'Dive', way: 'dash',
        start: { damage: 26, cooldown: 4, area: 8, knockback: 60, range: 160, speed: 380 },
        levels: [
          { text: 'Dives at a monster from far away', changes: [] },
          { text: 'Dives 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Dives do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      wings: {
        name: 'Wingbeat', way: 'sweep',
        start: { damage: 6, cooldown: 3.5, area: 48, knockback: 220 },
        levels: [
          { text: 'Blows away every monster near it', changes: [] },
          { text: 'Reaches 25% further', changes: [{ stat: 'area', times: 1.25 }] },
          { text: 'Beats its wings 50% more often', changes: [{ stat: 'cooldown', times: 1 / 1.5 }] },
        ],
      },
    },
  },

  // Mountain
  bear: {
    name: 'Bear', hp: 170, speed: 100, armor: 2, radius: 10,
    moves: {
      swipe: {
        name: 'Swipe', way: 'bite',
        start: { damage: 11, cooldown: 1.2, area: 40, width: 42, count: Infinity, knockback: 80 },
        levels: [
          { text: 'Swipes at every monster in front of it', changes: [] },
          { text: 'Swipes do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
          { text: 'Swipes 30% wider', changes: [{ stat: 'width', times: 1.3 }] },
        ],
      },
      charge: {
        name: 'Charge', way: 'dash',
        start: { damage: 22, cooldown: 4.5, area: 12, knockback: 200, range: 120, speed: 240 },
        levels: [
          { text: 'Runs a crowd over', changes: [] },
          { text: 'Charges 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Charges do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      roar: {
        name: 'Roar', way: 'sweep',
        start: { damage: 5, cooldown: 6, area: 75, knockback: 280 },
        levels: [
          { text: 'Drives back every monster near it', changes: [] },
          { text: 'Reaches 25% further', changes: [{ stat: 'area', times: 1.25 }] },
          { text: 'Roars 50% more often', changes: [{ stat: 'cooldown', times: 1 / 1.5 }] },
        ],
      },
    },
  },
  leopard: {
    name: 'Snow leopard', hp: 85, speed: 130, armor: 0, radius: 7,
    moves: {
      claws: {
        name: 'Claws', way: 'bite',
        start: { damage: 7, cooldown: 0.45, area: 37, width: 28, count: 1, knockback: 20 },
        levels: [
          { text: 'Claws at the nearest monster, very fast', changes: [] },
          { text: 'Claws do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
          { text: 'Claws at two monsters at once', changes: [{ stat: 'count', add: 1 }] },
        ],
      },
      leap: {
        name: 'Leap', way: 'dash', lands: true,
        start: { damage: 22, cooldown: 3.5, area: 26, knockback: 60, range: 130, speed: 300 },
        levels: [
          { text: 'Leaps into a crowd and hits all around where it lands', changes: [] },
          { text: 'Leaps 40% more often', changes: [{ stat: 'cooldown', times: 1 / 1.4 }] },
          { text: 'Leaps do 60% more damage', changes: [{ stat: 'damage', times: 1.6 }] },
        ],
      },
      lash: {
        name: 'Tail lash', way: 'sweep',
        start: { damage: 9, cooldown: 1.5, area: 28, knockback: 80 },
        levels: [
          { text: 'Lashes every monster around it', changes: [] },
          { text: 'Lashes 30% wider', changes: [{ stat: 'area', times: 1.3 }] },
          { text: 'Lashes do 80% more damage', changes: [{ stat: 'damage', times: 1.8 }] },
        ],
      },
    },
  },
};

// Picks that every pet can get, besides its moves.
export const PET_PERKS = {
  hardy: { name: 'Hardy', text: '25% more max HP, filled right away', most: 2, changes: [{ stat: 'hp', add: 0.25 }] },
  fierce: { name: 'Fierce', text: '25% more damage with every move', most: 2, changes: [{ stat: 'damage', add: 0.25 }] },
  swift: {
    name: 'Swift', text: 'Moves and attacks 15% faster', most: 2,
    changes: [{ stat: 'speed', add: 0.15 }, { stat: 'haste', add: 0.15 }],
  },
};
