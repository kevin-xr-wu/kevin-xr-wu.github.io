// What each floor looks like: the picture for each kind of ground, what stands on
// it, and its colours on the minimap.
//
// `walls` is how the parts you can't walk through are drawn: 'woods' are full of
// trees, and 'cliffs' have a rocky front that you see from the south. `loose` is
// what a small clump of wall can be, `tops` is what grows on the cliffs, `scraps`
// lie on open ground, and `landmark` is the one giant thing you can see from afar. `front`
// is the picture with the front of raised ground at its bottom. `ragged` is how much the edges
// of the ground wander, 1 if it's left out: walls that people built are straighter.

import { PALETTE as P } from './palette.js';

const SHARED = { path: 'ground-road', paving: 'ground-paving', water: 'ground-water' };

export const LOOKS = {
  forest: {
    ground: { ...SHARED, open: 'ground-grass', wall: 'ground-undergrowth' },
    walls: 'woods',
    front: 'cliff-forest',
    trees: ['oak', 'oak-tall'],
    rock: 'boulder',
    loose: ['boulder', 'undergrowth'],
    landmark: 'great-stump',
    minimap: { open: P.grass[4], path: P.earth[4], paving: P.stone[4], flowers: P.plum[3], water: P.navy[2], wall: P.leaf[2], ruin: P.stone[1], landmark: P.earth[1], high: P.leaf[4], edge: P.earth[0], stairs: P.linen[3], crystals: P.steel[3], gate: P.gold[1] },
  },
  desert: {
    ground: { ...SHARED, open: 'ground-sand', wall: 'cliff-desert' },
    walls: 'cliffs',
    front: 'cliff-desert',
    loose: ['cactus', 'sandstone-boulder', 'prickly-pear', 'cactus', 'dry-bush'],
    tops: ['sandstone-boulder', 'dry-bush', 'cactus'],
    scraps: 'desert-scraps',
    landmark: 'giant-skeleton',
    minimap: { open: P.linen[2], path: P.earth[4], paving: P.stone[4], flowers: P.leaf[4], water: P.navy[2], wall: P.earth[2], ruin: P.linen[0], landmark: P.linen[3], high: P.linen[3], edge: P.earth[0], stairs: P.stone[4], crystals: P.steel[3], gate: P.gold[1] },
  },
  caves: {
    ground: { ...SHARED, open: 'ground-cave', wall: 'cliff-cave' },
    walls: 'cliffs',
    front: 'cliff-cave',
    loose: ['stalagmite', 'low-stalagmite', 'low-stalagmite'],
    tops: ['low-stalagmite', 'boulder'],
    scraps: 'cave-scraps',
    landmark: 'giant-geode',
    minimap: { open: P.stone[2], path: P.earth[4], paving: P.stone[4], flowers: P.leaf[4], water: P.navy[2], wall: P.stone[0], ruin: P.stone[1], landmark: P.gem[2], high: P.stone[3], edge: P.outline[0], stairs: P.linen[3], crystals: P.steel[3], gate: P.gold[1] },
  },
  city: {
    ground: { ...SHARED, open: 'ground-city', wall: 'cliff-city' },
    walls: 'cliffs',
    ragged: 0.3,
    front: 'cliff-city',
    loose: ['column', 'fallen-column', 'column', 'column'],
    tops: ['fallen-column', 'boulder', 'dry-bush'],
    scraps: 'city-scraps',
    landmark: 'fallen-king',
    minimap: { open: P.earth[3], path: P.earth[4], paving: P.stone[4], flowers: P.leaf[4], water: P.navy[2], wall: P.leather[0], ruin: P.stone[1], landmark: P.gold[2], high: P.earth[4], edge: P.earth[0], stairs: P.linen[3], crystals: P.steel[3], gate: P.gold[1] },
  },
  mountain: {
    ground: { ...SHARED, open: 'ground-rock', wall: 'cliff-mountain' },
    walls: 'cliffs',
    front: 'cliff-mountain',
    loose: ['small-pine', 'snowy-boulder', 'small-pine', 'boulder'],
    tops: ['pine', 'small-pine', 'snowy-boulder', 'pine'],
    scraps: 'mountain-scraps',
    landmark: 'giant-crystal',
    minimap: { open: P.stone[3], path: P.earth[4], paving: P.stone[4], flowers: P.leaf[4], water: P.navy[2], wall: P.steel[1], ruin: P.stone[1], landmark: P.navy[2], high: P.stone[4], edge: P.stone[0], stairs: P.linen[3], crystals: P.steel[3], gate: P.gold[1] },
  },
};
