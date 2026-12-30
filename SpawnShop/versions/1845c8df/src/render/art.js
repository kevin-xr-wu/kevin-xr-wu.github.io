// The pictures from Pixelwright. assets/README.md lists them.

import { ALL_LOOKS } from './attack-looks.js';

const PICTURES = [
  'hero', 'hero-legs', 'hero-body', 'hero-arm', 'hero-weapons', 'hero-gear', 'gear-icons', 'crown', 'goblin', 'wolf', 'myconid',
  'scorpion', 'cobra', 'mummy', 'bat', 'mountain-goat', 'rock-golem',
  'kobold', 'cave-spider', 'crystal-beetle',
  'bone-guard', 'wraith', 'gargoyle',
  'toad', 'dragonfly', 'troll', 'scarecrow', 'crow', 'snail',
  'imp', 'salamander', 'crab', 'draugr', 'hare', 'walrus',
  'goblin-attack', 'wolf-attack', 'myconid-attack',
  'scorpion-attack', 'cobra-attack', 'mummy-attack', 'bat-attack', 'mountain-goat-attack', 'rock-golem-attack',
  'kobold-attack', 'cave-spider-attack', 'crystal-beetle-attack',
  'bone-guard-attack', 'wraith-attack', 'gargoyle-attack',
  'toad-attack', 'dragonfly-attack', 'troll-attack', 'scarecrow-attack', 'crow-attack', 'snail-attack',
  'imp-attack', 'salamander-attack', 'crab-attack', 'draugr-attack', 'hare-attack', 'walrus-attack',
  'hollow-oak', 'pale-stag', 'last-sentinel', 'hollow-oak-attack', 'pale-stag-attack', 'last-sentinel-attack',
  'dune-wyrm', 'dune-wyrm-attack', 'sand-wake',
  'drowned-ferryman', 'drowned-ferryman-attack', 'ghost-light', 'thrown-mud', 'mud-puddle',
  'buried-king', 'buried-king-attack', 'thrown-crown',
  'thorn-queen', 'thorn-queen-attack', 'rose-bud', 'thrown-petal', 'brambles',
  'brood-mother', 'brood-mother-attack', 'brood-mother-hanging', 'spider-egg', 'thrown-web', 'web-puddle',
  'cinder-smith', 'cinder-smith-attack', 'cinder-smith-breathing', 'thrown-iron', 'forge-fire', 'hot-coals', 'hot-ground',
  'rime-tusker', 'rime-tusker-attack', 'rime-tusker-breathing', 'thrown-icicle', 'snowball', 'snow-gust', 'ice-hole', 'ice-burst-effect',
  'fox', 'owl', 'tortoise', 'hawk', 'bear', 'snow-leopard',
  'fox-attack', 'owl-attack', 'tortoise-attack', 'hawk-attack', 'bear-attack', 'snow-leopard-attack',
  'thrown-knife', 'thrown-spear', 'thrown-arrow', 'thrown-fireball', 'thrown-wave', 'thrown-feather', 'thrown-crystal', 'thrown-clod',
  'chest', 'chest-open', 'rich-chest', 'ladder', 'coins',
  'oak', 'oak-tall', 'thicket', 'undergrowth', 'boulder', 'sandstone-boulder',
  'cactus', 'palm', 'desert-pieces', 'dry-bush', 'pine', 'snowy-boulder', 'desert-scraps', 'mountain-scraps',
  'explorers-shop', 'smithy', 'the-abyss', 'winch', 'cottages', 'town-pieces', 'rope-home', 'blacksmith', 'townsfolk',
  'ruined-wall', 'great-stump', 'giant-skeleton', 'giant-crystal', 'wild-flowers',
  'ground-grass', 'ground-undergrowth', 'ground-road', 'ground-paving', 'ground-water',
  'ground-sand', 'ground-rock', 'ground-cave', 'cliff-cave', 'cave-scraps', 'caves-pieces', 'stalagmite', 'giant-geode',
  'ground-city', 'cliff-city', 'city-scraps', 'city-pieces', 'broken-column', 'fallen-king', 'city-gate', 'lever',
  'cliff-desert', 'cliff-mountain', 'cliff-forest', 'stairs', 'crystal-shards',
  'ground-marsh', 'ground-mud', 'ground-bog', 'willow', 'dead-tree', 'cattails', 'lantern-post', 'marsh-scraps', 'marsh-pieces', 'stranded-barge',
  'ground-lawn', 'cliff-hedge', 'topiary', 'urn', 'statue', 'garden-scraps', 'garden-pieces', 'dry-fountain',
  'ground-ash', 'ground-cinders', 'ground-lava', 'cliff-ember', 'basalt', 'ember-vent', 'ember-scraps', 'ember-pieces', 'old-furnace',
  'ground-snow', 'ground-ice', 'cliff-ice', 'ice-spike', 'frozen-scraps', 'frozen-pieces', 'frozen-mammoth',
  'forest-forage', 'desert-forage', 'marsh-forage', 'cave-forage', 'city-forage', 'garden-forage', 'ember-forage', 'frozen-forage', 'mountain-forage', 'resources',
  ...Object.values(ALL_LOOKS).map(({ picture }) => picture),
];

export async function loadArt() {
  const loaded = await Promise.all(PICTURES.map(loadPicture));
  return Object.fromEntries(PICTURES.map((name, i) => [name, loaded[i]]));
}

async function loadPicture(name) {
  const response = await fetch(new URL(`../../assets/${name}.png`, import.meta.url));
  if (!response.ok) throw new Error(`Couldn't load the picture "${name}"`);
  return createImageBitmap(await response.blob());
}

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Cuts a sheet of equally wide frames into one canvas each.
export function cutFrames(sheet, count) {
  const width = sheet.width / count;
  return Array.from({ length: count }, (_, i) => {
    const canvas = createCanvas(width, sheet.height);
    canvas.getContext('2d').drawImage(sheet, -i * width, 0);
    return canvas;
  });
}

// A picture's pixels, one number each.
export function readPixels(image) {
  const canvas = createCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  return { width: image.width, height: image.height, pixels: new Uint32Array(data.buffer) };
}

export function writePixels({ width, height, pixels }) {
  const canvas = createCanvas(width, height);
  const image = new ImageData(new Uint8ClampedArray(pixels.buffer), width, height);
  canvas.getContext('2d').putImageData(image, 0, 0);
  return canvas;
}

// A quarter turn clockwise.
export function quarterTurn({ width, height, pixels }) {
  const turned = new Uint32Array(pixels.length);
  pixels.forEach((pixel, i) => {
    turned[(i % width) * height + height - 1 - Math.floor(i / width)] = pixel;
  });
  return { width: height, height: width, pixels: turned };
}

// Cuts off the empty border that all these pictures share, because even empty
// pixels take time to draw. `left` and `top` are how much went.
export function trim(pictures) {
  let [left, top, right, bottom] = [Infinity, Infinity, 0, 0];
  for (const { width, pixels } of pictures.map(readPixels)) {
    pixels.forEach((pixel, i) => {
      if (pixel === 0) return;
      const x = i % width;
      const y = Math.floor(i / width);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    });
  }
  const trimmed = pictures.map((picture) => {
    const canvas = createCanvas(right - left, bottom - top);
    canvas.getContext('2d').drawImage(picture, -left, -top);
    return canvas;
  });
  return { left, top, trimmed };
}

// The number a colour like '#1d1922' has in a picture's pixels.
const number = new Uint32Array(1);
const bytes = new Uint8Array(number.buffer);

export function pixelColor(hex, opacity = 1) {
  for (let i = 0; i < 3; i++) bytes[i] = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  bytes[3] = Math.round(opacity * 255);
  return number[0];
}
