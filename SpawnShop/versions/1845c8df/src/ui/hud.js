// Everything drawn over the canvas while you play. Only touches the page when
// something changed.

import { BOSSES } from '../data/bosses.js';
import { OXYGEN } from '../data/oxygen.js';
import { HINTS } from '../data/hints.js';
import { STICK_RADIUS } from '../input.js';
import { listBag } from '../sim/bag.js';
import { isLow } from '../sim/run.js';
import { describeCompanion } from '../sim/companions.js';
import { LEVELS } from '../meta/areas.js';
import { formatTime, placeName } from './format.js';
import { createIcon } from './resource.js';

const $ = (selector) => document.querySelector(selector);

function setter(apply) {
  let shown;
  return (value) => {
    if (value === shown) return;
    shown = value;
    apply(value);
  };
}

export function createHud() {
  const hurt = $('#hurt');
  const stick = $('#stick');
  const thumb = $('#thumb');
  let showing = null;
  let arriving = null;

  const hpSetter = (text, fill) => setter((both) => {
    const [now, most] = both.split('/').map(Number);
    text.textContent = `HP ${now}`;
    fill.style.transform = `scaleX(${now / most})`;
    fill.parentElement.classList.toggle('low', now <= most * 0.3);
  });
  const setHp = hpSetter($('#hp-text'), $('#hp-fill'));
  const showPet = setter((on) => ($('#pet').hidden = !on));
  const setPetName = setter((name) => ($('#pet-name').textContent = name));
  const setPetAttacks = setter((names) => ($('#pet-attacks').textContent = names));
  const setPetHp = hpSetter($('#pet-hp-text'), $('#pet-hp-fill'));
  const setOxygen = setter((seconds) => ($('#oxygen-left').textContent = formatTime(seconds)));
  const setTank = setter((part) => ($('#oxygen-fill').style.transform = `scaleX(${part})`));
  const setLow = setter((low) => $('#oxygen').classList.toggle('low', low));
  const setFaint = setter((part) => ($('#faint').style.opacity = part));
  const setCheats = setter((words) => ($('#cheating').textContent = words && `Dev: ${words}`));
  const setFloor = setter((name) => ($('#floor').textContent = name));
  const showBoss = setter((kind) => {
    $('#boss').hidden = !kind;
    $('#boss-name').textContent = BOSSES[kind]?.name ?? '';
  });
  const setBossHp = setter((part) => ($('#boss-hp-fill').style.transform = `scaleX(${part})`));
  const setKills = setter((kills) => ($('#kills').textContent = `${kills} defeated`));
  const setGold = setter((gold) => ($('#gold').textContent = gold.toLocaleString('en')));
  const setInTown = setter((on) => document.body.classList.toggle('in-town', on));
  // What you've gathered on this trip.
  const setBag = setter((text) => {
    const items = JSON.parse(text).map(([id, count]) => {
      const item = document.createElement('li');
      item.append(createIcon(id), count);
      return item;
    });
    $('#bag').replaceChildren(...items);
  });
  // The one about moving has its own words in the page.
  const setHint = setter((id) => {
    $('#hint-move').hidden = id !== 'move';
    $('#hint').hidden = !id || id === 'move';
    $('#hint').textContent = HINTS[id]?.text ?? '';
    $('#oxygen').classList.toggle('pointed', id === 'oxygen');
  });
  const setSign = setter((text) => {
    $('#sign').hidden = !text;
    $('#sign').textContent = text;
  });
  const setSpeed = setter((text) => {
    $('#speed').hidden = !text;
    $('#speed').textContent = text;
  });
  stick.style.setProperty('--radius', `${STICK_RADIUS}px`);

  return {
    setHint, // by its id, or null for none
    setSign, // where the ladder beside you leads, or nothing
    setSpeed,
    setCheats,
    // `gold` is what you have in town, or null on a trip.
    update(run, stickState, gold) {
      setInTown(gold !== null);
      if (gold !== null) setGold(gold);
      setBag(JSON.stringify(listBag(run.bag)));
      setHp(`${Math.ceil(run.player.hp)}/${run.player.maxHp}`);
      setKills(run.kills);
      setOxygen(Math.ceil(run.oxygen));
      setTank(run.tank === Infinity ? 1 : Math.min(1, run.oxygen / run.tank).toFixed(3));
      setLow(isLow(run));
      setFaint(Math.max(0, 1 - run.oxygen / OXYGEN.faint).toFixed(2));
      const place = placeName(run.floor);
      setFloor(gold === null && place === run.floor.name ? `${place}, ${run.depth + 1} of ${LEVELS}` : place);
      const { boss } = run;
      showBoss(boss?.boss.awake ? boss.kind : null);
      if (boss) setBossHp(Math.max(0, boss.hp) / boss.fullHp);
      const { pet } = run;
      showPet(pet !== null);
      if (pet) {
        const { name, attacks } = describeCompanion(pet);
        setPetName(`${name}, level ${pet.level}`);
        setPetAttacks(attacks.join(', '));
        setPetHp(`${Math.ceil(pet.hp)}/${pet.maxHp}`);
      }
      stick.hidden = !stickState;
      if (!stickState) return;
      const { base, thumb: at } = stickState;
      stick.style.transform = `translate(${base.x}px, ${base.y}px)`;
      thumb.style.transform = `translate(${at.x - base.x}px, ${at.y - base.y}px)`;
    },
    flashHurt() {
      hurt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' });
    },
    // A few words in the middle of the screen that fade by themselves.
    say(title, detail = '') {
      $('#notice-title').textContent = title;
      $('#notice-detail').textContent = detail;
      showing?.cancel();
      arriving?.cancel(); // they'd be on top of each other
      showing = $('#notice').animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
        { duration: 2400 },
      );
    },
    fadeIn() {
      $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in' });
    },
    // Your first time in an area. Its name shows in the dark, and then the place around it.
    arrive(name, level, about) {
      $('#arrival-name').textContent = name;
      $('#arrival-level').textContent = level;
      $('#arrival-about').textContent = about;
      showing?.cancel();
      arriving?.cancel();
      arriving = $('#arrival').animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }],
        { duration: 6000 },
      );
      $('#fade').animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 1800, easing: 'ease-in' });
    },
  };
}
