// Draws one frame. Positions are worked out in game pixels, then rounded to
// screen pixels. That keeps movement smooth and every sprite sharp.

import { PLAYER } from '../data/player.js';
import { LADDER } from '../data/run.js';
import { PET } from '../data/pets.js';
import { GOLD } from '../data/gold.js';
import { PICKUPS } from '../data/levels.js';
import { cameraEdge } from '../sim/camera.js';
import { liftOf } from '../sim/hop.js';
import { companionsOf } from '../sim/companions.js';
import { nearest } from '../sim/explore.js';
import { isInWall } from '../sim/habits.js';
import { outOf } from '../sim/stages.js';
import { TILE, isSolid } from '../sim/map.js';
import { DIGIT, attackView, createSprites, knifeFor, trailView, viewAt } from './sprites.js';
import { ALL_LOOKS } from './attack-looks.js';
import { NUMBER_RISE, PUFF_REACH } from './effects.js';
import { ALL_THE_WAY, DRAWN_BACK, HALF_BACK, attackPicture, heroPicture, lookOf, strikePicture } from './poses.js';
import { createDarkness, isLit } from './darkness.js';
import { createGround, darkened } from './ground.js';
import { placeScenery } from './scenery.js';
import { cutFrames } from './art.js';
import { LOOKS } from './looks.js';
import { PALETTE as P } from './palette.js';

const FLIGHT_HEIGHT = 14; // knives fly at chest height
const HURT_FLASH = 0.12;
const SEEN_THROUGH = 0.5; // how much of you shows through a crowd in front
const HOLD_DOTS = 16;
const FLAP = 72; // how far one that flies seems to walk in a second, even when it stays in one place
const STOPS = 0.12; // seconds without getting anywhere, before a monster stands still
const HP_BAR = { width: 20, above: 5 };
const LEVEL_UP = { time: 0.9, rise: 16, apart: 6 };
const POINTER = { away: 34, hideAt: 60 }; // how far from you an arrow is, and when it's no longer needed
const WIDE_KNIFE = 7; // from this width a knife is drawn larger
const DOWN = [0, 1];
const TALLEST = 110; // of what stands around, in game pixels
const SCENERY_FRAMES = { 'ruined-wall': 4, 'crystal-shards': 4, 'wild-flowers': 4, 'desert-scraps': 4, 'mountain-scraps': 4, 'cave-scraps': 4, 'city-scraps': 4, cactus: 2, pine: 2, stalagmite: 2, 'broken-column': 2, 'marsh-scraps': 4, 'garden-scraps': 4, 'ember-scraps': 4, 'frozen-scraps': 4, cattails: 2, topiary: 2, basalt: 2, 'ice-spike': 2, statue: 3, 'ember-vent': 2 };
// What warns you of a monster's attack. Simple shapes for now.
const LANE = { aim: 6, hold: 2, size: 2 }; // both sides of where a charge will go: dots, then a line
const BACKS_UP = 5; // how far one leans back before it charges, in game pixels
const DRAWN_BACK_IN = ['rear', 'raise', 'aim', 'hold', 'crouch']; // the parts of their habits when they wind up
const SHOT_HEIGHT = 9;
const GALLOP = 34; // how far a boss that charges gets with each of its two pictures
const MOUTH = { away: 9, up: 24 }; // where a spitting one's shot grows
const DAZED = { dots: 3, across: 8, up: 4, turn: 7 };
const IN_WALL = 0.45; // how much you see of one that is inside a wall
const HUGE_FLASH = 0.5; // how white a boss gets when it is hit. All of it at full strength is too much on a screen
const SPARKS = [[12, 1], [16, -2], [21, 0]]; // behind a thrown crystal, as [how far back, how far to the side]
const LEAPS = 24; // how high one that leaps gets
const FLAKES = 9;
// What fills a spot that is about to go off, and its edge at first and right before.
const BLASTS = {
  fire: [P.flame[1], P.flame[2], P.flame[3]],
  leap: [P.outline[0], P.linen[3], P.red[3]],
  slam: [P.outline[0], P.linen[3], P.red[3]],
  roots: [P.earth[0], P.linen[3], P.red[3]],
  stone: [P.outline[0], P.linen[3], P.red[3]],
};
const WAY_ON = { arrows: 3, apart: 11, half: 6, beat: 1.4 }; // arrows on the path to the next stage, that light up one after the other
const LANDS = 0.4; // how far into its fall a monster hits the ground

// `flashes` says if anything may flash white or blink.
export function createRenderer(canvas, art, flashes = () => true) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sprites = createSprites(art);
  let layout = null;
  let ground = null;
  const darkness = createDarkness();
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

  // Null for `walked` if it stands still.
  function stampFigure(sprite, walked, x, y, facing, flash) {
    stampView(sprite, walked === null ? sprite.views[0] : viewAt(sprite, walked), x, y, facing, flash);
  }

  function stampView(sprite, view, x, y, facing, flash) {
    const side = facing > 0 ? 'right' : 'left';
    const feetX = facing > 0 ? view[side].width - sprite.feetX : sprite.feetX;
    const white = flash && flashes();
    if (!white || sprite.huge) stamp(view[side], x, y, feetX, sprite.feetY);
    if (!white) return;
    if (sprite.huge) ctx.globalAlpha = HUGE_FLASH;
    stamp(view[`${side}Flash`], x, y, feetX, sprite.feetY);
    ctx.globalAlpha = 1;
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

    const { ended } = effects;
    const shake = effects.shakeOffset();
    const edge = (centre, size, whole) => Math.floor(cameraEdge(Math.round(centre * scale), size, whole * scale));
    left = edge(playerX, layout.deviceWidth, map.width) + Math.round(shake.x * scale);
    top = edge(playerY, layout.deviceHeight, map.height) + Math.round(shake.y * scale);

    ctx.fillStyle = P.stone[1];
    ctx.fillRect(0, 0, layout.deviceWidth, layout.deviceHeight);
    ground(ctx, left, top, layout);

    for (const ladder of run.ladders) (ladder.path ? drawWay : drawLadder)(ladder, run);
    if (run.stats.guard > 0) drawGuard(run, playerX, playerY);
    for (const one of run.pickups) {
      const large = one.xp >= PICKUPS.largeGem || one.gold >= GOLD.large;
      stampProp(sprites.pickups[one.kind][large ? 'large' : 'small'], between(one.fromX, one.x), between(one.fromY, one.y));
    }

    for (const blast of run.blasts) drawBlast(blast);
    for (const monster of run.monsters) {
      drawLane(run, monster);
      drawCold(run, monster);
    }

    // Whoever is further down the screen stands in front.
    const figures = run.monsters.map((monster) => ({
      body: monster,
      ...effects.placeOf(monster, between(monster.fromX, monster.x), between(monster.fromY, monster.y)),
    }));
    for (const fallen of effects.fallen) figures.push({ fallen, x: fallen.x, y: fallen.y });
    figures.push({ body: player, x: playerX, y: playerY });
    for (const friend of companionsOf(run)) figures.push({ friend, x: between(friend.fromX, friend.x), y: between(friend.fromY, friend.y) });
    for (const wild of run.wild) figures.push({ wild, x: wild.x, y: wild.y });
    for (const chest of run.chests) figures.push({ prop: sprites[chest.rich ? 'richChest' : 'chest'][chest.open ? 'open' : 'shut'], x: chest.x, y: chest.y });
    for (const gate of run.gates) figures.push({ prop: sprites.gate[gate.open ? 'open' : 'shut'], x: gate.x, y: gate.y });
    for (const lever of run.levers) figures.push({ prop: sprites.lever[lever.pulled ? 'pulled' : 'waiting'], x: lever.x, y: lever.y });
    const view = { left: left / scale - TALLEST, right: (left + layout.deviceWidth) / scale + TALLEST, top: top / scale, bottom: (top + layout.deviceHeight) / scale + TALLEST };
    for (const prop of standing) {
      if (prop.x > view.left && prop.x < view.right && prop.y > view.top && prop.y < view.bottom) figures.push({ prop, x: prop.x, y: prop.y });
    }
    figures.sort((a, b) => a.y - b.y);
    for (const { body, prop, friend, wild, fallen, x, y } of figures) {
      if (prop) stampProp(prop, x, y);
      else if (fallen) drawFallen(fallen);
      else if (friend) drawFriend(run, friend, x, y, effects.holds.has(friend.kind));
      else if (wild) drawWild(run, wild, x, y);
      else if (body === player) {
        // Without flashes, you're see-through for as long as you're safe: only the drawing below.
        if (flashes() || !isRecovering(run)) drawPlayer(run, x, y, ended);
      }
      else drawMonster(run, body, x, y, effects.strikes.get(body));
    }
    ctx.globalAlpha = SEEN_THROUGH;
    drawPlayer(run, playerX, playerY, ended);
    ctx.globalAlpha = 1;
    if (run.floor.light) drawDarkness(run, figures, playerX, playerY);

    for (const projectile of run.projectiles) {
      const { look, dirX, dirY, now } = projectile;
      const large = look === 'knife' && now.area >= WIDE_KNIFE;
      const image = knifeFor(sprites.thrown[large ? 'largeKnife' : look], dirX, dirY);
      const x = between(projectile.fromX, projectile.x);
      const y = between(projectile.fromY, projectile.y);
      stamp(image, x, y - FLIGHT_HEIGHT, image.width / 2, image.height / 2);
    }

    for (const shot of run.shots) drawShot(shot, between(shot.fromX, shot.x), between(shot.fromY, shot.y));

    drawEffects(effects);
    if (run.stats.senseChest > 0) drawPointer('chest', nearest(player, run.chests), playerX, playerY);
    if (run.stats.sensePet > 0) drawPointer('pet', nearest(player, run.wild), playerX, playerY);
    if (run.time - run.arrivedAt < run.stats.vane) drawPointer('ladder', nearest(player, run.ladders.filter(({ hidden, found }) => !hidden || found)), playerX, playerY);
  }

  // What your light doesn't reach. All you see of a monster out there is its eyes.
  function drawDarkness(run, figures, playerX, playerY) {
    const { scale, deviceWidth, deviceHeight } = layout;
    const view = { left: Math.floor(left / scale), top: Math.floor(top / scale), width: Math.ceil(deviceWidth / scale) + 1, height: Math.ceil(deviceHeight / scale) + 1 };
    const landmarks = standing.filter(({ picture }) => picture === LOOKS[run.floor.look].landmark);
    const dark = darkness(run, playerX, playerY, landmarks, view);
    ctx.drawImage(dark, view.left * scale - left, view.top * scale - top, dark.width * scale, dark.height * scale);
    for (const { body, x, y } of figures) {
      if (!body || body === run.player || isLit(run, body, playerX, playerY)) continue;
      ctx.fillStyle = body.habit?.stage === 'rush' ? P.red[3] : P.gold[2]; // red once they come for you
      const { eyes } = sprites.monsters[body.kind][body.elite ? 'elite' : 'plain'];
      for (const eye of eyes ?? []) square(x - body.facing * eye.x, y + eye.y, body.elite ? 2 : 1, body.elite ? 2 : 1);
    }
  }

  // An arrow beside you that points to something further away.
  function drawPointer(kind, target, x, y) {
    if (!target) return;
    const [dx, dy] = [target.x - x, target.y - y];
    const far = Math.hypot(dx, dy);
    if (far < POINTER.hideAt) return;
    const image = knifeFor(sprites.pointers[kind], dx, dy);
    const middle = image.width / 2;
    stamp(image, x + (dx / far) * POINTER.away, y - FLIGHT_HEIGHT + (dy / far) * POINTER.away, middle, middle);
  }

  // The charm that stops a hit: dots around your feet that light up until it's ready.
  function drawGuard({ time, stats, player }, x, y) {
    const left = Math.max(0, player.guardAt - time) / (PLAYER.guard / stats.guard);
    drawDots(x, y, 1 - left, P.gem[2], { across: 13, down: 7, size: 2 });
  }

  function drawLadder({ x, y, held }) {
    stampProp(sprites.ladder, x, y);
    drawHold(x, y, held / LADDER.hold);
  }

  // Arrows on the ground, off the edge of the map.
  function drawWay(way, { map, time }) {
    const [outX, outY] = outOf(map, way);
    const { arrows, apart, half, beat } = WAY_ON;
    const lit = Math.floor((time * beat * arrows) % (arrows + 1));
    for (let i = 0; i < arrows; i++) {
      const at = (i - (arrows - 1) / 2) * apart;
      for (let side = -half; side <= half; side++) {
        const along = at - Math.abs(side);
        const [x, y] = [way.x + outX * along + outY * side, way.y + outY * along + outX * side];
        ctx.fillStyle = P.earth[0];
        square(x - 1, y, 3, 2);
        ctx.fillStyle = i < lit ? P.gold[3] : P.linen[2];
        square(x - 1, y - 1, 3, 2);
      }
    }
  }

  // Dots light up around a ladder or a wild pet while you stand there.
  function drawHold(x, y, part) {
    if (part > 0) drawDots(x, y, part, P.gold[3], { across: 24, down: 15, size: 3 });
  }

  function drawDots(x, y, part, color, { across, down, size }) {
    const { scale } = layout;
    const lit = part * HOLD_DOTS;
    for (let i = 0; i < HOLD_DOTS; i++) {
      const angle = (i / HOLD_DOTS) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = i < lit ? color : P.outline[0];
      const dotX = Math.round((x + Math.cos(angle) * across) * scale) - left;
      const dotY = Math.round((y + Math.sin(angle) * down) * scale) - top;
      ctx.fillRect(dotX - scale, dotY - scale, size * scale, size * scale);
    }
  }

  // A pet or an ally that is with you, with its HP over it.
  function drawFriend(run, friend, x, ground, holds) {
    const y = ground - liftOf(friend);
    const sprite = sprites.companions[lookOf(friend)];
    const flash = run.time - friend.hitAt < HURT_FLASH;
    const attack = sprite.attack.views[attackPicture(run.time, friend, holds)];
    if (attack) stampView(sprite.attack, attack, x, y, friend.facing, flash);
    else {
      const moving = friend.x !== friend.fromX || friend.y !== friend.fromY;
      const walked = moving ? friend.walked : null;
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
    stampFigure(sprite, sprite.flies ? run.time * FLAP + pet.x : null, x, y, pet.facing, false);
    drawHold(x, y, pet.held / PET.hold);
    const { wildMark } = sprites;
    const over = y - sprite.feetY - HP_BAR.above;
    stamp(wildMark, x, over + Math.sin(run.time * 4) * 1.5, wildMark.width / 2, wildMark.height);
  }

  // What an attack covers, at its true size. It stays where the attack went off.
  function drawAttack(attack) {
    stampProp(attackView(sprites.attacks[attack.look], ALL_LOOKS[attack.look], attack), attack.x, attack.y);
  }

  function drawTrail(piece) {
    const lift = ALL_LOOKS[piece.look].flies ? FLIGHT_HEIGHT : 0;
    stampProp(trailView(sprites.attacks[piece.look], piece), piece.x, piece.y - lift);
  }

  const isRecovering = ({ time, player, stats, over }) => time - player.hitAt < stats.safeTime && !over;

  function drawPlayer(run, x, ground, ended) {
    const { player } = run;
    const y = ground - liftOf(player);
    const sinceHit = run.time - player.hitAt;
    const recovering = isRecovering(run);
    // White the moment you're hit, then blinking for as long as you're safe.
    const flash = recovering && sinceHit < HURT_FLASH;
    if (recovering && !flash && flashes() && Math.floor(sinceHit * 15) % 2 === 1) return;
    stampView(sprites.hero, sprites.hero.views[heroPicture(run, ended)], x, y, player.facing, flash);
  }

  // Where a charge will go, at its true width: pale while it still aims, red once it won't turn.
  function drawLane({ map }, { x, y, radius, habit }) {
    const aims = habit?.stage === 'aim';
    if (!aims && habit?.stage !== 'hold') return;
    const { dirX, dirY, left: far } = habit;
    for (let at = radius; at < far; at += aims ? LANE.aim : LANE.hold) {
      const [onX, onY] = [x + dirX * at, y + dirY * at];
      if (isSolid(map, Math.floor(onX / TILE), Math.floor(onY / TILE))) return;
      for (const side of [-radius, radius]) {
        const [dotX, dotY] = [onX - dirY * side, onY + dirX * side];
        ctx.fillStyle = P.red[0];
        square(dotX, dotY + 1, LANE.size, LANE.size);
        ctx.fillStyle = aims ? P.linen[3] : P.red[3];
        square(dotX, dotY, LANE.size, LANE.size);
      }
    }
  }

  // What is about to go off, at its true size. The inside fills up until it does.
  function drawBlast({ x, y, area, wait, warned, look }) {
    const [inside, pale, strong] = BLASTS[look] ?? BLASTS.fire;
    const part = 1 - wait / warned;
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = inside;
    const reach = Math.round(area * part);
    for (let row = -reach; row < reach; row++) {
      const half = Math.round(Math.sqrt(reach * reach - (row + 0.5) ** 2));
      square(x - half, y + row, half * 2, 1);
    }
    ctx.globalAlpha = 1;
    drawRing(x, y, area, part < 0.55 ? pale : strong, P.outline[0]);
  }

  function drawRing(x, y, reach, color, shade, apart = 5) {
    const dots = Math.round((Math.PI * 2 * reach) / apart);
    for (let i = 0; i < dots; i++) {
      const angle = (i / dots) * Math.PI * 2;
      const [dotX, dotY] = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
      ctx.fillStyle = shade;
      square(dotX - 1, dotY, 2, 2);
      ctx.fillStyle = color;
      square(dotX - 1, dotY - 1, 2, 2);
    }
  }

  // The cold around some monsters, which slows you down.
  function drawCold(run, { x, y, elite, habit }) {
    if (habit?.about.way !== 'chill') return;
    const reach = habit.about.area * (elite ? 1.5 : 1);
    ctx.globalAlpha = 0.6;
    drawRing(x, y, reach, P.snow[3], P.ice[0], 9);
    ctx.fillStyle = P.snow[3];
    for (let i = 0; i < FLAKES; i++) {
      const turn = (i * 0.618 + run.time * 0.12 + x * 0.001) % 1;
      const angle = turn * Math.PI * 2;
      const far = reach * (0.35 + 0.6 * ((i * 0.37) % 1));
      square(x + Math.cos(angle) * far, y + Math.sin(angle) * far - ((run.time * 9 + i * 5) % 12), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // The dark spot under it is where it really is.
  function drawShot({ look, area, dirX, dirY }, x, y) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = P.outline[0];
    square(x - area, y - 1, area * 2, 3);
    ctx.globalAlpha = 1;
    const pictures = sprites.thrown[look];
    if (!pictures) return drawBlob(x, y - SHOT_HEIGHT, area);
    // Red sparks behind it, or it's lost among the crystals on the ground.
    ctx.fillStyle = P.red[3];
    for (const [back, side] of SPARKS) square(x - dirX * back - dirY * side, y - SHOT_HEIGHT - dirY * back + dirX * side, 2, 2);
    const image = knifeFor(pictures, dirX, dirY);
    stamp(image, x, y - SHOT_HEIGHT, image.width / 2, image.height / 2);
  }

  // The cobra's spit.
  function drawBlob(x, y, size) {
    const disc = (reach, color) => {
      ctx.fillStyle = color;
      for (let row = -reach; row < reach; row++) {
        const half = Math.round(Math.sqrt(reach * reach - (row + 0.5) ** 2));
        square(x - half, y + row, half * 2, 1);
      }
    };
    disc(size + 1, P.leaf[0]);
    disc(size, P.grass[4]);
    ctx.fillStyle = P.linen[3];
    if (size > 2) square(x - 2, y - 2, 1, 1);
  }

  // What a monster is about to do, or can't do right now.
  function drawHabit(run, { habit, elite }, sprite, x, y) {
    const { stage, about, age, dirX, dirY } = habit;
    const size = elite ? 1.5 : 1;
    if (stage === 'rear') {
      const grown = Math.max(1, Math.round(about.shot.area * Math.min(1, age / about.windUp)));
      drawBlob(x + dirX * MOUTH.away * size, y - MOUTH.up * size + dirY * MOUTH.away * 0.5, grown);
    }
    if (stage !== 'daze') return;
    ctx.fillStyle = P.gold[3];
    for (let i = 0; i < DAZED.dots; i++) {
      const angle = run.time * DAZED.turn + (i / DAZED.dots) * Math.PI * 2;
      square(x + Math.cos(angle) * DAZED.across * size, y - sprite.feetY - DAZED.up + Math.sin(angle) * 3, 2, 2);
    }
  }

  // How high one that leaps is.
  const leapOf = ({ stage, about, age }) => (stage === 'leap' ? Math.sin(Math.PI * Math.min(1, age / about.air)) * LEAPS : 0);

  // How far one that is about to charge leans back.
  function leanOf({ stage, about, age }) {
    if (stage === 'aim') return (age / about.aim) * BACKS_UP;
    return stage === 'hold' ? BACKS_UP : 0;
  }

  // Which picture of its attack a monster shows, if any. `strike` is there right after it hurt
  // someone. One that is about to spit or charge is drawn back already, and one in the air is
  // stretched out. A boss that charges gallops.
  function strikeOf({ habit, boss, walked }, strike) {
    if (strike !== undefined) return strikePicture(strike);
    if (boss && habit?.stage === 'charge') return Math.floor(walked / GALLOP) % 2 ? HALF_BACK : ALL_THE_WAY;
    if (habit?.stage === 'leap' || habit?.stage === 'strike') return ALL_THE_WAY;
    return DRAWN_BACK_IN.includes(habit?.stage) ? DRAWN_BACK : undefined;
  }

  function drawMonster(run, monster, atX, atY, strike) {
    const { kind, elite, speed, facing, flash, habit } = monster;
    const sprite = sprites.monsters[kind][elite ? 'elite' : 'plain'];
    const pinned = monster.pinned > 0;
    const lean = habit ? leanOf(habit) : 0;
    const x = atX - (lean && habit.dirX * lean);
    const y = atY - (lean && habit.dirY * lean) - (habit ? leapOf(habit) : 0);
    if (isInWall(monster)) ctx.globalAlpha = IN_WALL;
    const picture = strikeOf(monster, strike);
    if (picture !== undefined) stampView(sprite.attack, sprite.attack.views[picture], x, y, facing, flash > 0);
    else {
      // Its own speed sets where in its walk it starts, so they don't all step at once.
      const walked = (sprite.flies ? run.time * FLAP : monster.walked) + speed * 63;
      const stands = pinned || (!sprite.flies && monster.still > STOPS);
      stampFigure(sprite, stands ? null : walked / (elite ? 1.5 : 1), x, y, facing, flash > 0);
    }
    ctx.globalAlpha = 1;
    if (habit) drawHabit(run, monster, sprite, x, y);
    if (!pinned) return;
    const knife = knifeFor(sprites.thrown.knife, ...DOWN);
    stamp(knife, x, y - 4, knife.width / 2, knife.height / 2); // through its foot
  }

  // A beaten monster is thrown back in a small arc, lands on its side and fades.
  function drawFallen({ x, y, kind, elite, facing, dirX, dirY, far, age }) {
    const sprite = sprites.monsters[kind][elite ? 'elite' : 'plain'];
    const flying = Math.min(1, age / LANDS);
    const gone = far * Math.sqrt(flying);
    const lift = far === 0 ? 0 : Math.sin(flying * Math.PI) * 7;
    const [atX, atY] = [x + dirX * gone, y + dirY * gone - lift];
    if (age < LANDS) return stampFigure(sprite, null, atX, atY, facing, age < LANDS / 3);
    ctx.globalAlpha = 1 - (age - LANDS) / (1 - LANDS);
    const lying = sprite.lying[facing > 0 ? 'right' : 'left'];
    stamp(lying, atX, atY, Math.floor(lying.width / 2), lying.height - 1);
    ctx.globalAlpha = 1;
  }

  // Hot streaks from where a hit landed, along the way it went.
  function drawSpark({ x, y, dirX, dirY, reach, age }) {
    const far = reach * Math.sqrt(age);
    const size = age < 0.5 ? 2 : 1;
    ctx.fillStyle = age < 0.3 ? P.linen[3] : age < 0.7 ? P.gold[3] : P.red[3];
    for (const back of [0, 3]) square(x + dirX * (far - back), y - FLIGHT_HEIGHT + dirY * (far - back), size, size);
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
    for (const burst of effects.bursts) drawBurst(burst);
    for (const spark of effects.sparks) drawSpark(spark);
    for (const number of effects.numbers) {
      const digits = sprites.digits[number.kind];
      const start = number.x - (number.text.length * DIGIT.step) / 2;
      const y = number.y - 34 - NUMBER_RISE * Math.sqrt(number.age);
      for (let i = 0; i < number.text.length; i++) {
        stamp(digits[number.text[i]], start + i * DIGIT.step, y, 0, DIGIT.height);
      }
    }
  }

  // A ring that opens up to the edge of what a blow reached.
  function drawBurst({ x, y, size, age }) {
    const image = sprites.burst(size * (0.6 + 0.4 * Math.sqrt(age)));
    ctx.globalAlpha = 1 - age;
    stamp(image, x, y, image.width / 2, image.height / 2);
    ctx.globalAlpha = 1;
  }

  // In game pixels, lined up with the big pixels of everything else.
  function square(x, y, width, height) {
    const { scale } = layout;
    ctx.fillRect(Math.round(x) * scale - left, Math.round(y) * scale - top, Math.round(width) * scale, height * scale);
  }

  return { resize, draw };
}
