// The blacksmith: what you can make from what you bring up, and what you wear. You pick a slot,
// then a piece, and see it on yourself before you pay for it.

import { GEAR, SLOTS, nameOf } from '../data/gear.js';
import { RESOURCES } from '../data/resources.js';
import { STATS } from '../data/stats.js';
import { changesFrom, forge, levelOf, nextOf, tryOn, wear, wornBy } from '../meta/gear.js';
import { canPay } from '../meta/pay.js';
import { cutFrames, pixelColor, readPixels, writePixels } from '../render/art.js';
import { createDresser, dye, dyeWeapon, outfitKey } from '../render/outfit.js';
import { HERO } from '../render/poses.js';
import { handFrom } from '../sim/hand.js';
import { workOut } from '../sim/stats.js';
import { describeLevel } from './gear-words.js';
import { createPanel } from './panel.js';
import { createIcon } from './resource.js';

const MIRROR = { left: 6, top: 6, width: 94, height: 68 }; // the part of a picture of you that has something in it

const INSIDE = `
  <div class="slots" role="group" aria-label="What you wear" data-is="slots"></div>
  <div class="pieces" role="group" data-is="pieces"></div>
  <div class="fitting">
    <canvas width="${MIRROR.width}" height="${MIRROR.height}" data-is="mirror" aria-hidden="true"></canvas>
    <dl class="numbers" data-is="numbers"></dl>
  </div>
  <div class="piece">
    <h2 data-is="name"></h2>
    <p role="status" data-is="said"></p>
    <p data-is="about"></p>
    <ol class="levels" data-is="levels"></ol>
  </div>
  <div class="deal">
    <ul class="cost" data-is="cost"></ul>
    <div class="deal-buttons">
      <button type="button" class="main" data-is="make"></button>
      <button type="button" data-is="wear"></button>
    </div>
  </div>`;

const SLOT_NAMES = { weapon: 'Weapon', helmet: 'Helmet', armor: 'Armor', gloves: 'Gloves', shoes: 'Shoes' };
const SHOWS_OFF = [...Array(10).fill(HERO.carry), HERO.windUp, HERO.windUp, HERO.release, HERO.release, HERO.follow]; // a swing now and then
const RATE = 'Attacks';
const BEAT = 130; // milliseconds for each picture

const amount = (number) => number.toLocaleString('en');
const inSlot = (slot) => Object.keys(GEAR).filter((id) => GEAR[id].slot === slot);

export function createSmith({ store, art, calm = false, onClose }) {
  const panel = createPanel({ name: 'smith', title: 'The blacksmith', store, onOpen: open, onClose: close });
  panel.body.innerHTML = INSIDE;
  const part = Object.fromEntries([...panel.body.querySelectorAll('[data-is]')].map((one) => [one.dataset.is, one]));
  const dress = createDresser(art);
  const pictures = cutFrames(art['gear-icons'], Object.keys(GEAR).length).map(readPixels);
  let slot = SLOTS[0];
  let piece = null; // the one you look at
  let shown = { key: null, frames: [] }; // you, in what you wear or try on
  let beat = 0;
  let timer = null;

  part.make.addEventListener('click', () => {
    const before = levelOf(store.load(), piece);
    if (!change((save) => forge(save, piece))) return;
    const made = slot === 'weapon' ? 'Made, and it’s in your hand now' : 'Made, and you’re wearing it now';
    part.said.textContent = before === 0 ? made : `Improved to level ${before + 1}`;
  });
  part.wear.addEventListener('click', () => {
    change((save) => wear(save, piece));
    part.said.textContent = '';
  });

  function open() {
    piece = wornIn(slot);
    part.said.textContent = '';
    draw();
    if (!calm) timer = setInterval(() => showYou(++beat), BEAT);
  }

  function close() {
    clearInterval(timer);
    onClose();
  }

  const wornIn = (one) => store.load().gear.worn[one] ?? inSlot(one)[0];

  // False if it can't be done, for example because another tab spent the gold.
  function change(act) {
    const save = act(store.load());
    if (save) store.keep(save);
    const pressed = document.activeElement;
    panel.showGold();
    draw();
    if (pressed.disabled || pressed.hidden) part.pieces.querySelector('[aria-pressed=true]').focus();
    return Boolean(save);
  }

  function look(at) {
    piece = at;
    slot = GEAR[at].slot;
    part.said.textContent = '';
    draw();
  }

  function draw() {
    const save = store.load();
    const level = levelOf(save, piece);
    const next = nextOf(save, piece);
    const { about, levels } = GEAR[piece];
    fill(part.slots, SLOTS.map((one) => slotButton(save, one)));
    fill(part.pieces, inSlot(slot).map((id) => pieceButton(save, id)));
    part.pieces.setAttribute('aria-label', SLOT_NAMES[slot]);
    part.name.textContent = nameOf(piece, Math.max(1, level));
    part.about.textContent = `${about}.`;
    part.levels.replaceChildren(...levels.map((one, i) => levelLine(one, i, level)));

    const isWorn = save.gear.worn[slot] === piece;
    part.cost.replaceChildren(...(next ? costOf(save, next.cost) : []));
    part.make.hidden = !next;
    part.make.textContent = level === 0 ? 'Make it' : 'Improve it';
    part.make.disabled = !next || !canPay(save, next.cost);
    part.wear.hidden = level === 0 || (isWorn && slot === 'weapon');
    part.wear.textContent = isWorn ? 'Take it off' : slot === 'weapon' ? 'Use this one' : 'Put it on';

    const worn = wornBy(tryOn(save, piece));
    if (shown.key !== outfitKey(worn)) shown = { key: outfitKey(worn), frames: dress(worn).map(writePixels) };
    showYou(beat);
    part.numbers.replaceChildren(...numbersOf(save, tryOn(save, piece)));
  }

  function showYou(at) {
    const ctx = part.mirror.getContext('2d');
    ctx.clearRect(0, 0, MIRROR.width, MIRROR.height);
    ctx.drawImage(shown.frames[SHOWS_OFF[at % SHOWS_OFF.length]], -MIRROR.left, -MIRROR.top);
  }

  function slotButton(save, one) {
    const id = save.gear.worn[one];
    const button = pickButton(one === slot, () => look(one === slot ? piece : wornIn(one)));
    button.append(createPicture(id ?? inSlot(one)[0], id ? levelOf(save, id) : 0), SLOT_NAMES[one]);
    if (inSlot(one).some((each) => canImprove(save, each))) button.append(createSpark());
    return button;
  }

  function pieceButton(save, id) {
    const level = levelOf(save, id);
    const button = pickButton(id === piece, () => look(id));
    const pips = document.createElement('span');
    pips.className = 'pips';
    pips.append(...GEAR[id].levels.map((_, i) => Object.assign(document.createElement('i'), { className: i < level ? 'on' : '' })));
    const worn = save.gear.worn[slot] === id;
    button.append(createPicture(id, level), pips);
    button.classList.toggle('worn', worn);
    button.setAttribute('aria-label', `${nameOf(id, Math.max(1, level))}, ${level === 0 ? 'not made yet' : `level ${level} of ${GEAR[id].levels.length}`}${worn ? ', worn' : ''}`);
    if (canImprove(save, id)) button.append(createSpark());
    return button;
  }

  // One you haven't made yet is only an outline.
  function createPicture(id, level) {
    const picture = pictures[Object.keys(GEAR).indexOf(id)];
    const made = { id, level: Math.max(1, level) };
    const dyed = GEAR[id].slot === 'weapon' ? dyeWeapon(picture, made) : dye(picture, made);
    const canvas = level > 0 ? writePixels(dyed) : writePixels({ ...dyed, pixels: dyed.pixels.map((pixel) => pixel && pixelColor('#51618a')) });
    canvas.className = 'gear-icon';
    return canvas;
  }

  return panel;
}

const canImprove = (save, id) => {
  const next = nextOf(save, id);
  return Boolean(next) && canPay(save, next.cost);
};

function pickButton(isPicked, act) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-pressed', isPicked);
  button.addEventListener('click', act);
  return button;
}

// Says that you have what it takes to make or improve something here.
function createSpark() {
  const spark = document.createElement('b');
  spark.className = 'spark';
  spark.setAttribute('aria-label', 'you can make something here');
  return spark;
}

// New buttons in the place of the old ones, without losing the one that has the focus.
function fill(place, buttons) {
  const at = [...place.children].indexOf(document.activeElement);
  place.replaceChildren(...buttons);
  if (at >= 0) buttons[at]?.focus();
}

function levelLine(level, i, have) {
  const line = document.createElement('li');
  line.className = i < have ? 'have' : i === have ? 'next' : '';
  line.textContent = describeLevel(level);
  return line;
}

function costOf(save, { gold, items }) {
  const line = (icon, name, has, needs, from = '') => {
    const one = document.createElement('li');
    one.className = has >= needs ? '' : 'short';
    const count = document.createElement('b');
    count.textContent = `${amount(Math.min(has, 9999))} / ${amount(needs)}`;
    const more = document.createElement('small');
    more.textContent = has >= needs || !from ? name : `${name}, ${from}`;
    one.append(icon, count, more);
    return one;
  };
  const coin = Object.assign(document.createElement('i'), { className: 'coin' });
  const needed = Object.entries(items).map(([id, needs]) => line(createIcon(id), RESOURCES[id].name, save.store[id] ?? 0, needs, RESOURCES[id].floor));
  return [...(gold > 0 ? [line(coin, 'Gold', save.gold, gold)] : []), ...needed];
}

// Your numbers with the piece on, and how much that changes.
function numbersOf(save, tried) {
  const [now, then] = [save, tried].map((one) => {
    const stats = workOut(STATS, changesFrom(one));
    const hand = handFrom(one.gear.worn.weapon, stats);
    return { HP: stats.maxHp, Armor: stats.armor, Damage: hand.damage, [RATE]: 1 / hand.cooldown, Speed: Math.round(stats.speed) };
  });
  return Object.entries(then).flatMap(([name, value]) => {
    const rounded = (number) => (name === RATE ? `${number.toFixed(1)} / s` : amount(number));
    const term = document.createElement('dt');
    term.textContent = name;
    const number = document.createElement('dd');
    number.textContent = rounded(value);
    if (rounded(value) !== rounded(now[name])) number.className = value > now[name] ? 'better' : 'worse';
    return [term, number];
  });
}
