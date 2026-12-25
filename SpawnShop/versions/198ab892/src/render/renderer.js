// Draws one frame. Positions are worked out in game pixels, then rounded to
// screen pixels. That keeps movement smooth and every sprite sharp.

import { PLAYER } from '../data/player.js';
import { LADDER } from '../data/run.js';
import { COMPANION } from '../data/companions.js';
import { PET } from '../data/pets.js';
import { GOLD } from '../data/gold.js';
import { PICKUPS } from '../data/levels.js';
import { cameraEdge } from '../sim/camera.js';
import { companionsOf } from '../sim/companions.js';
import { stoneAt } from '../sim/weapons.js';
import { DIGIT, attackView, createSprites, knifeFor, stoneFor, trailView, viewAt } from './sprites.js';
import { ATTACK_LOOKS } from './attack-looks.js';
import { NUMBER_RISE, PUFF_REACH } from './effects.js';
import { createGround, darkened } from './ground.js';
import { placeScenery } from './scenery.js';
import { cutFrames } from './art.js';
import { LOOKS } from './looks.js';
import { PALETTE as P } from './palette.js';

const FLIGHT_HEIGHT = 14; // knives fly at chest height
const STONE_HEIGHT = 6;
const HURT_FLASH = 0.12;
const SEEN_THROUGH = 0.5; // how much of you shows through a crowd in front
const HOLD_DOTS = 16;
const FLAP = 8; // half steps a second for one that flies, even when it stays in one place
const HP_BAR = { width: 20, above: 5 };
const LEVEL_UP = { time: 0.9, rise: 16, apart: 6 };
const BOLT_HEIGHT = 176;
const BOLT_STEP = 14; // between bends
const SCENERY_FRAMES = { 'ruined-wall': 4, 'wild-flowers': 4, 'desert-scraps': 4, 'mountain-scraps': 4, cactus: 2, pine: 2 };
const HALF_STRIDE = 9; // game pixels a figure moves for each picture of its walk

export function createRenderer(canvas, art) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sprites = createSprites(art);
  let layout = null;
  let ground = null;
  let standing = []; // ruins and the like, drawn among the figures
  let groundMap = null;
  let left = 0;
  let top = 0;

  function resize(next) {
    layout = next;
    canvas.width = layout.deviceWidth;
    canvas.height = layout.deviceHeight;
    canvas.style.width = `${layout.cssWidth}px`;
    canvas.style.height = `${layout.cssHeight}px`;
    ctx.imageSmoothingEnabled = false; // resizing a canvas turns it back on
  }

  // Draws an image with its (feetX, feetY) at a point on the floor.
  function stamp(image, x, y, feetX, feetY) {
    const { scale } = layout;
    const width = image.width * scale;
    const height = image.height * scale;
    const screenX = Math.round(x * scale) - left - feetX * scale;
    const screenY = Math.round(y * scale) - top - feetY * scale;
    if (screenX > layout.deviceWidth || screenY > layout.deviceHeight) return;
    if (screenX + width < 0 || screenY + height < 0) return;
    ctx.drawImage(image, screenX, screenY, width, height);
  }

  const stampProp = ({ image, feetX, feetY }, x, y) => stamp(image, x, y, feetX, feetY);

  // `steps` is how far into its walk it is.
  function stampFigure(sprite, steps, x, y, facing, flash) {
    stampView(sprite, viewAt(sprite, steps), x, y, facing, flash);
  }

  function stampView(sprite, view, x, y, facing, flash) {
    const side = facing > 0 ? 'right' : 'left';
    const image = view[flash ? `${side}Flash` : side];
    stamp(image, x, y, facing > 0 ? image.width - sprite.feetX : sprite.feetX, sprite.feetY);
  }

  function showFloor({ map, floor }) {
    const look = LOOKS[floor.look];
    const cut = new Map(); // each picture's frames, and the same ones in the shade
    const framesOf = (picture, dark) => {
      const key = dark ? `dark ${picture}` : picture;
      if (!cut.has(key)) {
        cut.set(key, dark ? framesOf(picture).map(darkened) : cutFrames(art[picture], SCENERY_FRAMES[picture] ?? 1));
      }
      return cut.get(key);
    };
    const withImage = (prop) => ({ ...prop, image: framesOf(prop.picture, prop.dark)[prop.frame] });
    const scenery = placeScenery(map, look);
    ground = createGround(map, look, art, scenery.flat.map(withImage));
    standing = scenery.standing.map(withImage);
  }

  // `alpha` is how far we are between the last two steps, from 0 to 1.
  function draw(run, alpha, effects) {
    const { map, player } = run;
    const { scale } = layout;
    const between = (from, to) => from + (to - from) * alpha;
    const playerX = between(player.fromX, player.x);
    const playerY = between(player.fromY, player.y);

    if (groundMap !== map) {
      groundMap = map;
      showFloor(run);
    }

    const shake = effects.shakeOffset();
    const edge = (centre, size, whole) => Math.floor(cameraEdge(Math.round(centre * scale), size, whole * scale));
    left = edge(playerX, layout.deviceWidth, map.width) + Math.round(shake.x * scale);
    top = edge(playerY, layout.deviceHeight, map.height) + Math.round(shake.y * scale);

    ctx.fillStyle = P.stone[1];
    ctx.fillRect(0, 0, layout.deviceWidth, layout.deviceHeight);
    ground(ctx, left, top, layout);

    if (run.ladder) drawLadder(run.ladder);
    const ring = run.weapons.find(({ kind }) => kind === 'ring');
    if (ring) {
      const image = sprites.ring(ring.now.area);
      stamp(image, playerX, playerY, image.width / 2, image.height / 2);
    }
    for (const one of run.pickups) {
      const large = one.xp >= PICKUPS.largeGem || one.gold >= GOLD.large;
      stampProp(sprites.pickups[one.kind][large ? 'large' : 'small'], between(one.fromX, one.x), between(one.fromY, one.y));
    }

    // Whoever is further down the screen stands in front.
    const figures = run.monsters.map((monster) => ({
      body: monster,
      x: between(monster.fromX, monster.x),
      y: between(monster.fromY, monster.y),
    }));
    figures.push({ body: player, x: playerX, y: playerY });
    for (const friend of companionsOf(run)) figures.push({ friend, x: between(friend.fromX, friend.x), y: between(friend.fromY, friend.y) });
    for (const wild of run.wild) figures.push({ wild, x: wild.x, y: wild.y });
    for (const chest of run.chests) figures.push({ prop: sprites.chest[chest.open ? 'open' : 'shut'], x: chest.x, y: chest.y });
    for (const prop of standing) figures.push({ prop, x: prop.x, y: prop.y });
    figures.sort((a, b) => a.y - b.y);
    for (const { body, prop, friend, wild, x, y } of figures) {
      if (prop) stampProp(prop, x, y);
      else if (friend) drawFriend(run, friend, x, y);
      else if (wild) drawWild(run, wild, x, y);
      else if (body === player) drawPlayer(run, x, y);
      else drawMonster(run, body, x, y);
    }
    ctx.globalAlpha = SEEN_THROUGH;
    drawPlayer(run, playerX, playerY);
    ctx.globalAlpha = 1;

    const stones = run.weapons.find(({ kind }) => kind === 'stones');
    for (let i = 0; i < (stones?.now.count ?? 0); i++) {
      const angle = between(stones.fromAngle, stones.angle);
      const { x, y } = stoneAt({ x: playerX, y: playerY }, stones.now, angle, i);
      const image = stoneFor(sprites.stones, stones.now.area);
      stamp(image, x, y - STONE_HEIGHT, image.width / 2, image.height / 2);
    }

    for (const projectile of run.projectiles) {
      const image = knifeFor(sprites.thrown[projectile.look], projectile.dirX, projectile.dirY);
      const x = between(projectile.fromX, projectile.x);
      const y = between(projectile.fromY, projectile.y);
      stamp(image, x, y - FLIGHT_HEIGHT, 8, 8);
    }

    drawEffects(effects);
  }

  function drawLadder({ x, y, held }) {
    stampProp(sprites.ladder, x, y);
    drawHold(x, y, held / LADDER.hold);
  }

  // Dots light up around a ladder or a wild pet while you stand there.
  function drawHold(x, y, part) {
    if (part === 0) return;
    const { scale } = layout;
    const lit = part * HOLD_DOTS;
    for (let i = 0; i < HOLD_DOTS; i++) {
      const angle = (i / HOLD_DOTS) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = i < lit ? P.gold[3] : P.outline[0];
      const dotX = Math.round((x + Math.cos(angle) * 24) * scale) - left;
      const dotY = Math.round((y + Math.sin(angle) * 15) * scale) - top;
      ctx.fillRect(dotX - scale, dotY - scale, 3 * scale, 3 * scale);
    }
  }

  // A pet or an ally that is with you, with its HP over it.
  function drawFriend(run, friend, x, y) {
    const sprite = sprites.companions[friend.kind];
    const flash = run.time - friend.hitAt < HURT_FLASH;
    const attack = sprite.attack.views[attackPicture(run, friend)];
    if (attack) stampView(sprite.attack, attack, x, y, friend.facing, flash);
    else {
      const moving = friend.x !== friend.fromX || friend.y !== friend.fromY;
      const walked = moving ? (run.time * friend.now.speed) / HALF_STRIDE : 0;
      stampFigure(sprite, sprite.flies ? run.time * FLAP : walked, x, y, friend.facing, flash);
    }
    const { width, above } = HP_BAR;
    const start = Math.round(x - width / 2);
    const over = y - sprite.feetY - above;
    ctx.fillStyle = P.outline[0];
    square(start - 1, over - 1, width + 2, 4);
    ctx.fillStyle = P.linen[3];
    square(start, over, Math.ceil((width * friend.hp) / friend.maxHp), 2);
    drawLevelUp(x, over, (run.time - friend.grownAt) / LEVEL_UP.time);
  }

  // Two arrows that rise over whoever just went up a level. `age` goes from 0 to 1.
  function drawLevelUp(x, over, age) {
    if (age >= 1) return;
    const { levelUp } = sprites;
    const { rise, apart } = LEVEL_UP;
    const y = over - 2 - rise * Math.sqrt(age);
    if (age < 0.8) stamp(levelUp, x, y + apart, levelUp.width / 2, levelUp.height);
    stamp(levelUp, x, y, levelUp.width / 2, levelUp.height);
  }

  // A pet you can take, with an arrow over it.
  function drawWild(run, pet, x, y) {
    const sprite = sprites.companions[pet.kind];
    // Where it is also sets when it flaps, so they don't all do it at once.
    stampFigure(sprite, sprite.flies ? run.time * FLAP + pet.x : 0, x, y, pet.facing, false);
    drawHold(x, y, pet.held / PET.hold);
    const { wildMark } = sprites;
    const over = y - sprite.feetY - HP_BAR.above;
    stamp(wildMark, x, over + Math.sin(run.time * 4) * 1.5, wildMark.width / 2, wildMark.height);
  }

  // Which picture of its attack it shows: winding up, striking or recovering.
  // Undefined if it isn't attacking.
  function attackPicture({ time }, { attack, dash, sweptAt }) {
    const { windUp, strike } = COMPANION.attack;
    if (dash || time - sweptAt < strike) return 1;
    if (attack) return attack.age < windUp ? 0 : attack.age < windUp + strike ? 1 : 2;
    return undefined;
  }

  // What an attack covers, at its true size. It stays where the attack went off.
  function drawAttack(attack) {
    stampProp(attackView(sprites.attacks[attack.look], ATTACK_LOOKS[attack.look], attack), attack.x, attack.y);
  }

  function drawTrail(piece) {
    const lift = ATTACK_LOOKS[piece.look].flies ? FLIGHT_HEIGHT : 0;
    stampProp(trailView(sprites.attacks[piece.look], piece), piece.x, piece.y - lift);
  }

  function drawPlayer(run, x, y) {
    const { player } = run;
    const sinceHit = run.time - player.hitAt;
    const recovering = sinceHit < PLAYER.safeTime && !run.over;
    // White the moment you're hit, then blinking for as long as you're safe.
    const flash = recovering && sinceHit < HURT_FLASH;
    if (recovering && !flash && Math.floor(sinceHit * 15) % 2 === 1) return;
    const moving = player.x !== player.fromX || player.y !== player.fromY;
    const steps = moving ? (run.time * run.stats.speed) / HALF_STRIDE : 0;
    stampFigure(sprites.hero, steps, x, y, player.facing, flash);
  }

  function drawMonster(run, monster, x, y) {
    const { kind, elite, speed, facing, flash } = monster;
    // Each one's own speed also sets where in its walk it starts.
    const steps = (run.time * speed) / HALF_STRIDE / (elite ? 1.5 : 1) + speed * 7;
    stampFigure(sprites.monsters[kind][elite ? 'elite' : 'plain'], steps, x, y, facing, flash > 0);
  }

  function drawEffects(effects) {
    const { scale } = layout;
    ctx.fillStyle = P.mauve[4];
    for (const puff of effects.puffs) {
      const reach = PUFF_REACH * Math.sqrt(puff.age);
      const size = puff.age < 0.5 ? 3 : 2;
      const x = Math.round((puff.x + puff.dirX * reach) * scale) - left;
      const y = Math.round((puff.y - FLIGHT_HEIGHT + puff.dirY * reach) * scale) - top;
      ctx.fillRect(x, y, size * scale, size * scale);
    }
    for (const piece of effects.trails) drawTrail(piece);
    for (const attack of effects.attacks) drawAttack(attack);
    for (const ember of effects.embers) drawEmber(ember);
    for (const bolt of effects.bolts) drawBolt(bolt);
    for (const number of effects.numbers) {
      const digits = sprites.digits[number.kind];
      const start = number.x - (number.text.length * DIGIT.step) / 2;
      const y = number.y - 34 - NUMBER_RISE * Math.sqrt(number.age);
      for (let i = 0; i < number.text.length; i++) {
        stamp(digits[number.text[i]], start + i * DIGIT.step, y, 0, DIGIT.height);
      }
    }
  }

  // A crooked line down from the sky, thinner as it fades.
  function drawBolt({ x, y, age }) {
    const width = age < 0.4 ? 3 : age < 0.7 ? 2 : 1;
    const bend = (i) => (i === 0 ? 0 : Math.sin(x * 3 + i * 2.4) * (5 + i));
    for (const [color, extra] of [[P.gem[1], 2], [P.gem[3], 0]]) {
      ctx.fillStyle = color;
      for (let up = 0; up < BOLT_HEIGHT; up += 2) {
        const part = Math.floor(up / BOLT_STEP);
        const along = (up % BOLT_STEP) / BOLT_STEP;
        const middle = x + bend(part) + (bend(part + 1) - bend(part)) * along;
        square(middle - (width + extra) / 2, y - up - 2, width + extra, 2);
      }
    }
  }

  // Two sparks that rise off a burning monster.
  function drawEmber({ x, y, age }) {
    const size = age < 0.5 ? 2 : 1;
    ctx.fillStyle = age < 0.4 ? P.gold[3] : P.red[3];
    square(x - 5, y - 8 - age * 14, size, size);
    square(x + 4, y - 14 - age * 10, size, size);
  }

  // In game pixels, lined up with the big pixels of everything else.
  function square(x, y, width, height) {
    const { scale } = layout;
    ctx.fillRect(Math.round(x) * scale - left, Math.round(y) * scale - top, Math.round(width) * scale, height * scale);
  }

  return { resize, draw };
}
