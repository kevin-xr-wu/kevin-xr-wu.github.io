// Everything drawn over the canvas while you play. Only touches the page when
// something changed.

import { BOSSES } from '../data/bosses.js';
import { RUN } from '../data/run.js';
import { HINTS } from '../data/hints.js';
import { STICK_RADIUS } from '../input.js';
import { goldEarned } from '../sim/gold.js';
import { timeLeft } from '../sim/run.js';
import { companionXpToNext, describeCompanion } from '../sim/companions.js';
import { xpToNext } from '../sim/xp.js';
import { LEVELS } from '../meta/areas.js';
import { ALLIES } from '../data/allies.js';
import { formatTime, placeName } from './format.js';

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
  const setPetXp = setter((part) => ($('#pet-xp-fill').style.transform = `scaleX(${part})`));
  const allyBars = Object.keys(ALLIES).map((kind) => {
    const ally = document.createElement('div');
    ally.hidden = true;
    const bar = document.createElement('div');
    bar.className = 'hp';
    const attacks = document.createElement('span');
    attacks.className = 'attacks';
    const [fill, text] = ['hp-fill', 'hp-text'].map((className) => {
      const part = document.createElement(className === 'hp-fill' ? 'div' : 'span');
      part.className = className;
      return part;
    });
    bar.append(fill, text);
    ally.append(bar, attacks);
    $('#allies').append(ally);
    return {
      kind,
      show: setter((on) => (ally.hidden = !on)),
      setName: setter((name) => (text.textContent = name)),
      setAttacks: setter((names) => (attacks.textContent = names)),
      setHp: setter((part) => {
        fill.style.transform = `scaleX(${part})`;
        bar.classList.toggle('low', part <= 0.3);
      }),
    };
  });
  const setClock = setter((seconds) => {
    $('#clock').textContent = formatTime(seconds);
    $('#clock').classList.toggle('late', seconds <= RUN.warning);
  });
  const setCheats = setter((words) => ($('#cheating').textContent = words && `Dev: ${words}`));
  const setFloor = setter((name) => ($('#floor').textContent = name));
  const showBoss = setter((kind) => {
    $('#boss').hidden = !kind;
    $('#boss-name').textContent = BOSSES[kind]?.name ?? '';
  });
  const setBossHp = setter((part) => ($('#boss-hp-fill').style.transform = `scaleX(${part})`));
  const setKills = setter((kills) => ($('#kills').textContent = `${kills} defeated`));
  const setGold = setter((gold) => ($('#gold').textContent = gold));
  const setLevel = setter((level) => ($('#level').textContent = `Level ${level}`));
  const setXp = setter((part) => ($('#xp-fill').style.transform = `scaleX(${part})`));
  // The one about moving has its own words in the page.
  const setHint = setter((id) => {
    $('#hint-move').hidden = id !== 'move';
    $('#hint').hidden = !id || id === 'move';
    $('#hint').textContent = HINTS[id]?.text ?? '';
    $('#clock').classList.toggle('pointed', id === 'clock');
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
    update(run, stickState) {
      setHp(`${Math.ceil(run.player.hp)}/${run.player.maxHp}`);
      setKills(run.kills);
      setLevel(run.level);
      setGold(goldEarned(run).coins);
      setXp(run.xp / xpToNext(run.level));
      setClock(Math.ceil(timeLeft(run)));
      const place = placeName(run.floor);
      setFloor(place === run.floor.name ? `${place}, ${run.depth + 1} of ${LEVELS}` : place);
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
        setPetXp(pet.xp / companionXpToNext(pet.level));
      }
      for (const { kind, show, setName, setAttacks, setHp: setAllyHp } of allyBars) {
        const ally = run.allies.find((one) => one.kind === kind);
        show(Boolean(ally));
        if (!ally) continue;
        const { name, attacks } = describeCompanion(ally);
        setName(`${name} ${ally.level}`);
        setAttacks(attacks.join(', '));
        setAllyHp(ally.hp / ally.maxHp);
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
    arrive(name, level, about, opens) {
      $('#arrival-name').textContent = name;
      $('#arrival-level').textContent = level;
      $('#arrival-about').textContent = about;
      $('#arrival-opens').textContent = opens;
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
