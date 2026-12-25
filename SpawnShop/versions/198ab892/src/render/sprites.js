// Gets the pictures ready to draw: both ways round, white for a hit, and bigger
// with a crown for elites.

import { createCanvas, cutFrames, pixelColor, readPixels, trim, writePixels } from './art.js';
import { ATTACK_LOOKS, DIRECTIONS, PICTURES, STAGES, closest, directionOf, pictureAt, stageAt } from './attack-looks.js';
import { enlarge } from './enlarge.js';
import { PALETTE as P } from './palette.js';

const DRAWN_SHADOW = pixelColor(P.grass[0]);
const SHADOW = pixelColor(P.outline[0], 0.45); // see-through, to suit any floor
const WHITE = pixelColor(P.linen[3]);
const STRIDE = [0, 1, 0, 2]; // standing, one foot up, standing, the other foot up

export function createSprites(art) {
  // Where the feet are, and the middle of the top of the head for a crown.
  const monster = (name, feetX, feetY, head) => {
    const frames = figureFrames(art[name]);
    return { plain: createFigure(frames, feetX, feetY), elite: createElite(frames, feetX, feetY, head, art.crown) };
  };
  // Its attack is a sheet of its own, with more room around it.
  const companion = (name, feetX, feetY, attackX, attackY) => ({
    ...createFigure(figureFrames(art[name]), feetX, feetY),
    attack: createFigure(figureFrames(art[`${name}-attack`]), attackX, attackY),
  });
  const prop = (picture, feetX, feetY) => {
    const { left, top, trimmed } = trim([picture]);
    return { image: trimmed[0], feetX: feetX - left, feetY: feetY - top };
  };
  const pickup = (sheet) => {
    const [small, large] = cutFrames(sheet, 2);
    return { small: prop(small, 8, 12), large: prop(large, 8, 15) };
  };
  return {
    hero: createFigure(figureFrames(art.hero), 18, 43),
    monsters: {
      goblin: monster('goblin', 16, 39, { x: 18, y: 12 }),
      wolf: monster('wolf', 21, 27, { x: 11, y: 5 }),
      myconid: monster('myconid', 15, 36, { x: 15, y: 5 }),
      scorpion: monster('scorpion', 24, 32, { x: 16, y: 15 }),
      cobra: monster('cobra', 21, 38, { x: 15, y: 2 }),
      mummy: monster('mummy', 18, 42, { x: 17, y: 3 }),
      bat: monster('bat', 24, 39, { x: 17, y: 8 }),
      goat: monster('mountain-goat', 24, 36, { x: 12, y: 5 }),
      golem: monster('rock-golem', 24, 45, { x: 19, y: 6 }),
    },
    companions: {
      fox: companion('fox', 24, 28, 38, 36),
      owl: { ...companion('owl', 23, 39, 31, 45), flies: true },
      tortoise: companion('tortoise', 24, 28, 38, 36),
      hawk: { ...companion('hawk', 25, 39, 37, 45), flies: true },
      bear: companion('bear', 31, 35, 43, 49),
      leopard: companion('snow-leopard', 28, 31, 42, 41),
      warrior: companion('warrior', 18, 43, 46, 55),
      archer: companion('archer', 18, 43, 30, 51),
      mage: companion('mage', 18, 43, 34, 55),
    },
    wildMark: createMark(),
    levelUp: createArrow(),
    pickups: { gem: pickup(art.gems), coin: pickup(art.coins) },
    ladder: prop(art.ladder, 20, 28),
    chest: { shut: prop(art.chest, 16, 18), open: prop(art['chest-open'], 16, 18) },
    thrown: Object.fromEntries(['knife', 'feather', 'arrow', 'fireball'].map((name) => [name, cutFrames(art[`thrown-${name}`], 16)])),
    attacks: Object.fromEntries(Object.entries(ATTACK_LOOKS).map(([id, look]) => [id, createAttack(look, art[look.picture])])),
    stones: cutFrames(art['circling-stone'], STONES.length),
    ring: bySize(createRing),
    digits: {
      hit: createDigits(P.linen[3]),
      hurt: createDigits(P.red[3]),
      heal: createDigits(P.gem[2]),
    },
  };
}

function figureFrames(sheet) {
  return cutFrames(sheet, 3).map((frame) => {
    const picture = readPixels(frame);
    picture.pixels.forEach((pixel, i) => {
      if (pixel === DRAWN_SHADOW) picture.pixels[i] = SHADOW;
    });
    return writePixels(picture);
  });
}

// A figure faces left in its pictures. (feetX, feetY) is the point on the ground.
function createFigure(pictures, feetX, feetY) {
  const { left, top, trimmed } = trim(pictures);
  const views = trimmed.map((picture) => {
    const right = mirrored(picture);
    return { left: picture, right, leftFlash: whitened(picture), rightFlash: whitened(right) };
  });
  return { views, feetX: feetX - left, feetY: feetY - top };
}

// Which view shows a figure this many half steps into its walk.
export function viewAt(figure, steps) {
  return figure.views[STRIDE[Math.floor(steps) % STRIDE.length]];
}

function createElite(pictures, feetX, feetY, head, crown) {
  const grow = (length) => Math.round(length * 1.5);
  const lift = Math.max(0, crown.height - grow(head.y)); // room above for the crown
  const bigger = pictures.map((picture) => {
    const body = writePixels(enlarge(readPixels(picture)));
    const canvas = createCanvas(body.width, body.height + lift);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(body, 0, lift);
    ctx.drawImage(crown, grow(head.x) - crown.width / 2, lift + grow(head.y) - crown.height + 4);
    return canvas;
  });
  return createFigure(bigger, grow(feetX), grow(feetY) + lift);
}

function mirrored(image) {
  const canvas = createCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d');
  ctx.translate(image.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(image, 0, 0);
  return canvas;
}

// All white except for the shadow on the ground.
function whitened(image) {
  const picture = readPixels(image);
  picture.pixels.forEach((pixel, i) => {
    if (pixel >>> 24 === 255) picture.pixels[i] = WHITE;
  });
  return writePixels(picture);
}

// The picture for a knife or the like flying this way. They're drawn for 16 directions, so
// they never need turning (which would blur them).
export const knifeFor = (knives, dirX, dirY) => knives[directionOf(dirX, dirY)];

// The pictures of what an attack covers. (feetX, feetY) is the attacker's own feet for a
// box, and the middle of a ring or of a piece of trail.
function createAttack({ shape, sizes }, sheet) {
  const frames = cutFrames(sheet, shape === 'trail' ? DIRECTIONS * STAGES : sizes.length * PICTURES);
  const { width, height } = frames[0];
  const feetY = Math.floor(height / 2);
  // A box is drawn facing left, with the attacker's middle at its right edge.
  if (shape === 'box') return { left: frames, right: frames.map(mirrored), feetX: width, feetY };
  return { left: frames, right: frames, feetX: Math.floor(width / 2), feetY };
}

// The one for an attack of this size, this far into its time.
export function attackView(attack, { sizes }, { size, facing, age }) {
  const frame = closest(sizes, size) * PICTURES + pictureAt(age);
  const { left, right, feetX, feetY } = attack;
  if (facing > 0) return { image: right[frame], feetX: right[frame].width - feetX, feetY };
  return { image: left[frame], feetX, feetY };
}

export function trailView({ left, feetX, feetY }, { dirX, dirY, age }) {
  return { image: left[stageAt(age) * DIRECTIONS + directionOf(dirX, dirY)], feetX, feetY };
}

// The radius of the stone in each picture.
const STONES = [7, 8, 9, 10, 12, 14];

export function stoneFor(stones, radius) {
  return stones[closest(STONES, radius)];
}

// The arrow over a pet you can take.
function createMark() {
  const canvas = createCanvas(13, 8);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = P.outline[0];
  for (let row = 0; row < 7; row++) ctx.fillRect(row, row, 13 - 2 * row, 2);
  ctx.fillStyle = P.linen[3];
  for (let row = 0; row < 4; row++) ctx.fillRect(3 + row, 1 + row, 7 - 2 * row, 1);
  return canvas;
}

// An arrow up, for whoever just went up a level.
function createArrow() {
  const canvas = createCanvas(13, 9);
  const ctx = canvas.getContext('2d');
  const each = (draw) => {
    for (let x = 0; x < 11; x++) draw(1 + x, 1 + Math.abs(5 - x));
  };
  ctx.fillStyle = P.outline[0];
  each((x, y) => ctx.fillRect(x - 1, y - 1, 3, 4));
  ctx.fillStyle = P.gold[2];
  each((x, y) => ctx.fillRect(x, y, 1, 2));
  ctx.fillStyle = P.gold[3];
  each((x, y) => ctx.fillRect(x, y, 1, 1));
  return canvas;
}

// Pictures that depend on a size in game pixels, painted the first time they're
// needed.
function bySize(create) {
  const made = new Map();
  return (size) => {
    const whole = Math.round(size);
    if (!made.has(whole)) made.set(whole, create(whole));
    return made.get(whole);
  };
}

// The ring of fire. It lies on the ground, so it's see-through with a dotted rim.
function createRing(radius) {
  const canvas = createCanvas(radius * 2 + 4, radius * 2 + 4);
  const ctx = canvas.getContext('2d');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = P.red[3];
  for (let y = -radius; y < radius; y++) {
    const half = Math.round(Math.sqrt(radius ** 2 - (y + 0.5) ** 2));
    ctx.fillRect(radius + 2 - half, radius + 2 + y, half * 2, 1);
  }
  ctx.globalAlpha = 0.9;
  const dots = Math.round(radius * 0.9);
  for (let i = 0; i < dots; i++) {
    const angle = (i / dots) * Math.PI * 2;
    const x = Math.round(radius + 1 + Math.cos(angle) * radius);
    const y = Math.round(radius + 1 + Math.sin(angle) * radius);
    ctx.fillStyle = i % 3 ? P.red[3] : P.gold[3];
    ctx.fillRect(x, y, 2, i % 2 ? 2 : 3);
  }
  return canvas;
}

// Digits for damage numbers, three pixels wide and five tall with a dark edge.
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111',
];
const PLUS = '000010111010000';
export const DIGIT = { width: 5, height: 7, step: 4 };

function createDigits(color) {
  const character = (dots) => {
    const canvas = createCanvas(DIGIT.width, DIGIT.height);
    const ctx = canvas.getContext('2d');
    const each = (draw) => [...dots].forEach((dot, i) => dot === '1' && draw(i % 3, Math.floor(i / 3)));
    ctx.fillStyle = P.outline[0];
    each((x, y) => ctx.fillRect(x, y, 3, 3));
    ctx.fillStyle = color;
    each((x, y) => ctx.fillRect(x + 1, y + 1, 1, 1));
    return canvas;
  };
  return { ...DIGITS.map(character), '+': character(PLUS) };
}
