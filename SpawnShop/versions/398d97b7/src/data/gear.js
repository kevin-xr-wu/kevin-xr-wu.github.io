// What you wear, and what each piece does for you. The save holds only ids and levels, so never
// change an id that is out.
//
//   slot     where you wear it
//   made     what it's named after at each level: the 'metal' or the 'hide' of its floor
//   about    what it's for, in a few words
//   levels   what each one costs and does. The first is for making it, and the others improve it
//     floor    where most of what it takes comes from. It also gets the colours of that floor
//     cost     { gold, items: { id: count } }
//     changes  to your stats (stats.js). They add up: at level 3 you have the changes of all three
//     note     what is new, where the numbers don't say it
//
// Nobody goes everywhere for one thing: each has a way of its own through the abyss, and level 3
// is made with what's on the third floor down.

import { resourcesOf } from './resources.js';

export const SLOTS = ['weapon', 'helmet', 'armor', 'gloves', 'shoes'];

// How each floor's materials are called in a name.
const MATERIALS = {
  Forest: { metal: 'Copper', hide: 'Hide' },
  Desert: { metal: 'Iron', hide: 'Sinew' },
  'Sunken marsh': { metal: 'Amber', hide: 'Slick' },
  'Crystal caves': { metal: 'Crystal', hide: 'Claw' },
  'Buried city': { metal: 'Silver', hide: 'Silk' },
  'Walled garden': { metal: 'Bronze', hide: 'Feather' },
  'Ember depths': { metal: 'Obsidian', hide: 'Scale' },
  'Frozen lake': { metal: 'Frost', hide: 'Fur' },
  Mountain: { metal: 'Star iron', hide: 'Horn' },
};

// What you put in your shop only sells while you're on the next trip. So the first level takes no
// gold, and you can make something as soon as you're back from the first one.
const GOLD = [0, 60, 180, 500, 1500];
// How much of a floor's hard, soft, hunted and rare resource each level takes. A minute in the
// forest gives about 11, 15, 4 and 0, so your first one can pay for your first weapon. Further
// down it's about 16, 12, 3 and 0.
const COSTS = {
  weapon: [[6, 6, 3, 0], [12, 8, 4, 0], [14, 10, 5, 0], [16, 12, 6, 0], [20, 16, 8, 1]],
  metal: [[7, 0, 2, 0], [12, 0, 3, 0], [14, 0, 4, 0], [16, 0, 5, 1], [20, 0, 6, 1]],
  hide: [[0, 7, 3, 0], [0, 10, 4, 0], [0, 12, 5, 0], [0, 12, 6, 1], [0, 16, 7, 1]],
};

const add = (stat, by) => ({ stat, add: by });
const times = (stat, by) => ({ stat, times: by });

const ROUTES = {
  desertGarden: ['Forest', 'Desert', 'Walled garden', 'Frozen lake', 'Mountain'],
  desertCity: ['Forest', 'Desert', 'Buried city', 'Ember depths', 'Mountain'],
  desertCityIce: ['Forest', 'Desert', 'Buried city', 'Frozen lake', 'Mountain'],
  marshGarden: ['Forest', 'Sunken marsh', 'Walled garden', 'Frozen lake', 'Mountain'],
  marshGardenFire: ['Forest', 'Sunken marsh', 'Walled garden', 'Ember depths', 'Mountain'],
  marshCaves: ['Forest', 'Sunken marsh', 'Crystal caves', 'Ember depths', 'Mountain'],
};

// `does` has the note and the changes for each level, and `extra` what it takes on top.
function levelsOf(route, costs, does, extra = []) {
  const skipped = ROUTES[route].length - does.length; // of one that starts further down
  return does.map(([note, ...changes], i) => {
    const at = i + skipped;
    const floor = ROUTES[route][at];
    const own = resourcesOf(floor).filter(({ kind }) => kind !== 'trophy').map(({ id }, n) => [id, COSTS[costs][at][n]]);
    const items = Object.fromEntries([...own.filter(([, count]) => count > 0), ...(extra[i] ?? [])]);
    return { floor, cost: { gold: GOLD[at], items }, changes, note };
  });
}

// Every level of a weapon hits about twice as hard as the one before, because the monsters of
// each floor have two and a half times the HP.
const HARDER = [null, 2.2, 2.2, 2.1, 2.1];
const CATCHES_UP = [null, 3.3, 2.2, 2.1, 2.1]; // the knives, which are weaker than the rest at first
// It also takes the rare thing of the floor before, so you have been through that one.
const rareOf = (floor) => resourcesOf(floor).find(({ kind }) => kind === 'rare').id;
const weapon = (name, about, route, does, harder = HARDER) => ({
  slot: 'weapon', made: 'metal', name, about,
  levels: levelsOf(
    route,
    'weapon',
    does.map(([note, ...changes], i) => [note, ...(harder[i] ? [times('damage', harder[i])] : []), ...changes]),
    does.map((_, i) => (i > 0 ? [[rareOf(ROUTES[route][i - 1]), 1]] : [])),
  ),
});

const knives = weapon('knives', 'Thrown at the nearest one, from a safe distance', 'desertGarden', [
  ['Hits one monster at a time'],
  ['Every fifth throw goes in every direction', add('special', 1)],
  ['Two at a time', add('count', 1)],
  ['They jump on to two more monsters', add('jumps', 2)],
  ['They go through everyone and come back to you', add('returns', 1)],
], CATCHES_UP);
// The ones you start with cost nothing and have no colour of their own.
knives.levels[0] = { ...knives.levels[0], floor: null, cost: { gold: 0, items: {} } };

export const GEAR = {
  knives,
  sword: weapon('sword', 'Cuts everyone in front of you', 'desertCityIce', [
    ['Hits a whole group, close by'],
    ['Every third cut goes all around you', add('special', 1)],
    ['A longer reach', times('area', 1.25)],
    ['Every second cut goes all around you', add('special', 1)],
    ['Every cut sends out a blade of air', add('waves', 1)],
  ]),
  spear: weapon('spear', 'Stabs through a whole line of them', 'marshGardenFire', [
    ['Hits everyone in a line'],
    ['Every fourth time you hurl it through everyone', add('special', 1)],
    ['Pins them to the spot for a moment', add('pin', 0.8)],
    ['Stabs in two directions', add('count', 1)],
    ['Stabs in three directions, and is hurled more often', add('count', 1), add('special', 1)],
  ]),
  bow: weapon('bow', 'Slow and strong, from very far away', 'marshGarden', [
    ['One strong arrow at a time'],
    ['Every fourth shot is a rain of arrows on a group', add('special', 1)],
    ['Arrows go through two monsters', add('pierce', 2)],
    ['Two arrows at a time', add('count', 1)],
    ['More rain, and arrows go through four', add('special', 1), add('pierce', 2)],
  ]),
  hammer: weapon('hammer', 'Slow, heavy blows that throw them back', 'desertCity', [
    ['Hits everyone where it lands'],
    ['Every third blow shakes the ground all around you', add('special', 1)],
    ['Stuns them for a moment', add('pin', 0.7)],
    ['A wider blow', times('area', 1.25)],
    ['Every second blow shakes the ground', add('special', 1)],
  ]),
  staff: weapon('staff', 'Fire that goes off where it lands', 'marshCaves', [
    ['Burns a small group, from a distance'],
    ['Every fourth time a meteor falls on a group', add('special', 1)],
    ['Wider fire', times('area', 1.3)],
    ['Two fires at a time', add('count', 1)],
    ['Every third time a meteor falls', add('special', 1)],
  ]),

  hood: {
    slot: 'helmet', made: 'hide', name: 'hood', about: 'For finding your way, and what is hidden',
    levels: levelsOf('marshGarden', 'hide', [
      ['Finds hidden ladders from further away', add('maxHp', 10), add('secrets', 0.5)],
      ['An arrow points to the nearest chest', add('maxHp', 10), add('senseChest', 1)],
      ['An arrow points to a ladder when you get to a floor', add('maxHp', 15), add('vane', 20)],
      ['Gates open for you, and rich chests are on your map', add('maxHp', 20), add('keys', 1)],
      ['Finds hidden ladders from twice as far again', add('maxHp', 30), add('secrets', 1)],
    ]),
  },
  helm: {
    slot: 'helmet', made: 'metal', name: 'helm', about: 'The most HP of all helmets',
    levels: levelsOf('desertCity', 'metal', [
      ['', add('maxHp', 15)], ['', add('maxHp', 20)], ['', add('maxHp', 25)], ['', add('maxHp', 35)], ['', add('maxHp', 45)],
    ]),
  },
  crown: {
    slot: 'helmet', name: 'Antler crown', about: 'What you beat bursts and hurts the ones around it',
    levels: levelsOf('marshCaves', 'hide', [
      ['Some of the monsters you beat burst', add('maxHp', 35), add('volatile', 0.15)],
      ['More of them burst', add('maxHp', 25), add('volatile', 0.1)],
      ['Even more of them burst', add('maxHp', 35), add('volatile', 0.15)],
    ], [[['pale-antler', 1]]]),
  },

  coat: {
    slot: 'armor', made: 'hide', name: 'coat', about: 'A lot of HP, and it comes back by itself',
    levels: levelsOf('marshGarden', 'hide', [
      ['Your HP slowly comes back while nothing hurts you', add('maxHp', 20), add('rest', 0.01)],
      ['', add('maxHp', 25)],
      ['Your HP comes back faster', add('maxHp', 30), add('rest', 0.01)],
      ['', add('maxHp', 40)],
      ['Your HP comes back faster still', add('maxHp', 50), add('rest', 0.01)],
    ]),
  },
  plate: {
    slot: 'armor', made: 'metal', name: 'plate', about: 'Every hit hurts less, but you are a little slower',
    levels: levelsOf('desertCity', 'metal', [
      ['', add('armor', 2), add('maxHp', 10), times('speed', 0.95)],
      ['', add('armor', 2), add('maxHp', 10)],
      ['', add('armor', 4), add('maxHp', 10)],
      ['', add('armor', 5), add('maxHp', 15)],
      ['', add('armor', 7), add('maxHp', 20)],
    ]),
  },
  sentinel: {
    slot: 'armor', name: 'Sentinel plate', about: 'Stops a hit now and then, all by itself',
    levels: levelsOf('desertCityIce', 'metal', [
      ['Stops one hit completely every now and then', add('armor', 7), add('maxHp', 30), add('guard', 1)],
      ['You get back up once', add('armor', 5), add('maxHp', 15), add('revives', 1)],
      ['Stops hits twice as often', add('armor', 6), add('maxHp', 25), add('guard', 1)],
    ], [[['sentinel-core', 1]]]),
  },

  wraps: {
    slot: 'gloves', made: 'hide', name: 'wraps', about: 'You attack more often',
    levels: levelsOf('desertGarden', 'hide', [
      ['', add('haste', 0.08)], ['', add('haste', 0.08)], ['', add('haste', 0.1)], ['', add('haste', 0.1)], ['', add('haste', 0.12)],
    ]),
  },
  gauntlets: {
    slot: 'gloves', made: 'metal', name: 'gauntlets', about: 'You hit harder and push them further',
    levels: levelsOf('desertCity', 'metal', [
      ['Your hits push monsters further', add('damage', 0.1), times('knock', 1.2)],
      ['', add('damage', 0.1)],
      ['Your hits push monsters further still', add('damage', 0.12), times('knock', 1.2)],
      ['', add('damage', 0.14)],
      ['', add('damage', 0.16)],
    ]),
  },
  gatherer: {
    slot: 'gloves', made: 'hide', name: 'work gloves', about: 'You gather faster, and from further away',
    levels: levelsOf('marshGarden', 'hide', [
      ['', add('gather', 0.5), add('magnet', 20)], ['', add('gather', 0.5), add('magnet', 20)], ['', add('gather', 0.5), add('magnet', 20)],
      ['', add('gather', 0.5), add('magnet', 20)], ['', add('gather', 1), add('magnet', 30)],
    ]),
  },

  boots: {
    slot: 'shoes', made: 'hide', name: 'boots', about: 'The fastest way to get around',
    levels: levelsOf('desertGarden', 'hide', [
      ['', add('speed', 5)],
      ['You slip away faster right after a hit', add('speed', 5), add('slip', 0.25)],
      ['', add('speed', 6)],
      ['You slip away even faster', add('speed', 7), add('slip', 0.25)],
      ['', add('speed', 8)],
    ]),
  },
  waders: {
    slot: 'shoes', made: 'hide', name: 'waders', about: 'No ground can stop you',
    levels: levelsOf('marshCaves', 'hide', [
      ['', add('speed', 3), add('maxHp', 5)],
      ['Mud and ice don’t bother you', add('speed', 3), add('footing', 1)],
      ['You can climb up raised ground anywhere', add('speed', 3), add('climb', 1)],
      ['', add('speed', 5), add('maxHp', 15)],
      ['', add('speed', 5), add('maxHp', 20)],
    ]),
  },
  greaves: {
    slot: 'shoes', made: 'metal', name: 'greaves', about: 'A bit more armor, and room to breathe',
    levels: levelsOf('desertCity', 'metal', [
      ['', add('armor', 1), add('maxHp', 5)],
      ['', add('armor', 1), add('maxHp', 5)],
      ['A hit on you throws back everyone around you', add('armor', 2), add('maxHp', 5), add('shove', 1)],
      ['', add('armor', 3), add('maxHp', 10)],
      ['', add('armor', 4), add('maxHp', 10)],
    ]),
  },
};

// `piece` is { id, level }.
export const levelIn = ({ id, level }) => GEAR[id].levels[level - 1];

// What a piece is called at a level.
export function nameOf(id, level) {
  const { name, made, levels } = GEAR[id];
  if (!made) return name;
  const { floor } = levels[level - 1];
  return floor ? `${MATERIALS[floor][made]} ${name}` : 'Throwing knives';
}

// What everyone has from the start.
export const FIRST_GEAR = { owned: { knives: 1 }, worn: { weapon: 'knives' } };
export const FIRST_WORN = { weapon: { id: 'knives', level: 1 } };
