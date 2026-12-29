// Gets the pictures ready to draw: both ways round, white for a hit, and bigger
// with a crown for elites.

import { createCanvas, cutFrames, pixelColor, readPixels, trim, writePixels } from './art.js';
import { ALL_LOOKS, DIRECTIONS, PICTURES, STAGES, closest, directionOf, pictureAt, stageAt } from './attack-looks.js';
import { enlarge } from './enlarge.js';
import { PALETTE as P } from './palette.js';
import { paceOf, picturesIn, walkingPicture } from './poses.js';

const DRAWN_SHADOW = pixelColor(P.grass[0]);
const SHADOW = pixelColor(P.outline[0], 0.45); // see-through, to suit any floor
const WHITE = pixelColor(P.linen[3]);

export function createSprites(art) {
  const framesOf = (name) => figureFrames(art[name], picturesIn(name));
  // Where the feet are, and the middle of the top of the head for a crown. A head that goes up
  // and down a lot has a spot for each picture. `strike` has the same for its attack.
  const monster = (name, feetX, feetY, head, strike) => {
    const walk = framesOf(name);
    const attack = framesOf(`${name}-attack`);
    const spotIn = (i) => (Array.isArray(head[0]) ? head[i] : head);
    const plain = createFigure(walk, feetX, feetY, paceOf(name));
    const elite = createElite(walk, feetX, feetY, spotIn, art.crown, paceOf(name));
    return {
      plain: { ...plain, lying: lyingDown(plain), attack: createFigure(attack, strike.feetX, strike.feetY) },
      elite: {
        ...elite,
        lying: lyingDown(elite),
        attack: createElite(attack, strike.feetX, strike.feetY, (i) => strike.heads[i], art.crown),
      },
    };
  };
  // There's no larger kind of a boss: it's `huge` already.
  const boss = (name, feetX, feetY, strike) => {
    const plain = createFigure(framesOf(name), feetX, feetY, paceOf(name));
    const attack = createFigure(framesOf(`${name}-attack`), strike.feetX, strike.feetY);
    return { plain: { ...plain, huge: true, lying: lyingDown(plain), attack: { ...attack, huge: true } } };
  };
  const flying = ({ plain, elite }) => ({ plain: { ...plain, flies: true }, elite: { ...elite, flies: true } });
  // Where its eyes are in its picture, for when they're all you see of it.
  const withEyes = ({ plain, elite }, feetX, feetY, eyes) => {
    const fromFeet = (size) => eyes.map(([x, y]) => ({ x: (x - feetX) * size, y: (y - feetY) * size }));
    return { plain: { ...plain, eyes: fromFeet(1) }, elite: { ...elite, eyes: fromFeet(1.5) } };
  };
  // Its attack is a sheet of its own, with more room around it.
  const companion = (name, feetX, feetY, attackX, attackY) => ({
    ...createFigure(framesOf(name), feetX, feetY, paceOf(name)),
    attack: createFigure(framesOf(`${name}-attack`), attackX, attackY),
  });
  const prop = (picture, feetX, feetY) => {
    const { left, top, trimmed } = trim([picture]);
    return { image: trimmed[0], feetX: feetX - left, feetY: feetY - top };
  };
  const richChest = cutFrames(art['rich-chest'], 2);
  const gate = cutFrames(art['city-gate'], 2);
  const lever = cutFrames(art.lever, 2);
  const pickup = (sheet) => {
    const [small, large] = cutFrames(sheet, 2);
    return { small: prop(small, 8, 12), large: prop(large, 8, 15) };
  };
  const thrown = Object.fromEntries(
    ['knife', 'feather', 'arrow', 'fireball', 'crystal'].map((name) => [name, cutFrames(art[`thrown-${name}`], DIRECTIONS)]),
  );
  return {
    hero: createFigure(framesOf('hero'), 18, 43, paceOf('hero')),
    monsters: {
      goblin: monster('goblin', 16, 39, [18, 12], { feetX: 40, feetY: 45, heads: [[45, 18], [34, 20], [36, 19]] }),
      wolf: monster('wolf', 21, 27, [11, 5], { feetX: 35, feetY: 33, heads: [[29, 14], [16, 9], [20, 12]] }),
      myconid: monster('myconid', 15, 36, [15, 5], { feetX: 31, feetY: 43, heads: [[36, 12], [16, 17], [25, 14]] }),
      scorpion: monster('scorpion', 24, 32, [16, 15], { feetX: 40, feetY: 41, heads: [[34, 24], [28, 24], [30, 24]] }),
      cobra: monster('cobra', 21, 38, [15, 2], { feetX: 39, feetY: 47, heads: [[40, 13], [18, 15], [27, 13]] }),
      mummy: monster('mummy', 18, 42, [17, 3], { feetX: 35, feetY: 50, heads: [[37, 11], [25, 13], [30, 12]] }),
      bat: flying(monster('bat', 24, 39, [8, 8, 9, 10, 9, 8, 7, 7, 8].map((y) => [17, y]), {
        feetX: 38, feetY: 47, heads: [[35, 13], [23, 21], [28, 18]],
      })),
      goat: monster('mountain-goat', 24, 36, [12, 5], { feetX: 38, feetY: 44, heads: [[29, 10], [15, 19], [21, 16]] }),
      golem: monster('rock-golem', 24, 45, [19, 6], { feetX: 39, feetY: 58, heads: [[37, 19], [29, 20], [32, 19]] }),
      kobold: withEyes(monster('kobold', 20, 40, [18, 4], {
        feetX: 44, feetY: 55, heads: [[45, 19], [37, 21], [40, 19]],
      }), 20, 40, [[12, 14], [18, 14]]),
      spider: withEyes(monster('cave-spider', 22, 28, [16, 13], {
        feetX: 36, feetY: 37, heads: [[33, 20], [22, 22], [26, 21]],
      }), 22, 28, [[10, 16], [14, 16], [12, 13]]),
      beetle: withEyes(monster('crystal-beetle', 28, 44, [9, 29], {
        feetX: 46, feetY: 50, heads: [[33, 37], [14, 34], [22, 35]],
      }), 28, 44, [[5, 33], [10, 33]]),
      guard: monster('bone-guard', 18, 42, [18, 2], { feetX: 44, feetY: 47, heads: [[46, 7], [38, 8], [42, 7]] }),
      wraith: flying(monster('wraith', 21, 42, [3, 3, 4, 4, 4, 3, 2, 2, 2].map((y) => [17, y]), {
        feetX: 41, feetY: 49, heads: [[40, 8], [28, 12], [33, 11]],
      })),
      gargoyle: monster('gargoyle', 24, 45, [16, 6], { feetX: 42, feetY: 54, heads: [[38, 12], [26, 17], [31, 16]] }),
      toad: monster('toad', 22, 31, [15, 6], { feetX: 42, feetY: 39, heads: [[40, 16], [22, 11], [32, 14]] }),
      dragonfly: flying(monster('dragonfly', 23, 36, [15, 16, 15, 14, 14, 14, 15, 16, 16].map((y) => [13, y]), {
        feetX: 39, feetY: 43, heads: [[34, 19], [20, 27], [27, 23]],
      })),
      troll: monster('troll', 26, 46, [13, 13], { feetX: 46, feetY: 58, heads: [[37, 24], [25, 30], [30, 26]] }),
      scarecrow: monster('scarecrow', 23, 48, [22, 3], { feetX: 45, feetY: 57, heads: [[48, 10], [35, 14], [41, 11]] }),
      crow: flying(monster('crow', 24, 42, [13, 15, 14, 12, 11, 12, 13, 14, 15].map((y) => [16, y]), {
        feetX: 40, feetY: 51, heads: [[39, 17], [21, 32], [29, 24]],
      })),
      snail: monster('snail', 29, 40, [32, 4], { feetX: 51, feetY: 46, heads: [[56, 10], [51, 10], [54, 10]] }),
      imp: monster('imp', 20, 39, [18, 10], { feetX: 37, feetY: 46, heads: [[40, 18], [25, 15], [33, 17]] }),
      salamander: monster('salamander', 26, 29, [9, 15], { feetX: 43, feetY: 35, heads: [[33, 22], [17, 19], [24, 21]] }),
      crab: monster('crab', 32, 42, [21, 22], { feetX: 56, feetY: 50, heads: [[49, 30], [37, 31], [43, 30]] }),
      draugr: monster('draugr', 22, 47, [21, 5], { feetX: 44, feetY: 57, heads: [[47, 15], [35, 17], [40, 16]] }),
      hare: monster('hare', 25, 41, [[14, 16], [11, 20], [12, 18], [13, 15], [15, 14], [15, 15], [13, 16], [12, 16], [11, 18]], {
        feetX: 41, feetY: 47, heads: [[35, 23], [17, 22], [28, 22]],
      }),
      walrus: monster('walrus', 31, 44, [15, 12], { feetX: 49, feetY: 55, heads: [[37, 16], [24, 27], [31, 22]] }),
      'hollow-oak': boss('hollow-oak', 52, 101, { feetX: 76, feetY: 115 }),
      'pale-stag': boss('pale-stag', 52, 103, { feetX: 82, feetY: 117 }),
      'last-sentinel': boss('last-sentinel', 64, 91, { feetX: 96, feetY: 121 }),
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
      guardian: companion('guardian', 18, 43, 46, 55),
      berserker: companion('berserker', 18, 43, 48, 65),
      sniper: companion('sniper', 18, 43, 30, 51),
      ranger: companion('ranger', 18, 43, 30, 51),
      pyromancer: companion('pyromancer', 18, 43, 34, 55),
      warder: companion('warder', 18, 43, 34, 55),
    },
    wildMark: createMark(),
    levelUp: createArrow(),
    pickups: { gem: pickup(art.gems), coin: pickup(art.coins) },
    ladder: prop(art.ladder, 20, 28),
    gate: { shut: prop(gate[0], 32, 46), open: prop(gate[1], 32, 46) },
    lever: { waiting: prop(lever[0], 14, 27), pulled: prop(lever[1], 14, 27) },
    chest: { shut: prop(art.chest, 16, 18), open: prop(art['chest-open'], 16, 18) },
    richChest: { shut: prop(richChest[0], 16, 18), open: prop(richChest[1], 16, 18) },
    thrown: {
      ...thrown,
      largeKnife: thrown.knife.map((knife) => writePixels(enlarge(readPixels(knife)))),
      shard: inEveryDirection(8, ({ cos, sin, dot }) => {
        for (let i = -2; i <= 2; i++) dot(cos * i, sin * i, P.linen[3]);
      }),
    },
    pointers: { chest: createPointers(P.gold[2], P.gold[3]), pet: createPointers(P.linen[2], P.linen[3]), ladder: createPointers(P.gem[2], P.gem[3]) },
    attacks: Object.fromEntries(Object.entries(ALL_LOOKS).map(([id, look]) => [id, createAttack(look, art[look.picture])])),
    burst: bySize(createBurst),
    digits: {
      hit: createDigits(P.linen[3]),
      hurt: createDigits(P.red[3]),
      heal: createDigits(P.gem[2]),
    },
  };
}

function figureFrames(sheet, count) {
  return cutFrames(sheet, count).map((frame) => {
    const picture = readPixels(frame);
    picture.pixels.forEach((pixel, i) => {
      if (pixel === DRAWN_SHADOW) picture.pixels[i] = SHADOW;
    });
    return writePixels(picture);
  });
}

// A figure faces left in its pictures. (feetX, feetY) is the point on the ground. Only a walk
// has a `pace`.
function createFigure(pictures, feetX, feetY, pace) {
  const { left, top, trimmed } = trim(pictures);
  const views = trimmed.map((picture) => {
    const right = mirrored(picture);
    return { left: picture, right, leftFlash: whitened(picture), rightFlash: whitened(right) };
  });
  return { views, pace, feetX: feetX - left, feetY: feetY - top };
}

// Which view shows a figure that has walked this far, in game pixels.
export const viewAt = (figure, walked) => figure.views[walkingPicture(figure.pace, walked)];

function createElite(pictures, feetX, feetY, headIn, crown, pace) {
  const grow = (length) => Math.round(length * 1.5);
  const highest = Math.min(...pictures.map((_, i) => headIn(i)[1]));
  const lift = Math.max(0, crown.height - grow(highest)); // room above for the crown
  const bigger = pictures.map((picture, i) => {
    const [headX, headY] = headIn(i);
    const body = writePixels(enlarge(readPixels(picture)));
    const canvas = createCanvas(body.width, body.height + lift);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(body, 0, lift);
    ctx.drawImage(crown, grow(headX) - crown.width / 2, lift + grow(headY) - crown.height + 4);
    return canvas;
  });
  return createFigure(bigger, grow(feetX), grow(feetY) + lift, pace);
}

function mirrored(image) {
  const canvas = createCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d');
  ctx.translate(image.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(image, 0, 0);
  return canvas;
}

// A monster that has fallen, for each way it can face: its first picture without its shadow,
// a quarter turn round, or with its legs in the air if it's one that is wider than tall.
function lyingDown({ views: [{ left, right }] }) {
  const wide = left.width > left.height;
  const turned = (image, way) => {
    const picture = readPixels(image);
    picture.pixels.forEach((pixel, i) => {
      if (pixel >>> 24 < 255) picture.pixels[i] = 0;
    });
    const canvas = wide ? createCanvas(image.width, image.height) : createCanvas(image.height, image.width);
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (wide) ctx.scale(1, -1);
    else ctx.rotate((way * Math.PI) / 2);
    ctx.drawImage(writePixels(picture), -image.width / 2, -image.height / 2);
    return trim([canvas]).trimmed[0];
  };
  return { left: turned(left, 1), right: turned(right, -1) };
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

// The edge of a blow, as a dotted ring on the ground.
function createBurst(radius) {
  const canvas = createCanvas(radius * 2 + 4, radius * 2 + 4);
  const ctx = canvas.getContext('2d');
  const dots = Math.round(radius * 1.6);
  for (let i = 0; i < dots; i++) {
    const angle = (i / dots) * Math.PI * 2;
    ctx.fillStyle = i % 3 ? P.linen[3] : P.gold[3];
    ctx.fillRect(Math.round(radius + 1 + Math.cos(angle) * radius), Math.round(radius + 1 + Math.sin(angle) * radius), 2, 2);
  }
  return canvas;
}

// Small pictures for things that point somewhere, one for each direction. `draw` puts dots
// around the middle, and every dot gets a dark edge.
function inEveryDirection(size, draw) {
  return Array.from({ length: DIRECTIONS }, (_, i) => {
    const angle = (i / DIRECTIONS) * Math.PI * 2;
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const dots = [];
    const dot = (x, y, color) => dots.push([Math.round(size / 2 - 0.5 + x), Math.round(size / 2 - 0.5 + y), color]);
    draw({ cos: Math.cos(angle), sin: Math.sin(angle), dot });
    ctx.fillStyle = P.outline[0];
    for (const [x, y] of dots) ctx.fillRect(x - 1, y - 1, 3, 3);
    for (const [x, y, color] of dots) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
    return canvas;
  });
}

// An arrowhead with a notch at the back: `fill` inside with a lighter tip.
function createPointers(fill, tip) {
  return inEveryDirection(21, ({ cos, sin, dot }) => {
    for (let along = -6; along <= 7; along += 0.5) {
      const half = (7 - along) * 0.4;
      const notch = (along + 6) * 1.3;
      for (let aside = -half; aside <= half; aside += 0.5) {
        if (half - Math.abs(aside) > notch) continue;
        dot(cos * along - sin * aside, sin * along + cos * aside, along > 2 ? tip : fill);
      }
    }
  });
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
