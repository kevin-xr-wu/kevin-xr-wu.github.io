// Weapons. `start` is what one does at level 1, and each entry in `levels` says
// what that level changes, the same way perks change stats. Distances are in game
// pixels, times in seconds, speeds in game pixels a second.
//
// Every weapon has these, and the player's own stats work on them:
//   damage, cooldown, area (how wide the thing that hits is), count, knockback

export const WEAPONS = {
  knife: {
    name: 'Throwing knives',
    start: {
      damage: 10,
      cooldown: 0.6,
      area: 4,
      count: 1,
      knockback: 70, // how fast a hit pushes the monster away, before it fades
      range: 130, // only aims at monsters closer than this
      speed: 240,
      life: 0.9, // before a knife that hits nothing disappears
      pierce: 0, // how many monsters it goes through before it stops
    },
    levels: [
      { text: 'Throws a knife at the nearest monster', changes: [] },
      { text: 'Throws one more knife', changes: [{ stat: 'count', add: 1 }] },
      { text: 'Knives go through one more monster', changes: [{ stat: 'pierce', add: 1 }] },
      { text: 'Knives do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
      {
        text: 'Throws one more knife, and all go through one more monster',
        changes: [{ stat: 'count', add: 1 }, { stat: 'pierce', add: 1 }],
      },
    ],
  },

  // Best up close: keeps monsters off you.
  stones: {
    name: 'Circling stones',
    start: {
      damage: 9,
      cooldown: 0.5, // before the same stone can hit the same monster again
      area: 7,
      count: 2,
      knockback: 110,
      distance: 44, // from you to the stones
      spin: 3.2, // in radians a second, so about one turn every two seconds
    },
    levels: [
      { text: 'Two stones circle you and knock monsters away', changes: [] },
      { text: 'One more stone', changes: [{ stat: 'count', add: 1 }] },
      { text: 'Stones do 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
      { text: 'One more stone', changes: [{ stat: 'count', add: 1 }] },
      {
        text: 'One more stone, and all circle 30% faster',
        changes: [{ stat: 'count', add: 1 }, { stat: 'spin', times: 1.3 }],
      },
    ],
  },

  // Best against monsters that are spread out, or behind a wall.
  lightning: {
    name: 'Lightning',
    start: {
      damage: 20,
      cooldown: 1.5,
      area: 18, // around where it strikes
      count: 1,
      knockback: 0,
      range: 210,
    },
    levels: [
      { text: 'Strikes a random monster, even behind walls', changes: [] },
      { text: 'Strikes one more monster', changes: [{ stat: 'count', add: 1 }] },
      { text: 'Lightning does 50% more damage', changes: [{ stat: 'damage', times: 1.5 }] },
      { text: 'Strikes one more monster', changes: [{ stat: 'count', add: 1 }] },
      {
        text: 'Strikes 30% more often, and hits a wider spot',
        changes: [{ stat: 'cooldown', times: 1 / 1.3 }, { stat: 'area', times: 1.4 }],
      },
    ],
  },

  // Best against a thick crowd: hits all of it at once.
  ring: {
    name: 'Ring of fire',
    start: {
      damage: 4,
      cooldown: 0.5,
      area: 46, // around you
      count: 1,
      knockback: 0,
    },
    levels: [
      { text: 'Burns every monster close to you', changes: [] },
      { text: 'Burns for 2 more damage', changes: [{ stat: 'damage', add: 2 }] },
      { text: 'The ring is 25% wider', changes: [{ stat: 'area', times: 1.25 }] },
      { text: 'Burns for 2 more damage', changes: [{ stat: 'damage', add: 2 }] },
      {
        text: 'Burns for 2 more damage, and the ring is 20% wider',
        changes: [{ stat: 'damage', add: 2 }, { stat: 'area', times: 1.2 }],
      },
    ],
  },
};
