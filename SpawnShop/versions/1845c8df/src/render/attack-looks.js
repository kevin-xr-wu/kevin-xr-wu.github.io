// The pictures of the attacks of your weapons, pets and bosses, drawn at the true size of what each
// one hits so you can see its range. The numbers have to match src/data/weapons.js, pets.js and
// bosses.js, and the drawings have to match the numbers: test/attack-looks.test.js checks both.
//
//   box    in front of the attacker, `reach` long. `sizes` are its widths
//   ring   around a point. `sizes` are its radiuses
//   turn   from the attacker towards any side. `sizes` are how far it reaches. It's drawn in the
//          first 4 of the 16 directions, and the rest are those by a quarter turn
//   trail  along a path, in 16 directions. `sizes` are how far it reaches to each side,
//          and `length` is how much of the path one piece covers
//
// All but a trail have their pictures once for every size in their file. Pets only use their largest:
// the smaller ones are from before subclasses.

const box = (picture, reach, ...sizes) => ({ shape: 'box', picture, reach, sizes });
const ring = (picture, ...sizes) => ({ shape: 'ring', picture, sizes });
const turn = (picture, ...sizes) => ({ shape: 'turn', picture, sizes });
const trail = (picture, size, length) => ({ shape: 'trail', picture, sizes: [size], length });

export const ATTACK_LOOKS = {
  'fox-bite': box('fox-bite-effect', 32, 22),
  'fox-pounce': trail('fox-pounce-effect', 8, 13),
  'fox-tail': ring('fox-tail-effect', 26, 34),
  'owl-feathers': { ...trail('owl-feathers-effect', 4, 11), flies: true }, // at the height of the feather
  'owl-swoop': trail('owl-swoop-effect', 8, 13),
  'owl-screech': ring('owl-screech-effect', 60, 75),
  'tortoise-bash': box('tortoise-bash-effect', 29, 26),
  'tortoise-spin': ring('tortoise-spin-effect', 28, 36),
  'tortoise-stomp': ring('tortoise-stomp-effect', 52),
  'hawk-talons': box('hawk-talons-effect', 32, 24),
  'hawk-dive': trail('hawk-dive-effect', 8, 13),
  'hawk-wings': ring('hawk-wings-effect', 48, 60),
  'bear-swipe': box('bear-swipe-effect', 40, 42, 55),
  'bear-charge': trail('bear-charge-effect', 12, 17),
  'bear-roar': ring('bear-roar-effect', 75, 94),
  'leopard-claws': box('snow-leopard-claws-effect', 37, 28),
  'leopard-leap': ring('snow-leopard-leap-effect', 26),
  'leopard-lash': ring('snow-leopard-lash-effect', 28, 36),

  // Some of these are from the allies you once had.
  'sword-cut': turn('sword-cut-effect', 40, 50),
  'sword-spin': ring('warrior-whirl-effect', 36, 47),
  'spear-thrust': { ...turn('spear-thrust-effect', 72), flies: true }, // at the height of your hand
  'spear-path': { ...trail('archer-piercing-effect', 7, 13), flies: true },
  'arrow-rain': ring('archer-rain-effect', 34, 42),
  'hammer-blow': ring('hammer-blow-effect', 30, 38),
  'hammer-quake': ring('hammer-quake-effect', 72),
  'staff-fire': ring('mage-fireball-effect', 24, 31),
  'staff-meteor': ring('mage-meteor-effect', 48),
};

// Everything else that goes off in flames.
export const FIRE_LOOKS = {
  'small-fire': ring('mage-fireball-effect', 24, 31),
  'large-fire': ring('mage-flare-effect', 44, 55),
};

// What the blows of the bosses leave, by the `look` of the move.
export const BOSS_LOOKS = {
  slam: ring('boss-slam-effect', 40, 54, 66, 78),
  roots: ring('oak-roots-effect', 21),
  stone: ring('broken-ground-effect', 18),
  sand: ring('sand-burst-effect', 20, 44),
  pole: ring('mud-splash-effect', 19, 24),
  mud: ring('mud-splash-effect', 19, 24),
  hands: ring('grave-hands-effect', 15),
  briar: ring('briar-burst-effect', 15),
  bud: ring('rose-burst-effect', 20),
  web: ring('web-burst-effect', 10, 25),
  egg: ring('egg-burst-effect', 15),
  coals: ring('coal-burst-effect', 20),
  water: ring('ice-burst-effect', 17),
};

export const ALL_LOOKS = { ...ATTACK_LOOKS, ...FIRE_LOOKS, ...BOSS_LOOKS };

// How heavy a hit feels. Only the screen knows about this: it changes no rule.
//   hold    seconds that the monster and the attacker freeze when it lands
//   recoil  how far the monster is thrown back, on top of the real push, in game pixels
//   sparks  how many fly off
//   shake   how far the screen moves, for the biggest ones
export const WEIGHTS = {
  slight: { hold: 0, recoil: 1, sparks: 1, shake: 0 },
  light: { hold: 0.04, recoil: 3, sparks: 3, shake: 0 },
  firm: { hold: 0.07, recoil: 6, sparks: 5, shake: 0 },
  heavy: { hold: 0.11, recoil: 10, sparks: 8, shake: 3 },
};

const FEELS = {
  slight: ['wave'],
  light: ['knife', 'spear-thrust', 'arrow-rain', 'fox-bite', 'owl-feathers', 'hawk-talons', 'leopard-claws'],
  heavy: ['hammer-quake', 'staff-meteor', 'tortoise-stomp', 'bear-charge', 'bear-roar'],
};

// Everything else is firm.
const WEIGHT_OF = new Map(Object.entries(FEELS).flatMap(([weight, looks]) => looks.map((look) => [look, WEIGHTS[weight]])));
export const weightOf = (look) => WEIGHT_OF.get(look) ?? WEIGHTS.firm;

// When each picture of all but a trail ends, as a part of its time. The two with the bold
// edge stay longest.
const ENDS = [0.13, 0.39, 0.65, 0.84, 1];
const TRAIL_ENDS = [0.5, 0.8, 1]; // fresh, fading, nearly gone
export const PICTURES = ENDS.length;
export const STAGES = TRAIL_ENDS.length;
export const DIRECTIONS = 16; // clockwise from the right
export const DRAWN_TURNS = DIRECTIONS / 4; // directions that a `turn` has pictures for

export const pictureAt = (age) => ENDS.findIndex((end) => age < end);
export const stageAt = (age) => TRAIL_ENDS.findIndex((end) => age < end);

export function directionOf(dirX, dirY) {
  const turn = Math.round((Math.atan2(dirY, dirX) / (Math.PI * 2)) * DIRECTIONS);
  return (turn + DIRECTIONS) % DIRECTIONS;
}

// Which of the sizes it was drawn in is the closest.
export function closest(sizes, size) {
  const off = sizes.map((one) => Math.abs(one - size));
  return off.indexOf(Math.min(...off));
}
