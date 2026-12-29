// What each floor looks like: the picture for each kind of ground, what stands on
// it, and its colours on the minimap.
//
// `walls` is how the parts you can't walk through are drawn: 'woods' are full of
// trees, and 'cliffs' have a rocky front that you see from the south. `loose` is
// what a small clump of wall can be, `tops` is what grows on the cliffs, `scraps`
// lie on open ground, and `landmark` is the one giant thing you can see from afar. `front`
// is the picture with the front of raised ground at its bottom. `ragged` is how much the edges
// of the ground wander, 1 if it's left out: walls that people built are straighter. `stone` is what
// one ruin on its own looks like, if it isn't a standing stone. `bank` is the edge of the water at
// the back, from the top down. `mostly` is which pictures of `scraps` nearly all of them are, where the
// others would look odd in large numbers.

import { PALETTE as P } from './palette.js';

const SHARED = { path: 'ground-road', paving: 'ground-paving', water: 'ground-water', mud: 'ground-mud', ice: 'ground-ice', lava: 'ground-lava' };
// Where one of these is somewhere else than in its own area, it's a hint at what lies below.
const ON_MAP = { mud: P.mud[1], ice: P.ice[2], lava: P.flame[1], vent: P.flame[2], crystals: P.steel[3], gate: P.gold[1], path: P.earth[4], paving: P.stone[4], water: P.navy[2], stairs: P.linen[3] };
// A path between two rooms is a road, and the ground beside it is like any other.
const onMap = (own) => ({ ...ON_MAP, trail: own.path ?? ON_MAP.path, verge: own.open, ...own });

export const LOOKS = {
  forest: {
    ground: { ...SHARED, open: 'ground-grass', wall: 'ground-undergrowth' },
    walls: 'woods',
    front: 'cliff-forest',
    trees: ['oak', 'oak-tall'],
    rock: 'boulder',
    loose: ['boulder', 'undergrowth'],
    landmark: 'great-stump',
    minimap: onMap({ open: P.grass[4], flowers: P.plum[3], wall: P.leaf[2], ruin: P.stone[1], landmark: P.earth[1], high: P.leaf[4], edge: P.earth[0] }),
  },
  desert: {
    ground: { ...SHARED, open: 'ground-sand', wall: 'cliff-desert' },
    walls: 'cliffs',
    front: 'cliff-desert',
    loose: ['cactus', 'sandstone-boulder', 'prickly-pear', 'cactus', 'dry-bush'],
    tops: ['sandstone-boulder', 'dry-bush', 'cactus'],
    scraps: 'desert-scraps',
    landmark: 'giant-skeleton',
    minimap: onMap({ open: P.linen[2], flowers: P.leaf[4], wall: P.earth[2], ruin: P.linen[0], landmark: P.linen[3], high: P.linen[3], edge: P.earth[0], stairs: P.stone[4] }),
  },
  caves: {
    ground: { ...SHARED, open: 'ground-cave', wall: 'cliff-cave' },
    walls: 'cliffs',
    front: 'cliff-cave',
    loose: ['stalagmite', 'low-stalagmite', 'low-stalagmite'],
    tops: ['low-stalagmite', 'boulder'],
    scraps: 'cave-scraps',
    landmark: 'giant-geode',
    minimap: onMap({ open: P.stone[2], flowers: P.leaf[4], wall: P.stone[0], ruin: P.stone[1], landmark: P.gem[2], high: P.stone[3], edge: P.outline[0] }),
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
    minimap: onMap({ open: P.earth[3], flowers: P.leaf[4], wall: P.leather[0], ruin: P.stone[1], landmark: P.gold[2], high: P.earth[4], edge: P.earth[0] }),
  },
  mountain: {
    ground: { ...SHARED, open: 'ground-rock', wall: 'cliff-mountain' },
    walls: 'cliffs',
    front: 'cliff-mountain',
    loose: ['small-pine', 'snowy-boulder', 'small-pine', 'boulder'],
    tops: ['pine', 'small-pine', 'snowy-boulder', 'pine'],
    scraps: 'mountain-scraps',
    landmark: 'giant-crystal',
    minimap: onMap({ open: P.stone[3], flowers: P.leaf[4], wall: P.steel[1], ruin: P.stone[1], landmark: P.navy[2], high: P.stone[4], edge: P.stone[0] }),
  },
  marsh: {
    ground: { ...SHARED, open: 'ground-marsh', wall: 'ground-undergrowth', water: 'ground-bog' },
    walls: 'woods',
    front: 'cliff-forest',
    trees: ['willow', 'dead-tree'],
    rock: 'boulder',
    loose: ['cattails', 'reeds', 'boulder', 'cattails', 'undergrowth'],
    scraps: 'marsh-scraps',
    stone: 'lantern-post',
    landmark: 'stranded-barge',
    bank: [P.leaf[1], P.mud[2], P.mud[1], P.mud[0]],
    minimap: onMap({ open: P.leaf[4], flowers: P.linen[3], wall: P.leaf[0], ruin: P.gold[2], landmark: P.russet[1], high: P.grass[4], edge: P.earth[0] }),
  },
  garden: {
    ground: { ...SHARED, open: 'ground-lawn', wall: 'cliff-hedge' },
    walls: 'cliffs',
    ragged: 0.3,
    front: 'cliff-city',
    loose: ['topiary', 'urn', 'clipped-ball', 'urn'],
    tops: ['undergrowth', 'thicket'],
    scraps: 'garden-scraps',
    mostly: [0, 3],
    stone: 'statue',
    landmark: 'dry-fountain',
    minimap: onMap({ open: P.leaf[4], flowers: P.plum[3], wall: P.pine[1], ruin: P.linen[3], landmark: P.gem[2], high: P.grass[4], edge: P.stone[0] }),
  },
  ember: {
    ground: { ...SHARED, open: 'ground-ash', wall: 'cliff-ember', path: 'ground-cinders' },
    walls: 'cliffs',
    front: 'cliff-ember',
    loose: ['basalt', 'low-basalt', 'low-basalt'],
    tops: ['low-basalt'],
    scraps: 'ember-scraps',
    landmark: 'old-furnace',
    minimap: onMap({ open: P.ash[3], path: P.russet[1], flowers: P.leaf[4], wall: P.outline[0], ruin: P.stone[3], landmark: P.gold[2], high: P.ash[4], edge: P.leather[0] }),
  },
  frozen: {
    ground: { ...SHARED, open: 'ground-snow', wall: 'cliff-ice' },
    walls: 'cliffs',
    front: 'cliff-ice',
    loose: ['snowy-boulder', 'small-pine', 'ice-spike', 'low-ice-spike', 'small-pine'],
    tops: ['pine', 'small-pine', 'snowy-boulder', 'pine'],
    scraps: 'frozen-scraps',
    landmark: 'frozen-mammoth',
    bank: [P.snow[3], P.snow[2], P.snow[1], P.snow[0]],
    minimap: onMap({ open: P.snow[3], flowers: P.leaf[4], wall: P.steel[0], ruin: P.stone[1], landmark: P.navy[2], high: P.linen[3], edge: P.steel[1] }),
  },
};
