// Stat perks. To add one, add an entry: `most` is how often it can be picked, and
// `changes` are what one pick does to the stats in stats.js. Weapons are perks
// too, and get theirs from weapons.js.

export const PERKS = {
  damage: {
    name: 'Heavy hand',
    text: '20% more damage from every weapon',
    most: 5,
    changes: [{ stat: 'damage', add: 0.2 }],
  },
  haste: {
    name: 'Quick hands',
    text: 'Every weapon is 15% faster',
    most: 5,
    changes: [{ stat: 'haste', add: 0.15 }],
  },
  area: {
    name: 'Wide reach',
    text: 'Everything your weapons hit with is 15% wider',
    most: 5,
    changes: [{ stat: 'area', add: 0.15 }],
  },
  extra: {
    name: 'One more',
    text: 'One more knife, stone and lightning bolt at a time',
    most: 2,
    changes: [{ stat: 'extra', add: 1 }],
  },
  maxHp: {
    name: 'Tough',
    text: '20 more max HP, filled right away',
    most: 5,
    changes: [{ stat: 'maxHp', add: 20 }],
  },
  armor: {
    name: 'Thick skin',
    text: 'Every hit hurts 1 HP less',
    most: 5,
    changes: [{ stat: 'armor', add: 1 }],
  },
};
