// What you can pick at a level up. Each one changes something you can see, so none of them
// is only a small number going up: levels already do that by themselves (levels.js).
//
//   group   'knife' for what your attack does, 'explore' for everything else about you
//   levels  what each pick of it does: the text on its card, and what it changes in stats.js

const add = (stat, by = 1) => ({ stat, add: by });

export const PERKS = {
  // The knife
  more: {
    group: 'knife',
    name: 'Another knife',
    levels: Array(3).fill({ text: 'Throw one more knife at a time', changes: [add('knives')] }),
  },
  back: {
    group: 'knife',
    name: 'Boomerang',
    levels: [
      { text: 'Knives go through monsters, then fly back to you and hit them again', changes: [add('returns')] },
      { text: 'Every knife you catch makes the next throw come sooner', changes: [add('catches', 0.15)] },
    ],
  },
  jump: {
    group: 'knife',
    name: 'Ricochet',
    levels: [
      { text: 'A knife that hits jumps to another monster', changes: [add('jumps')] },
      { text: 'Knives jump twice', changes: [add('jumps')] },
      { text: 'Knives jump three times', changes: [add('jumps')] },
    ],
  },
  split: {
    group: 'knife',
    name: 'Splinters',
    levels: [
      { text: 'A knife that hits breaks off two shards that fly on', changes: [add('shards', 2)] },
      { text: 'It breaks off five shards', changes: [add('shards', 3)] },
    ],
  },
  pin: {
    group: 'knife',
    name: 'Pin down',
    levels: [
      { text: 'A knife pins a monster to the spot for a second', changes: [add('pin')] },
      { text: 'Pinned monsters take 50% more damage, also from your allies and your pet', changes: [add('pinHurt', 0.5)] },
    ],
  },
  heavy: {
    group: 'knife',
    name: 'Heavy blade',
    levels: [
      {
        text: 'Knives are twice as wide and send monsters flying',
        changes: [{ stat: 'area', times: 2 }, { stat: 'knock', times: 2.5 }],
      },
      { text: 'Every hit also hurts the monsters around it', changes: [add('smash')] },
    ],
  },
  running: {
    group: 'knife',
    name: 'Running throw',
    levels: [
      { text: 'Throw 40% faster while you run', changes: [add('running', 0.4)] },
      { text: 'Throw 80% faster while you run', changes: [add('running', 0.4)] },
    ],
  },
  ring: {
    group: 'knife',
    name: 'Whirlwind',
    levels: [
      { text: 'Every fifth throw goes in all directions', changes: [add('ring')] },
      { text: 'Every third throw goes in all directions', changes: [add('ring')] },
    ],
  },

  // The explorer
  fresh: {
    group: 'explore',
    name: 'Trailblazer',
    levels: [
      { text: 'Run 30% faster while your map is filling in', changes: [add('fresh', 0.3)] },
      { text: 'Run 60% faster while your map is filling in', changes: [add('fresh', 0.3)] },
    ],
  },
  find: {
    group: 'explore',
    name: 'Wanderlust',
    levels: [
      { text: 'Filling in your map heals you', changes: [add('find', 2)] },
      { text: 'Filling in your map heals you twice as much, and your allies and pet too', changes: [add('find', 2), add('findAll')] },
    ],
  },
  slip: {
    group: 'explore',
    name: 'Slip away',
    levels: [
      {
        text: 'After a hit, run 50% faster for 1.2 seconds, and nothing can touch you',
        changes: [add('safeTime', 0.7), add('slip', 0.5)],
      },
      { text: 'A hit also throws back every monster around you', changes: [add('shove')] },
    ],
  },
  guard: {
    group: 'explore',
    name: 'Lucky charm',
    levels: [
      { text: 'Stops a hit completely, once every 12 seconds', changes: [add('guard')] },
      { text: 'Stops a hit every 6 seconds', changes: [add('guard')] },
    ],
  },
  sense: {
    group: 'explore',
    name: 'Treasure sense',
    levels: [
      { text: 'An arrow points to the nearest chest', changes: [add('senseChest')] },
      { text: 'Another arrow points to the nearest wild pet, and chests hold twice the coins', changes: [add('sensePet'), { stat: 'spoils', times: 2 }] },
    ],
  },
  feast: {
    group: 'explore',
    name: 'Feast',
    levels: [
      { text: '10 more max HP for every chest you open, and for those you already did', changes: [add('feast', 10)] },
      { text: 'Chests also fill up your HP completely', changes: [add('heal', 1000)] },
    ],
  },
  trap: {
    group: 'explore',
    name: 'Trapped chests',
    levels: [
      { text: 'A chest you open throws knives in every direction, three times', changes: [add('trap', 3)] },
      { text: 'After opening a chest you throw twice as fast for 8 seconds', changes: [add('rush', 8)] },
    ],
  },
  pull: {
    group: 'explore',
    name: 'Pull',
    levels: [
      { text: 'Gems and coins come to you from three times as far', changes: [{ stat: 'magnet', times: 3 }] },
      { text: 'Opening a chest pulls in everything on the floor', changes: [add('pullAll')] },
    ],
  },
};
