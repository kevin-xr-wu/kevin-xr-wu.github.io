// Draws one frame. Positions are worked out in game pixels, then rounded to
// screen pixels. That keeps movement smooth and every sprite sharp.

import { PLAYER } from '../data/player.js';
import { LADDER } from '../data/run.js';
import { PET } from '../data/pets.js';
import { PICKUPS } from '../data/pickups.js';
import { DOOR } from '../data/town.js';
import { cameraEdge } from '../sim/camera.js';
import { liftOf } from '../sim/hop.js';
import { companionsOf } from '../sim/companions.js';
import { nearest } from '../sim/explore.js';
import { isInWall, isUnder } from '../sim/habits.js';
import { outOf } from '../sim/stages.js';
import { TILE, isSolid } from '../sim/map.js';
import { DIGIT, attackView, createSprites, knifeFor, trailView, viewAt } from './sprites.js';
import { ALL_LOOKS } from './attack-looks.js';
import { NUMBER_RISE, PUFF_REACH } from './effects.js';
import { ALL_THE_WAY, DRAWN_BACK, HALF_BACK, attackPicture, heroFacing, heroPicture, strikePicture } from './poses.js';
import { createDarkness, isLit } from './darkness.js';
import { createGround, darkened } from './ground.js';
import { createHeat, flamesOf } from './heat.js';
import { PIECES, placeScenery } from './scenery.js';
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
const POINTER = { away: 34, hideAt: 60 }; // how far from you an arrow is, and when it's no longer needed
const TALLEST = 110; // of what stands around, in game pixels
const SCENERY_FRAMES = { 'ruined-wall': 4, 'crystal-shards': 4, 'wild-flowers': 4, 'desert-scraps': 4, 'mountain-scraps': 4, 'cave-scraps': 4, 'city-scraps': 4, cactus: 2, palm: 2, 'desert-pieces': 3, 'marsh-pieces': 3, 'city-pieces': 3, 'garden-pieces': 3, 'caves-pieces': 3, 'ember-pieces': 3, 'frozen-pieces': 3, cottages: 3, 'town-pieces': 6, blacksmith: 6, townsfolk: 8, pine: 2, stalagmite: 2, 'broken-column': 2, 'marsh-scraps': 4, 'garden-scraps': 4, 'ember-scraps': 4, 'frozen-scraps': 4, cattails: 2, topiary: 2, basalt: 2, 'ice-spike': 2, statue: 3, 'ember-vent': 2 };
// What warns you of a monster's attack. Simple shapes for now.
const LANE = { aim: 6, hold: 2, size: 2 }; // both sides of where a charge will go: dots, then a line
const BACKS_UP = 5; // how far one leans back before it charges, in game pixels
const DRAWN_BACK_IN = ['rear', 'raise', 'aim', 'hold', 'crouch']; // the parts of their habits when they wind up
const SHOT_HEIGHT = 9;
const GALLOP = 34; // how far a boss that charges gets with each of its two pictures
const MOUTH = { away: 9, up: 24 }; // where a spitting one's shot grows
const JAWS = { away: 35, up: 16 }; // and where the thread of a giant spider comes from
const REELS = 0.11; // seconds that each of its two pictures lasts while it pulls you in
const CLIMBS = 230; // how high up its thread one goes, in game pixels
const DROPS = 0.22; // seconds that it takes to come down again
const DAZED = { dots: 3, across: 8, up: 4, turn: 7 };
const IN_WALL = 0.45; // how much you see of one that is inside a wall
const HUGE_FLASH = 0.5; // how white a boss gets when it is hit. All of it at full strength is too much on a screen
const SPARKS = [[12, 1], [16, -2], [21, 0]]; // behind a thrown crystal, as [how far back, how far to the side]
const SWAY = 20; // how far one that stands in the ground seems to walk in a second
const EMERGES = 0.16; // seconds until one that comes up is all the way out
const DEEPEST = 104; // how far down one goes, in game pixels
const HOLE = 5; // how far the front edge of its hole is below the middle
const WAKE = 9; // pictures a second of what moves under the ground
const SPIN = 24; // and of a crown that somebody threw
const FLUTTER = 14; // and of a petal
const ROLL = 13; // and of iron out of the fire
const BURNS = 3; // and of coals
// How a breath looks, and how much higher than a shot it comes out: of a furnace in a belly, or a trunk.
const BREATHS = { flame: { pictures: 'flames', up: 32 }, snow: { pictures: 'gusts', up: 48 } };
const SNOWBALLS = [7, 10, 12]; // from how large on each of the larger pictures of a snowball is the right one
const FLICKER = 8; // and of the lights that follow you
const FINGERS = [5, 8, 9, 7]; // how far those of a hand under the ground come out before it does
const LOBBED = { up: 44, high: 58, beat: 9, falls: 170 }; // where a boss throws something from, how much higher it gets, its pictures a second, and where what falls straight down comes from
const DRIES = 0.8; // seconds that a puddle takes to go
const GOLD = { high: 52, bob: 2, beat: 3 }; // over a door with gold behind it: how high the coin is, and how it moves
const ROPE_BEHIND = 6; // how far behind the spot you stand on the rope hangs
const LEAPS = 24; // how high one that leaps gets
const FLAKES = 9;
// What fills a spot that is about to go off, and its edge at first and right before.
const BLASTS = {
  fire: [P.flame[1], P.flame[2], P.flame[3]],
  leap: [P.outline[0], P.linen[3], P.red[3]],
  slam: [P.outline[0], P.linen[3], P.red[3]],
  roots: [P.earth[0], P.linen[3], P.red[3]],
  stone: [P.outline[0], P.linen[3], P.red[3]],
  sand: [P.earth[0], P.linen[3], P.red[3]],
  pole: [P.outline[0], P.linen[3], P.red[3]],
  mud: [P.outline[0], P.linen[3], P.red[3]],
  hands: [P.outline[0], P.mauve[0], P.red[1]],
  briar: [P.pine[0], P.linen[3], P.red[3]],
  bud: [P.plum[0], P.linen[3], P.red[3]],
  web: [P.outline[0], P.linen[3], P.red[3]],
  egg: [P.outline[0], P.linen[3], P.red[3]],
  coals: [P.flame[0], P.linen[3], P.red[3]],
  water: [P.navy[0], P.linen[3], P.red[3]],
};
const WAY_ON = { arrows: 3, apart: 11, half: 6, beat: 1.4 }; // arrows on the path to the next stage, that light up one after the other
// What you gather glints now and then, and the rare one often.
const GLINT = { every: 4.5, rare: 1.5, lasts: 0.45 };
const THROWN = 13; // how high what breaks throws what it had
const LANDS = 0.4; // how far into its fall a monster hits the ground

// Which of its pictures something that moves by itself shows now.
function moveAt({ moves }, time) {
  let left = time % moves.reduce((sum, [, lasts]) => sum + lasts, 0);
  for (const [picture, lasts] of moves) if ((left -= lasts) < 0) return picture;
  return moves[0][0];
}

// `flashes` says if anything may flash white or blink.
export function createRenderer(canvas, art, flashes = () => true) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sprites = createSprites(art);
  let layout = null;
  let ground = null;
  const darkness = createDarkness();
  const heat = createHeat(sprites.hotGround);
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

  function showFloor({ map, look: name }) {
    const look = LOOKS[name];
    const cut = new Map(); // each picture's frames, and the same ones in the shade
    const framesOf = (picture, dark) => {
      const key = dark ? `dark ${picture}` : picture;
      if (!cut.has(key)) {
        cut.set(key, dark ? framesOf(picture).map(darkened) : cutFrames(art[picture], SCENERY_FRAMES[picture] ?? 1));
      }
      return cut.get(key);
    };
    const withImage = (prop) => ({ ...prop, image: framesOf(prop.picture, prop.dark)[prop.frame] });
    const moving = (prop) => (prop.moves ? { ...prop, moves: prop.moves.map(([frame, lasts]) => [withImage({ ...prop, frame }), lasts]) } : prop);
    const scenery = placeScenery(map, look);
    const placed = (look.placed ?? []).map(({ at: [x, y], ...prop }) => withImage({ frame: 0, ...prop, x: x * TILE, y: y * TILE }));
    ground = createGround(map, look, art, [...scenery.flat.map(withImage), ...placed.filter(({ flat }) => flat)]);
    standing = [...scenery.standing.map(withImage), ...placed.filter(({ flat }) => !flat).map(moving)];
  }

  // `alpha` is how far we are between the last two steps, from 0 to 1.
  function draw(run, alpha, effects) {
    const { map, player } = run;
    const { scale } = layout;
    const between = (from, to) => from + (to - from) * alpha;
    const playerX = between(player.fromX, player.x);
    const playerY = between(player.fromY, player.y);

    // The run has walls of its own, but the ground is always the same.
    if (groundMap !== map.ground) {
      groundMap = map.ground;
      showFloor(run.floor);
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
    for (const { x, y, held } of run.doors) drawHold(x, y, held / DOOR.hold);
    if (run.stats.guard > 0) drawGuard(run, playerX, playerY);
    const forage = sprites.forage[LOOKS[run.floor.look].forage];
    const view = { left: left / scale - TALLEST, right: (left + layout.deviceWidth) / scale + TALLEST, top: top / scale, bottom: (top + layout.deviceHeight) / scale + TALLEST };
    const nodes = run.forage.filter(({ x, y }) => x > view.left && x < view.right && y > view.top && y < view.bottom);
    for (const { kind, hp, x, y } of nodes) if (hp <= 0) stampProp(forage[kind].broken, x, y);
    for (const one of run.pickups) drawPickup(run, one, between(one.fromX, one.x), between(one.fromY, one.y));

    for (const puddle of run.puddles) if (puddle.look === 'water') drawHole(0, puddle);
    for (const puddle of run.puddles) drawPuddle(run, puddle);
    for (const blast of run.blasts) (blast.holes ? drawHeat : drawBlast)(blast, map);
    for (const { size, ...one } of effects.heats) drawGlow(map, { ...one, area: size }, 1 - one.age, 1);
    for (const monster of run.monsters) {
      drawLane(run, monster);
      drawBreath(monster);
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
    for (const { to, x, y } of run.doors) if (to === 'home') figures.push({ prop: sprites.rope, x, y: y - ROPE_BEHIND });
    for (const lever of run.levers) figures.push({ prop: sprites.lever[lever.pulled ? 'pulled' : 'waiting'], x: lever.x, y: lever.y });
    for (const node of nodes) if (node.hp > 0) figures.push({ node, ...effects.placeOf(node, node.x, node.y) });
    for (const prop of standing) {
      if (prop.x > view.left && prop.x < view.right && prop.y > view.top && prop.y < view.bottom) figures.push({ prop: prop.moves ? moveAt(prop, run.time) : prop, x: prop.x, y: prop.y });
    }
    // Fire or snow goes around whoever breathes it. Everything else that flies is over the figures.
    const [fires, shots] = [[], []];
    for (const shot of run.shots) (shot.look in BREATHS ? fires : shots).push(shot);
    for (const flame of fires) figures.push({ flame, x: between(flame.fromX, flame.x), y: between(flame.fromY, flame.y) });
    // Ground that went up in flames. They rise as they burn out.
    for (const one of effects.heats) {
      for (const { x, y, part, turned } of flamesOf(map, one)) {
        const flames = sprites[turned ? 'turnedFlames' : 'flames'];
        const { image, feetX, feetY } = flames[Math.floor(part * flames.length)];
        figures.push({ prop: { image, feetX, feetY: feetY + Math.round(4 + part * 16) }, x, y });
      }
    }
    figures.sort((a, b) => a.y - b.y);
    for (const { body, prop, friend, wild, fallen, node, flame, x, y } of figures) {
      if (prop) stampProp(prop, x, y);
      else if (node) drawForage(run, node, forage[node.kind], x, y);
      else if (fallen) drawFallen(run, fallen);
      else if (flame) drawFlame(flame, x, y);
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
    for (const monster of run.monsters) if (monster.habit?.about.way === 'reel') drawThread(monster);
    for (const door of run.doors) if (door.gold > 0) drawGold(door, run.time);
    if (run.floor.light) drawDarkness(run, figures, playerX, playerY);

    for (const projectile of run.projectiles) {
      const { look, dirX, dirY } = projectile;
      const image = knifeFor(sprites.outfit(run.worn).thrown[look], dirX, dirY);
      const x = between(projectile.fromX, projectile.x);
      const y = between(projectile.fromY, projectile.y);
      stamp(image, x, y - FLIGHT_HEIGHT, image.width / 2, image.height / 2);
    }

    for (const shot of shots) drawShot(run, shot, between(shot.fromX, shot.x), between(shot.fromY, shot.y));
    for (const blast of run.blasts) if (blast.look in sprites.lobbed && blast.from) drawLobbed(run, blast);

    for (const piece of effects.pieces) drawPiece(piece, forage);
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
    const glowing = standing.filter(({ picture, frame }) => PIECES[picture]?.glow?.includes(frame));
    const dark = darkness(run, playerX, playerY, landmarks, glowing, view);
    ctx.drawImage(dark, view.left * scale - left, view.top * scale - top, dark.width * scale, dark.height * scale);
    // The dark hides nothing that is about to hurt you.
    for (const blast of run.blasts) if (!isLit(run, blast, playerX, playerY)) drawBlast(blast);
    for (const { body, x, y } of figures) {
      if (!body || body === run.player || isUnder(body) || isLit(run, body, playerX, playerY)) continue;
      drawLane(run, body);
      ctx.fillStyle = body.habit?.stage === 'rush' ? P.red[3] : P.gold[2]; // red once they come for you
      const { eyes } = sprites.monsters[body.kind][body.elite ? 'elite' : 'plain'];
      for (const { wide, ...eye } of eyes ?? []) square(x - body.facing * eye.x, y + eye.y, wide, wide);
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
  // A coin that goes up and down over a door.
  function drawGold({ x, y }, time) {
    const { width, height } = sprites.coin;
    stamp(sprites.coin, x, y - GOLD.high + Math.round(Math.sin(time * GOLD.beat) * GOLD.bob), width / 2, height / 2);
  }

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

  // The pet that is with you, with its HP over it.
  function drawFriend(run, friend, x, ground, holds) {
    const y = ground - liftOf(friend);
    const sprite = sprites.companions[friend.kind];
    const flash = run.time - friend.hitAt < HURT_FLASH;
    const attack = sprite.attack.views[attackPicture(run.time, friend, holds)];
    if (attack) stampView(sprite.attack, attack, x, y, friend.facing, flash);
    else {
      const moving = friend.x !== friend.fromX || friend.y !== friend.fromY;
      const walked = moving ? friend.walked : null;
      stampFigure(sprite, sprite.flies ? run.time * FLAP : walked, x, y, friend.facing, flash);
    }
    drawBar(x, y - sprite.feetY, friend.hp / friend.maxHp);
  }

  // How much HP is left, over the top of someone or something.
  function drawBar(x, top, part) {
    const { width, above } = HP_BAR;
    const start = Math.round(x - width / 2);
    ctx.fillStyle = P.outline[0];
    square(start - 1, top - above - 1, width + 2, 4);
    ctx.fillStyle = P.linen[3];
    square(start, top - above, Math.ceil(width * part), 2);
  }

  // Something to gather. Once you've hit it you see how much is left.
  function drawForage({ time }, { kind, hp, fullHp, flash }, { standing: whole, white, glints }, x, y) {
    stampProp(flash > 0 && flashes() ? white : whole, x, y);
    if (hp < fullHp) return drawBar(x, y - whole.feetY, hp / fullHp);
    const every = kind === 'rare' ? GLINT.rare : GLINT.every;
    const turns = time / every + x * 0.37 + y * 0.21; // so they don't all do it at once
    const age = ((turns % 1) * every) / GLINT.lasts;
    if (age >= 1) return;
    const spot = glints[Math.floor(turns) % glints.length];
    const arm = age < 0.3 || age > 0.7 ? 1 : 2;
    ctx.fillStyle = P.snow[3];
    square(x + spot.x - arm, y + spot.y, arm * 2 + 1, 1);
    square(x + spot.x, y + spot.y - arm, 1, arm * 2 + 1);
  }

  // A resource on the ground, over a small shadow. What was just thrown there is still in the air.
  function drawPickup({ time }, { id, thrown }, x, y) {
    const part = thrown ? Math.min(1, (time - thrown.at) / PICKUPS.air) : 1;
    const [atX, atY] = part < 1 ? [thrown.x + (x - thrown.x) * part, thrown.y + (y - thrown.y) * part] : [x, y];
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = P.outline[0];
    square(atX - 6, atY + 1, 13, 3);
    ctx.globalAlpha = 1;
    stampProp(sprites.resources[id], atX, atY - Math.sin(part * Math.PI) * THROWN);
  }

  function drawPiece({ kind, index, x, y, dirX, dirY, far, high, age }, forage) {
    const { colors } = forage[kind];
    ctx.fillStyle = colors[index % colors.length];
    const size = index % 3 === 0 ? 3 : 2;
    square(x + dirX * far * age, y - 8 + dirY * far * age - Math.sin(Math.min(1, age * 1.15) * Math.PI) * high + age * 8, size, size);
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
    stampProp(attackView(sprites.attacks[attack.look], ALL_LOOKS[attack.look], attack), attack.x, attack.y - liftedBy(attack));
  }

  const drawTrail = (piece) => stampProp(trailView(sprites.attacks[piece.look], piece), piece.x, piece.y - liftedBy(piece));

  const liftedBy = ({ look }) => (ALL_LOOKS[look].flies ? FLIGHT_HEIGHT : 0);

  const isRecovering = ({ time, player, stats, over }) => time - player.hitAt < stats.safeTime && !over;

  function drawPlayer(run, x, ground, ended) {
    const { player } = run;
    const y = ground - liftOf(player);
    const sinceHit = run.time - player.hitAt;
    const recovering = isRecovering(run);
    // White the moment you're hit, then blinking for as long as you're safe.
    const flash = recovering && sinceHit < HURT_FLASH;
    if (recovering && !flash && flashes() && Math.floor(sinceHit * 15) % 2 === 1) return;
    const { hero } = sprites.outfit(run.worn);
    stampView(hero, hero.views[heroPicture(run, ended)], x, y, heroFacing(run), flash);
  }

  // Where a charge or a thread will go, at its true width: pale while it still aims, red once it won't turn.
  function drawLane({ map }, { x, y, radius: own, habit }) {
    const aims = habit?.stage === 'aim';
    if (!aims && habit?.stage !== 'hold') return;
    const { dirX, dirY, left: far, about } = habit;
    const radius = about.way === 'reel' ? about.area : own;
    for (let at = own; at < far; at += aims ? LANE.aim : LANE.hold) {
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
  function drawBlast({ x, y, area, wait, warned, look, from }) {
    const [inside, pale, strong] = BLASTS[look] ?? BLASTS.fire;
    const part = 1 - wait / warned;
    if (look === 'water') drawCrack(from, { x, y }, part);
    if (look === 'hands') return drawHands(x, y, area, part, part < 0.55 ? pale : strong);
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = inside;
    drawDisc(x, y, Math.round(area * part));
    ctx.globalAlpha = 1;
    drawRing(x, y, area, part < 0.55 ? pale : strong, P.outline[0]);
  }

  // A crack in the ice from one spot to the next. It gets wider until the ice gives way.
  function drawCrack(from, to, part) {
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const [upX, upY] = [(from.y - to.y) / long, (to.x - from.x) / long];
    const steps = 4;
    let last = from;
    for (let i = 1; i <= steps; i++) {
      const off = i === steps ? 0 : (((to.x * 7 + to.y * 3 + i * 41) % 10) - 5) * 0.9;
      const next = { x: from.x + ((to.x - from.x) * i) / steps + upX * off, y: from.y + ((to.y - from.y) * i) / steps + upY * off };
      drawLine(last, next, P.snow[3], 1);
      drawLine(last, next, P.navy[0], 0);
      if (part > 0.4) drawLine(last, next, P.navy[0], -1);
      last = next;
    }
    // Splinters to all sides of it.
    for (let i = 0; i < 5; i++) {
      const angle = i * 1.26 + to.x;
      const reach = 5 + 9 * part;
      drawLine(to, { x: to.x + Math.cos(angle) * reach, y: to.y + Math.sin(angle) * reach }, P.navy[1], 0);
    }
  }

  // The whole floor glows, but for the spots with a cool edge.
  function drawHeat(blast, map) {
    const { x, y, area, wait, warned, holes, hole } = blast;
    drawGlow(map, blast, 1, 1 - wait / warned);
    drawRing(x, y, area, P.red[3], P.outline[0]);
    for (const spot of holes) drawRing(spot.x, spot.y, hole, P.gem[3], P.gem[0]);
  }

  function drawGlow(map, blast, strength, part) {
    const { image, x, y } = heat(map, blast, part);
    ctx.globalAlpha = strength;
    stamp(image, x, y, 0, 0);
    ctx.globalAlpha = 1;
  }

  // How far its breath will reach, and between which two lines: pale at first, red right before it comes.
  function drawBreath({ x, y, radius, habit }) {
    if (habit?.about.way !== 'breathe' || habit.stage !== 'raise') return;
    const { about: { windUp, arc, shot }, age, dirX, dirY } = habit;
    if (age >= windUp) return;
    const middle = Math.atan2(dirY, dirX);
    const far = shot.speed * shot.life;
    const dot = (angle, at) => {
      const [dotX, dotY] = [x + Math.cos(angle) * at, y + Math.sin(angle) * at];
      ctx.fillStyle = P.red[0];
      square(dotX, dotY + 1, LANE.size, LANE.size);
      ctx.fillStyle = age < windUp * 0.55 ? P.linen[3] : P.red[3];
      square(dotX, dotY, LANE.size, LANE.size);
    };
    for (const side of [-0.5, 0.5]) for (let at = radius; at < far; at += LANE.aim) dot(middle + side * arc, at);
    for (let part = -0.5; part <= 0.5; part += LANE.aim / (far * arc)) dot(middle + part * arc, far);
  }

  function drawDisc(x, y, reach) {
    for (let row = -reach; row < reach; row++) {
      const half = Math.round(Math.sqrt(reach * reach - (row + 0.5) ** 2));
      square(x - half, y + row, half * 2, 1);
    }
  }

  // Many of these lie side by side, and what counts is where there are none. So the ground is dark
  // under them from the start, and only the fingers grow.
  function drawHands(x, y, area, part, color) {
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = color;
    drawDisc(x, y, area);
    ctx.globalAlpha = 1;
    FINGERS.forEach((long, i) => {
      const up = Math.round(long * (0.3 + 0.7 * part));
      const left = x + (i - FINGERS.length / 2) * 3;
      ctx.fillStyle = P.mauve[0];
      square(left - 1, y + 2 - up, 4, up + 1);
      ctx.fillStyle = P.mauve[4];
      square(left, y + 3 - up, 2, up - 1);
    });
  }

  // The thread one has you on. One that missed lies there for a moment.
  function drawThread({ x, y, facing, habit }) {
    const { stage, dirX, dirY, left: far, caught } = habit;
    if (stage !== 'reel' && (stage !== 'strike' || caught)) return;
    const from = { x: x + facing * JAWS.away, y: y - JAWS.up };
    const to = caught ? { x: caught.x, y: caught.y - FLIGHT_HEIGHT } : { x: x + dirX * far, y: y + dirY * far };
    drawLine(from, to, P.linen[1], 1);
    drawLine(from, to, P.linen[3], 0);
    if (!caught) stampProp(sprites.lobbed.web.flies[0], to.x, to.y);
  }

  function drawLine(from, to, color, down) {
    ctx.fillStyle = color;
    const steps = Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)));
    for (let i = 0; i <= steps; i++) square(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps + down, 1, 1);
  }

  // Mud, a web, open water, coals or brambles.
  function drawPuddle({ time }, { x, y, left: remains, damage, look }) {
    if (look === 'water') return drawHole(2, { x, y, left: remains });
    const pictures = look === 'coals' ? coalsAt(x, time) : damage > 0 ? sprites.brambles : look === 'web' ? sprites.webs : sprites.puddles;
    ctx.globalAlpha = Math.min(1, remains / DRIES);
    stampProp(pictures[Math.floor(x + y) % pictures.length], x, y);
    ctx.globalAlpha = 1;
  }

  // A hole in the ice: its broken rim, or the water in it. All rims are under all of the water, so
  // holes in a row are one crack.
  function drawHole(part, { x, y, left: remains }) {
    ctx.globalAlpha = Math.min(1, remains / DRIES);
    stampProp(sprites.holes[part + (Math.floor(x * 7 + y * 3) % 3 ? 1 : 0)], x, y);
    ctx.globalAlpha = 1;
  }

  // They glow and go dim again, and not all of them at once.
  function coalsAt(x, time) {
    const bright = Math.floor(time * BURNS + x * 0.1) % 2;
    return [sprites.coals[bright], sprites.coals[2 + bright]];
  }

  // What a boss threw high up or let fall, on its way down to where the mark is. A bud or an egg then
  // stands there and swells.
  function drawLobbed({ time }, { from, x, y, wait, warned, air, look }) {
    const part = (warned - wait) / air;
    const { flies, stands } = sprites.lobbed[look];
    if (part >= 1) return stampProp(stands[Math.min(stands.length - 1, Math.floor((1 - wait / (warned - air)) * stands.length))], x, y);
    const falls = from.x === x && from.y === y;
    const lift = falls ? LOBBED.falls * (1 - part ** 2) : LOBBED.up * (1 - part) + Math.sin(part * Math.PI) * LOBBED.high;
    stampProp(flies[Math.floor(time * LOBBED.beat + x) % flies.length], from.x + (x - from.x) * part, from.y + (y - from.y) * part - lift);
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
  function drawShot({ time }, { look, area, dirX, dirY }, x, y) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = P.outline[0];
    square(x - area, y - 1, area * 2, 3);
    ctx.globalAlpha = 1;
    if (look === 'light') return stampProp(sprites.lights[Math.floor(time * FLICKER + x * 0.02) % sprites.lights.length], x, y - SHOT_HEIGHT / 2);
    if (look === 'crown') return stampProp(sprites.crowns[Math.floor(time * SPIN) % sprites.crowns.length], x, y - SHOT_HEIGHT);
    if (look === 'iron') return stampProp(sprites.irons[Math.floor(time * ROLL + x * 0.03) % sprites.irons.length], x, y - SHOT_HEIGHT);
    if (look === 'snowball') return drawSnowball(time, area, x, y);
    if (look === 'petal') return stampProp(sprites.petals[Math.floor(time * FLUTTER + x * 0.05) % sprites.petals.length], x, y - SHOT_HEIGHT);
    const pictures = sprites.thrown[look];
    if (!pictures) return drawBlob(x, y - SHOT_HEIGHT, area);
    // Red sparks behind it, or it's lost among the crystals on the ground.
    ctx.fillStyle = P.red[3];
    for (const [back, side] of SPARKS) square(x - dirX * back - dirY * side, y - SHOT_HEIGHT - dirY * back + dirX * side, 2, 2);
    const image = knifeFor(pictures, dirX, dirY);
    stamp(image, x, y - SHOT_HEIGHT, image.width / 2, image.height / 2);
  }

  function drawSnowball(time, area, x, y) {
    const size = SNOWBALLS.filter((from) => area >= from).length;
    stampProp(sprites.snowballs[size * 2 + (Math.floor((time * ROLL) / (2 + size) + x * 0.03) % 2)], x, y - area * 0.7);
  }

  // It comes out of the belly of a giant, falls to the ground and burns out, or out of a trunk and
  // blows away.
  function drawFlame({ look, life, lasts }, x, y) {
    const age = 1 - life / lasts;
    const { pictures, up } = BREATHS[look];
    const flames = sprites[pictures];
    stampProp(flames[Math.min(flames.length - 1, Math.floor(age * flames.length))], x, y - SHOT_HEIGHT - up * (1 - age) ** 3);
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
    if (stage === 'daze') drawDazed(run, sprite, x, y, size);
  }

  // Stars go around over the head of one that can't move.
  function drawDazed({ time }, sprite, x, y, size) {
    ctx.fillStyle = P.gold[3];
    for (let i = 0; i < DAZED.dots; i++) {
      const angle = time * DAZED.turn + (i / DAZED.dots) * Math.PI * 2;
      square(x + Math.cos(angle) * DAZED.across * size, y - sprite.feetY - DAZED.up + Math.sin(angle) * 3, 2, 2);
    }
  }

  // The sand over one that moves under it.
  function drawWake({ time }, x, y) {
    stampProp(sprites.wake[Math.floor(time * WAKE) % sprites.wake.length], x, y);
  }

  // How high up its thread one is that climbs, from 0 to 1.
  function climbedOf({ stage, about, age }) {
    if (stage === 'sink') return (age / about.sink) ** 2;
    if (stage === 'under') return 1;
    return stage === 'rise' ? 1 - Math.max(0, 1 - (about.rise - age) / DROPS) ** 2 : 0;
  }

  // All you see of one that is up there is its shadow. It gets darker right before it comes down.
  function drawClimber({ kind, facing, flash, habit }, x, y) {
    const { stage, about, age } = habit;
    const up = climbedOf(habit);
    ctx.globalAlpha = 0.3 + 0.3 * (stage === 'rise' ? age / about.rise : 1 - up);
    ctx.fillStyle = P.outline[0];
    const across = Math.round(about.area * (0.5 + 0.2 * (1 - up)));
    for (let row = -across; row < across; row += 2) square(x - Math.round(Math.sqrt(across ** 2 - row ** 2)), y + row / 2, Math.round(Math.sqrt(across ** 2 - row ** 2)) * 2, 1);
    ctx.globalAlpha = 1;
    if (up >= 1) return;
    const at = y - up * CLIMBS;
    const over = { x: x - facing * 6, y: at - 80 };
    drawLine({ x: over.x, y: top / layout.scale }, over, P.linen[3], 0);
    stampFigure(sprites.hanging[kind], null, x, at, facing, flash > 0);
  }

  // How much of one that goes under the ground, or comes up, is still in it: from 0 to 1.
  function buriedOf({ stage, about, age }) {
    if (about.way !== 'burrow') return 0;
    if (stage === 'sink') return (age / about.sink) ** 2;
    return stage === 'strike' ? Math.max(0, 1 - age / EMERGES) : 0;
  }

  // From here on nothing is drawn below the ground at this spot, until ctx.restore().
  function dig(x, y) {
    const { scale } = layout;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, layout.deviceWidth, Math.round((y + HOLE) * scale) - top);
    ctx.clip();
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
    if (habit?.about.way === 'breathe') return undefined;
    if (habit?.stage === 'reel') return Math.floor(habit.age / REELS) % 2 ? HALF_BACK : DRAWN_BACK;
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
    if (habit?.about.way === 'climb' && habit.stage !== 'strike') return drawClimber(monster, x, y);
    if (isUnder(monster)) return drawWake(run, x, y);
    const buried = habit ? buriedOf(habit) : 0;
    if (buried > 0) dig(x, y);
    if (isInWall(monster)) ctx.globalAlpha = IN_WALL;
    const picture = strikeOf(monster, strike);
    const down = y + buried * DEEPEST;
    const opens = habit?.about.way === 'breathe' && habit.stage === 'raise' && sprites.breathing[kind];
    if (opens) stampView(opens, opens.views[Math.floor(run.time * FLICKER) % opens.views.length], x, down, facing, flash > 0);
    else if (picture !== undefined) stampView(sprite.attack, sprite.attack.views[picture], x, down, facing, flash > 0);
    else {
      // Its own speed sets where in its walk it starts, so they don't all step at once.
      const moves = sprite.flies ? run.time * FLAP : sprite.rooted ? run.time * SWAY : monster.walked;
      const stands = pinned || (!sprite.flies && !sprite.rooted && monster.still > STOPS);
      stampFigure(sprite, stands ? null : (moves + speed * 63) / (elite ? 1.5 : 1), x, down, facing, flash > 0);
    }
    ctx.globalAlpha = 1;
    if (buried > 0) {
      ctx.restore();
      drawWake(run, x, y);
    }
    if (habit) drawHabit(run, monster, sprite, x, y);
    if (pinned) drawDazed(run, sprite, x, y, elite ? 1.5 : 1);
  }

  // A beaten monster is thrown back in a small arc, lands on its side and fades.
  function drawFallen(run, { x, y, kind, elite, facing, dirX, dirY, far, age }) {
    const sprite = sprites.monsters[kind][elite ? 'elite' : 'plain'];
    const flying = Math.min(1, age / LANDS);
    const gone = far * Math.sqrt(flying);
    const lift = far === 0 ? 0 : Math.sin(flying * Math.PI) * 7;
    if (sprite.rooted) {
      dig(x, y);
      stampFigure(sprite, null, x, y + age * DEEPEST, facing, false);
      ctx.restore();
      return drawWake(run, x, y);
    }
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
