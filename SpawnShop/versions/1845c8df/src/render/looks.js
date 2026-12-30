// What each floor looks like: the picture for each kind of ground, what stands on
// it, and its colours on the minimap.
//
// `walls` is how the parts you can't walk through are drawn: 'woods' are full of
// trees, and 'cliffs' have a rocky front that you see from the south. `loose` is
// what a small clump of wall can be, or `shore` close to water, and `pieces` is the picture with
// the large things that a clump of exactly 3 by 2 squares can be. `tops` is what grows on the
// cliffs, `scraps` lie on open ground, and `landmark` is the one giant thing you can see from afar. `front`
// is the picture with the front of raised ground at its bottom. `ragged` is how much the edges
// of the ground wander, 1 if it's left out: walls that people built are straighter. `stone` is what
// one ruin on its own looks like, if it isn't a standing stone. `bank` is the edge of the water at
// the back, from the top down. `mostly` is which pictures of `scraps` nearly all of them are, where the
// others would look odd in large numbers. `placed` are the pictures that stand in one spot, with that
// spot in squares: the `at` of a building is the middle of the front of its wall. `forage` is the
// picture with what you gather there.

import { PALETTE as P } from './palette.js';

const SHARED = { path: 'ground-road', paving: 'ground-paving', water: 'ground-water', mud: 'ground-mud', ice: 'ground-ice', lava: 'ground-lava' };
// Where one of these is somewhere else than in its own area, it's a hint at what lies below.
const ON_MAP = { mud: P.mud[1], ice: P.ice[2], lava: P.flame[1], vent: P.flame[2], crystals: P.steel[3], gate: P.gold[1], path: P.earth[4], paving: P.stone[4], water: P.navy[2], stairs: P.linen[3], building: P.leather[2], abyss: P.outline[0] };
// A path between two rooms is a road or a frozen river, and the ground beside it is like any other.
const onMap = (own) => ({ ...ON_MAP, trail: own.path ?? ON_MAP.path, verge: own.open, street: own.paving ?? ON_MAP.paving, river: ON_MAP.ice, ...own });

// Everything that stands in the town. `src/maps/town.txt` has an H under each one.
const home = (frame, at) => ({ picture: 'cottages', frame, at, feetX: 68, feetY: 108 });
const piece = (frame, at, feetX = 23) => ({ picture: 'town-pieces', frame, at, feetX, feetY: 44 });
const lamp = (at) => ({ picture: 'lantern-post', at, feetX: 14, feetY: 44 });
// The people. `moves` are their pictures, one after the other, each with how long it's shown in seconds.
const person = (who, at, breath) => ({ picture: 'townsfolk', at, feetX: 18, feetY: 44, moves: [[who * 2, breath], [who * 2 + 1, breath]] });
const HAMMERS = [[0, 0.5], [1, 0.12], [2, 0.12], [3, 0.3], [4, 0.1], [5, 0.12]];
const TOWN_PLACED = [
  { picture: 'the-abyss', at: [30, 22], feetX: 128, feetY: 88, flat: true },
  { picture: 'explorers-shop', at: [19.5, 14], feetX: 80, feetY: 126 },
  { picture: 'smithy', at: [41, 14], feetX: 88, feetY: 137 },
  { picture: 'blacksmith', at: [37.9, 14.05], feetX: 23, feetY: 55, moves: HAMMERS }, // at the anvil, inside the smithy
  { picture: 'winch', at: [33, 18], feetX: 36, feetY: 61 },
  home(2, [30, 10]),
  home(0, [15, 30]),
  home(1, [46, 30]),
  piece(0, [37, 28]), // the well
  piece(1, [25, 14], 21), // a hay cart
  piece(2, [35, 14], 22), // crates
  piece(3, [36.5, 16]), // a signpost
  piece(4, [30, 28]), // the stone with the names of those who never came back up
  person(0, [39.5, 28], 0.9), // on the way back from the market, at the well
  person(1, [35.5, 19], 0.8), // minds the winch
  person(2, [26.5, 32], 0.6), // plays explorer
  person(3, [32.5, 28], 1.1), // knew someone on the stone
  piece(5, [23.5, 28]), // benches
  piece(5, [39.5, 33]),
  lamp([23.5, 17]),
  lamp([37.5, 19]),
  lamp([21.5, 24]),
  lamp([39.5, 25]),
  lamp([19.5, 33]),
];

export const LOOKS = {
  town: {
    ground: { ...SHARED, open: 'ground-grass', wall: 'ground-undergrowth' },
    walls: 'woods',
    front: 'cliff-forest',
    trees: ['oak', 'oak-tall'],
    rock: 'boulder',
    loose: ['undergrowth'],
    landmark: 'great-stump',
    placed: TOWN_PLACED,
    minimap: onMap({ open: P.grass[4], flowers: P.plum[3], wall: P.leaf[2], ruin: P.stone[1], landmark: P.earth[1], high: P.leaf[4], edge: P.earth[0] }),
  },
  forest: {
    ground: { ...SHARED, open: 'ground-grass', wall: 'ground-undergrowth' },
    walls: 'woods',
    front: 'cliff-forest',
    trees: ['oak', 'oak-tall'],
    rock: 'boulder',
    loose: ['boulder', 'undergrowth'],
    landmark: 'great-stump',
    forage: 'forest-forage',
    minimap: onMap({ open: P.grass[4], flowers: P.plum[3], wall: P.leaf[2], ruin: P.stone[1], landmark: P.earth[1], high: P.leaf[4], edge: P.earth[0] }),
  },
  desert: {
    ground: { ...SHARED, open: 'ground-sand', wall: 'cliff-desert' },
    walls: 'cliffs',
    front: 'cliff-desert',
    loose: ['cactus', 'sandstone-boulder', 'prickly-pear', 'cactus', 'dry-bush'],
    shore: ['palm', 'young-palm', 'palm'],
    pieces: 'desert-pieces',
    tops: ['sandstone-boulder', 'dry-bush', 'cactus'],
    scraps: 'desert-scraps',
    landmark: 'giant-skeleton',
    forage: 'desert-forage',
    minimap: onMap({ open: P.linen[2], flowers: P.leaf[4], wall: P.earth[2], ruin: P.linen[0], landmark: P.linen[3], high: P.linen[3], edge: P.earth[0], stairs: P.stone[4] }),
  },
  caves: {
    ground: { ...SHARED, open: 'ground-cave', wall: 'cliff-cave' },
    walls: 'cliffs',
    front: 'cliff-cave',
    loose: ['stalagmite', 'low-stalagmite', 'low-stalagmite'],
    tops: ['low-stalagmite', 'boulder'],
    scraps: 'cave-scraps',
    pieces: 'caves-pieces',
    landmark: 'giant-geode',
    forage: 'cave-forage',
    minimap: onMap({ open: P.stone[2], flowers: P.leaf[4], wall: P.stone[0], ruin: P.stone[1], landmark: P.gem[2], high: P.stone[3], edge: P.outline[0] }),
  },
  city: {
    ground: { ...SHARED, open: 'ground-city', wall: 'cliff-city' },
    walls: 'cliffs',
    ragged: 0.3,
    front: 'cliff-city',
    loose: ['column', 'fallen-column', 'column', 'column'],
    tops: ['fallen-column', 'boulder', 'dry-bush'],
    pieces: 'city-pieces',
    scraps: 'city-scraps',
    landmark: 'fallen-king',
    forage: 'city-forage',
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
    forage: 'mountain-forage',
    minimap: onMap({ open: P.stone[3], flowers: P.leaf[4], wall: P.steel[1], ruin: P.stone[1], landmark: P.navy[2], high: P.stone[4], edge: P.stone[0] }),
  },
  marsh: {
    ground: { ...SHARED, open: 'ground-marsh', wall: 'ground-undergrowth', water: 'ground-bog' },
    walls: 'woods',
    front: 'cliff-forest',
    trees: ['willow', 'dead-tree'],
    rock: 'boulder',
    loose: ['cattails', 'reeds', 'boulder', 'cattails', 'undergrowth'],
    pieces: 'marsh-pieces',
    scraps: 'marsh-scraps',
    stone: 'lantern-post',
    landmark: 'stranded-barge',
    forage: 'marsh-forage',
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
    pieces: 'garden-pieces',
    scraps: 'garden-scraps',
    mostly: [0, 3],
    stone: 'statue',
    landmark: 'dry-fountain',
    forage: 'garden-forage',
    minimap: onMap({ open: P.leaf[4], flowers: P.plum[3], wall: P.pine[1], ruin: P.linen[3], landmark: P.gem[2], high: P.grass[4], edge: P.stone[0] }),
  },
  ember: {
    ground: { ...SHARED, open: 'ground-ash', wall: 'cliff-ember', path: 'ground-cinders' },
    walls: 'cliffs',
    front: 'cliff-ember',
    loose: ['basalt', 'low-basalt', 'low-basalt'],
    tops: ['low-basalt'],
    scraps: 'ember-scraps',
    pieces: 'ember-pieces',
    landmark: 'old-furnace',
    forage: 'ember-forage',
    minimap: onMap({ open: P.ash[3], path: P.russet[1], flowers: P.leaf[4], wall: P.outline[0], ruin: P.stone[3], landmark: P.gold[2], high: P.ash[4], edge: P.leather[0] }),
  },
  frozen: {
    ground: { ...SHARED, open: 'ground-snow', wall: 'cliff-ice', path: 'ground-rock' },
    walls: 'cliffs',
    front: 'cliff-ice',
    loose: ['snowy-boulder', 'small-pine', 'ice-spike', 'low-ice-spike', 'small-pine'],
    tops: ['pine', 'small-pine', 'snowy-boulder', 'pine'],
    pieces: 'frozen-pieces',
    scraps: 'frozen-scraps',
    landmark: 'frozen-mammoth',
    forage: 'frozen-forage',
    bank: [P.snow[3], P.snow[2], P.snow[1], P.snow[0]],
    minimap: onMap({ open: P.snow[3], path: P.stone[2], flowers: P.leaf[4], wall: P.steel[0], ruin: P.stone[1], landmark: P.navy[2], high: P.linen[3], edge: P.steel[1] }),
  },
};
