// The hero in what they wear. The hero is drawn in three layers (legs, body and arm), and helmets,
// armor and weapons are pictures of their own that go in between. Everything takes the colours of
// the floor it was last improved with: its metal, and the hide of what lives there.
//
// Pictures are { width, height, pixels } here, one number for each pixel. (x, y) in the hero's own
// picture is (x + ROOM.left, y + ROOM.top) in what comes out.

import { levelIn } from '../data/gear.js';
import { cutFrames, pixelColor, quarterTurn, readPixels } from './art.js';
import { PALETTE as P } from './palette.js';
import { HERO, picturesIn } from './poses.js';

export const ROOM = { left: 52, top: 22, width: 108, height: 78 };
const STEPS = 9; // standing and 8 steps, for each way to hold the arm

const colors = (...hex) => hex.map((color) => pixelColor(color));
const STEEL = colors(...P.steel);
const LEATHER = colors(...P.leather);
const WOOD = colors(...P.earth);
const SKIN = new Set(colors(...P.skin));
const SHADOW = pixelColor(P.grass[0]);

// The colours of each floor's metal, or whatever is as hard, and of its hides, from dark to light.
const { russet, steel, gold, stone, snow, pine, leaf, gem, outline, ash, flame, ice, navy, leather, linen, bog, mauve, earth } = P;
const MATERIALS = {
  Forest: { metal: colors(russet[0], russet[1], russet[3], russet[4]), hide: colors(leather[1], leather[2], leather[3], earth[4]) }, // lighter than your own
  Desert: { metal: STEEL, hide: colors(...linen) },
  'Sunken marsh': { metal: colors(...gold), hide: colors(bog[0], bog[2], leaf[2], leaf[4]) },
  'Buried city': { metal: colors(stone[0], stone[2], stone[4], snow[3]), hide: colors(...mauve.slice(1)) },
  'Walled garden': { metal: colors(pine[0], pine[2], pine[3], leaf[4]), hide: colors(outline[0], ...mauve.slice(0, 3)) },
  'Crystal caves': { metal: colors(...gem), hide: colors(stone[0], stone[1], stone[2], stone[4]) },
  'Ember depths': { metal: colors(outline[0], ash[1], ash[3], flame[2]), hide: colors(russet[0], ...flame.slice(0, 3)) },
  'Frozen lake': { metal: colors(ice[0], ice[1], ice[2], snow[3]), hide: colors(...snow) },
  Mountain: { metal: colors(navy[0], navy[2], ice[2], gold[3]), hide: colors(earth[1], earth[3], earth[4], linen[3]) },
};
const OF_METAL = ['gauntlets', 'greaves']; // what covers leather with metal

// Which picture of the arm and of the weapon goes with each way to hold the arm: carrying it,
// winding up, letting go, following through, and reaching for the next knife.
const { carry, windUp, release, follow, reach } = HERO;
const [HELD, BACK, OUT, AFTER] = [0, 1, 2, 3];
const STANCES = {
  usual: [[carry, HELD], [windUp, BACK], [release, OUT], [follow, AFTER], [carry, HELD]],
  spear: [[carry, HELD], [reach, BACK], [release, OUT], [follow, AFTER], [carry, HELD]],
  bow: [[carry, HELD], [release, BACK], [release, OUT], [release, AFTER], [carry, HELD]], // out in front while the string is drawn
};
export const HELD_WEAPONS = ['knives', 'sword', 'spear', 'bow', 'hammer', 'staff']; // in the order of hero-weapons.png
export const HELD_PICTURES = 4; // of each
const GRIP = { x: 50, y: 32 }; // where the hand is in them

export const WORN = ['hood', 'helm', 'crown', 'coat', 'plate', 'sentinel']; // in the order of hero-gear.png
const WORN_AT = { x: -4, y: -12 }; // from the hero's picture to theirs
const HAT = 12; // the last row of the hero's own hat, which a helmet takes the place of

// How far the head and the chest are from where they are when the hero stands still.
const BOB = [0, 0, 1, 0, -1, 0, 1, 0, -1];
const headIn = (i) => (i === HERO.hurt ? [3, 0] : i === HERO.knees ? [1, 8] : [i % STEPS === 0 ? 0 : -1, BOB[i % STEPS]]);
const chestIn = (i) => (i === HERO.hurt ? [1, 0] : i === HERO.knees ? [0, 6] : [0, BOB[i % STEPS]]);

// Lying down, everything on you is a quarter turn round: (x, y) is at (42 - y, 13 + x). Only your
// own hat has rolled off, and lies here.
const LYING = { x: 42, y: 13 };
const isRolledHat = (x, y) => (x >= 24 && y >= 36) || (x >= 20 && y >= 41);

// What `worn` looks like: a new one of these for everything that changes it.
export const outfitKey = (worn) => Object.values(worn).map((piece) => (piece ? `${piece.id} ${piece.level}` : '')).join();

// Gives dressHero the pictures from Pixelwright.
export function createDresser(art) {
  const framesOf = (name, count) => cutFrames(art[name], count).map(readPixels);
  const layer = (name) => framesOf(name, picturesIn('hero'));
  const sheets = {
    hero: layer('hero'), legs: layer('hero-legs'), body: layer('hero-body'), arm: layer('hero-arm'),
    weapons: framesOf('hero-weapons', HELD_WEAPONS.length * HELD_PICTURES),
    gear: framesOf('hero-gear', WORN.length),
  };
  return (worn) => dressHero(sheets, worn);
}

// `worn` is what is in each slot of data/gear.js, as { id, level } or null. `sheets` has the frames
// of hero, hero-legs, hero-body, hero-arm, hero-weapons and hero-gear. Gives the same 48 pictures as
// hero.png, with more room around them.
export function dressHero({ hero, legs, body, arm, weapons, gear }, { weapon, helmet = null, armor = null, gloves = null, shoes = null }) {
  const boots = legs.map((picture) => recolor(picture, LEATHER, coverOf(shoes)));
  const arms = arm.map((picture) => recolor(weapon.id === 'knives' ? dyeWeapon(picture, weapon) : withoutKnife(picture), LEATHER, coverOf(gloves)));
  const first = HELD_WEAPONS.indexOf(weapon.id) * HELD_PICTURES;
  const held = weapons.slice(first, first + HELD_PICTURES).map((picture) => dyeWeapon(picture, weapon));
  const onHead = helmet && dye(gear[WORN.indexOf(helmet.id)], helmet);
  const onChest = armor && dye(gear[WORN.indexOf(armor.id)], armor);
  const stance = STANCES[weapon.id] ?? STANCES.usual;

  return hero.map((drawn, i) => {
    const out = { width: ROOM.width, height: ROOM.height, pixels: new Uint32Array(ROOM.width * ROOM.height) };
    const put = (picture, x = 0, y = 0) => blit(out, picture, x + ROOM.left, y + ROOM.top);
    const lies = i === HERO.lying;
    const hands = i < HERO.hurt && weapon.id !== 'knives' ? stance[Math.floor(i / STEPS)] : null; // the knives are in the hero's own arm
    const [armAt, pose] = hands ? [hands[0] + (i % STEPS), hands[1]] : [i, OUT];

    put(keep(lies && helmet ? hero[HERO.knees] : drawn, (pixel) => pixel === SHADOW)); // the rolled hat lies on a part of it
    put(boots[i]);
    put(helmet ? keep(body[i], (pixel, x, y) => (lies ? !isRolledHat(x, y) : y > HAT + headIn(i)[1])) : body[i]);
    for (const [picture, [x, y]] of [[onChest, chestIn(i)], [onHead, headIn(i)]]) {
      if (!picture) continue;
      if (lies) put(quarterTurn(picture), LYING.x - WORN_AT.y - picture.height + 1, LYING.y + WORN_AT.x);
      else put(picture, WORN_AT.x + x, WORN_AT.y + y);
    }
    if (weapon.id !== 'knives' && i <= HERO.hurt) {
      const { x, y } = handIn(arm[armAt]);
      put(held[pose], x - GRIP.x, y - GRIP.y);
    }
    put(arms[armAt]);
    return out;
  });
}

const materialsOf = (piece) => MATERIALS[levelIn(piece).floor];

// What it's made of in the colours of its floor. A piece with no floor stays as it was drawn.
export function dye(picture, piece) {
  const made = materialsOf(piece);
  return made ? recolor(recolor(picture, LEATHER, made.hide), STEEL, made.metal) : picture;
}

// Of a weapon only the blade changes, or all the wood of a bow.
export function dyeWeapon(picture, weapon) {
  const metal = materialsOf(weapon)?.metal;
  if (!metal) return picture;
  return weapon.id === 'bow' ? recolor(picture, WOOD, [...metal, metal.at(-1)]) : recolor(picture, STEEL, metal);
}

const coverOf = (piece) => piece && materialsOf(piece)?.[OF_METAL.includes(piece.id) ? 'metal' : 'hide'];

// `to` can be missing, to leave it as it is.
function recolor(picture, from, to) {
  if (!to) return picture;
  const next = new Map(from.map((color, i) => [color, to[i]]));
  return { ...picture, pixels: picture.pixels.map((pixel) => next.get(pixel) ?? pixel) };
}

const keep = (picture, stays) => ({
  ...picture,
  pixels: picture.pixels.map((pixel, i) => (stays(pixel, i % picture.width, Math.floor(i / picture.width)) ? pixel : 0)),
});

const withoutKnife = (picture) => keep(picture, (pixel) => !STEEL.includes(pixel));

function edgesOf({ width, pixels }, counts = (pixel) => pixel !== 0) {
  const edges = { left: Infinity, right: 0, top: Infinity, bottom: 0 };
  pixels.forEach((pixel, i) => {
    if (!counts(pixel)) return;
    const [x, y] = [i % width, Math.floor(i / width)];
    edges.left = Math.min(edges.left, x);
    edges.right = Math.max(edges.right, x);
    edges.top = Math.min(edges.top, y);
    edges.bottom = Math.max(edges.bottom, y);
  });
  return edges;
}

// The middle of the hand, which is all the skin there is on an arm.
function handIn(arm) {
  const { left, right, top, bottom } = edgesOf(arm, (pixel) => SKIN.has(pixel));
  return { x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2) };
}

function blit(out, { width, height, pixels }, left, top) {
  for (let y = Math.max(0, -top); y < Math.min(height, out.height - top); y++) {
    for (let x = Math.max(0, -left); x < Math.min(width, out.width - left); x++) {
      const pixel = pixels[y * width + x];
      if (pixel !== 0) out.pixels[(y + top) * out.width + x + left] = pixel;
    }
  }
}
