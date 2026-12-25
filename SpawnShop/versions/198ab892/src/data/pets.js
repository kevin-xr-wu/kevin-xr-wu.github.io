// Pets. Each knows its first move when you find it, and gets one of the other two with the
// subclass you pick at level 5. What every pet and ally shares is in companions.js.
// Distances are in game pixels, times in seconds, speeds in game pixels a second.

export const PET = {
  reach: 20, // stand this close to a wild one
  hold: 0.6, // for this long, and it comes with you. Running past takes 0.5 at most
  apart: 18, // squares between two wild ones
  fromStart: 10, // squares you walk to the nearest one, at least
  fromSpots: 4, // squares between a wild one and a ladder or chest

  near: 38, // how close it follows you, so you never hide its head
  stray: 110, // it only goes for monsters this close to you
};

// `way` is how a move works, for allies too, in src/sim/attacks.js:
//   bite   strikes at a box in front of it, `area` long from its middle and `width`
//          across, and hits the nearest `count` monsters in there
//   sweep  hits every monster within `area` of it
//   shoot  throws something, with the same numbers as the knife in weapons.js. With a
//          `burst`, it hits everything that close to where it stops, and nothing on the way
//   drop   hits every monster within `area` of a spot up to `range` away
//   dash   runs at a monster up to `range` away and hits all it passes within `area`.
//          If it `lands`, it hits everything within `area` of the end instead
//
// Every move has pictures that show how far it reaches (src/render/attack-looks.js), so
// a move that gets another `area` or `width` needs new ones.
//
// A subclass brings its `move`. It can also have `changes` to how strong one is, from 1
// for each stat: { hp, damage, speed, armor }, with armor from 0.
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
      },
      pounce: {
        name: 'Pounce', way: 'dash',
        start: { damage: 32, cooldown: 2.5, area: 8, knockback: 60, range: 110, speed: 300 },
      },
      tail: {
        name: 'Tail sweep', way: 'sweep',
        start: { damage: 16, cooldown: 1.6, area: 34, knockback: 90 },
      },
    },
    subclasses: {
      pouncer: { name: 'Pouncer', move: 'pounce', text: 'Jumps at a monster and through all behind it' },
      sweeper: { name: 'Sweeper', move: 'tail', text: 'Its tail knocks back every monster around it' },
    },
  },
  owl: {
    name: 'Owl', hp: 55, speed: 115, armor: 0, radius: 5, aloof: true,
    moves: {
      feathers: {
        name: 'Sharp feathers', way: 'shoot', look: 'feather',
        start: { damage: 8, cooldown: 0.9, area: 4, count: 1, knockback: 40, range: 130, speed: 220, life: 0.9, pierce: 0 },
      },
      swoop: {
        name: 'Swoop', way: 'dash',
        start: { damage: 22, cooldown: 2.9, area: 8, knockback: 50, range: 120, speed: 320 },
      },
      screech: {
        name: 'Screech', way: 'sweep',
        start: { damage: 7, cooldown: 3.3, area: 75, knockback: 260 },
      },
    },
    subclasses: {
      swooper: { name: 'Swooper', move: 'swoop', text: 'Flies through a row of monsters' },
      screecher: { name: 'Screecher', move: 'screech', text: 'Pushes away every monster near it' },
    },
  },

  // Desert
  tortoise: {
    name: 'Tortoise', hp: 140, speed: 95, armor: 2, radius: 8,
    moves: {
      bash: {
        name: 'Shell bash', way: 'bite',
        start: { damage: 16, cooldown: 1.1, area: 29, width: 26, count: 1, knockback: 160 },
      },
      spin: {
        name: 'Shell spin', way: 'sweep',
        start: { damage: 18, cooldown: 1.6, area: 36, knockback: 120 },
      },
      stomp: {
        name: 'Stomp', way: 'sweep',
        start: { damage: 35, cooldown: 2.9, area: 52, knockback: 60 },
      },
    },
    subclasses: {
      spinner: { name: 'Spinner', move: 'spin', text: 'Spins and hits every monster around it' },
      stomper: { name: 'Stomper', move: 'stomp', text: 'Shakes the ground under a whole crowd' },
    },
  },
  hawk: {
    name: 'Hawk', hp: 75, speed: 130, armor: 0, radius: 5,
    moves: {
      talons: {
        name: 'Talons', way: 'bite',
        start: { damage: 9, cooldown: 0.6, area: 32, width: 24, count: 1, knockback: 20 },
      },
      dive: {
        name: 'Dive', way: 'dash',
        start: { damage: 42, cooldown: 2.9, area: 8, knockback: 60, range: 160, speed: 380 },
      },
      wings: {
        name: 'Wingbeat', way: 'sweep',
        start: { damage: 9, cooldown: 2.3, area: 60, knockback: 220 },
      },
    },
    subclasses: {
      diver: { name: 'Diver', move: 'dive', text: 'Dives at a monster from far away' },
      windmaker: { name: 'Windmaker', move: 'wings', text: 'Blows away every monster near it' },
    },
  },

  // Mountain
  bear: {
    name: 'Bear', hp: 170, speed: 100, armor: 2, radius: 10,
    moves: {
      swipe: {
        name: 'Swipe', way: 'bite',
        start: { damage: 11, cooldown: 1.2, area: 40, width: 42, count: Infinity, knockback: 80 },
      },
      charge: {
        name: 'Charge', way: 'dash',
        start: { damage: 35, cooldown: 3.2, area: 12, knockback: 200, range: 120, speed: 240 },
      },
      roar: {
        name: 'Roar', way: 'sweep',
        start: { damage: 5, cooldown: 4, area: 94, knockback: 280 },
      },
    },
    subclasses: {
      charger: { name: 'Charger', move: 'charge', text: 'Runs a crowd over' },
      roarer: { name: 'Roarer', move: 'roar', text: 'Drives back every monster near it' },
    },
  },
  leopard: {
    name: 'Snow leopard', hp: 85, speed: 130, armor: 0, radius: 7,
    moves: {
      claws: {
        name: 'Claws', way: 'bite',
        start: { damage: 7, cooldown: 0.45, area: 37, width: 28, count: 1, knockback: 20 },
      },
      leap: {
        name: 'Leap', way: 'dash', lands: true,
        start: { damage: 35, cooldown: 2.5, area: 26, knockback: 60, range: 130, speed: 300 },
      },
      lash: {
        name: 'Tail lash', way: 'sweep',
        start: { damage: 16, cooldown: 1.5, area: 36, knockback: 80 },
      },
    },
    subclasses: {
      leaper: { name: 'Leaper', move: 'leap', text: 'Leaps into a crowd and hits all around where it lands' },
      lasher: { name: 'Lasher', move: 'lash', text: 'Lashes every monster around it' },
    },
  },
};
