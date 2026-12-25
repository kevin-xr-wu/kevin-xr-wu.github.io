// Everything drawn over the canvas while you play. Only touches the page when
// something changed.

import { RUN } from '../data/run.js';
import { STICK_RADIUS } from '../input.js';
import { goldEarned } from '../sim/gold.js';
import { timeLeft } from '../sim/run.js';
import { companionXpToNext } from '../sim/companions.js';
import { xpToNext } from '../sim/xp.js';
import { ALLIES } from '../data/allies.js';
import { PETS } from '../data/pets.js';
import { formatTime } from './format.js';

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

  const hpSetter = (text, fill) => setter((both) => {
    const [now, most] = both.split('/').map(Number);
    text.textContent = `HP ${now}`;
    fill.style.transform = `scaleX(${now / most})`;
    fill.parentElement.classList.toggle('low', now <= most * 0.3);
  });
  const setHp = hpSetter($('#hp-text'), $('#hp-fill'));
  const showPet = setter((on) => ($('#pet').hidden = !on));
  const setPetName = setter((name) => ($('#pet-name').textContent = name));
  const setPetHp = hpSetter($('#pet-hp-text'), $('#pet-hp-fill'));
  const setPetXp = setter((part) => ($('#pet-xp-fill').style.transform = `scaleX(${part})`));
  const allyBars = Object.entries(ALLIES).map(([kind, { name }]) => {
    const bar = document.createElement('div');
    bar.className = 'hp';
    bar.hidden = true;
    const [fill, text] = ['hp-fill', 'hp-text'].map((className) => {
      const part = document.createElement(className === 'hp-fill' ? 'div' : 'span');
      part.className = className;
      return part;
    });
    bar.append(fill, text);
    $('#allies').append(bar);
    return {
      kind,
      show: setter((on) => (bar.hidden = !on)),
      setLevel: setter((level) => (text.textContent = `${name} ${level}`)),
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
  const setFloor = setter((name) => ($('#floor').textContent = name));
  const setKills = setter((kills) => ($('#kills').textContent = `${kills} defeated`));
  const setGold = setter((gold) => ($('#gold').textContent = gold));
  const setLevel = setter((level) => ($('#level').textContent = `Level ${level}`));
  const setXp = setter((part) => ($('#xp-fill').style.transform = `scaleX(${part})`));
  const setHint = setter((on) => ($('#hint').hidden = !on));
  const setSpeed = setter((text) => {
    $('#speed').hidden = !text;
    $('#speed').textContent = text;
  });
  stick.style.setProperty('--radius', `${STICK_RADIUS}px`);

  return {
    setHint,
    setSpeed,
    update(run, stickState) {
      setHp(`${run.player.hp}/${run.player.maxHp}`);
      setKills(run.kills);
      setLevel(run.level);
      setGold(goldEarned(run).coins);
      setXp(run.xp / xpToNext(run.level));
      setClock(Math.ceil(timeLeft(run)));
      setFloor(run.floor.name);
      const { pet } = run;
      showPet(pet !== null);
      if (pet) {
        setPetName(`${PETS[pet.kind].name}, level ${pet.level}`);
        setPetHp(`${Math.ceil(pet.hp)}/${pet.maxHp}`);
        setPetXp(pet.xp / companionXpToNext(pet.level));
      }
      for (const { kind, show, setLevel: setAllyLevel, setHp: setAllyHp } of allyBars) {
        const ally = run.allies.find((one) => one.kind === kind);
        show(Boolean(ally));
        if (!ally) continue;
        setAllyLevel(ally.level);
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
      showing = $('#notice').animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
        { duration: 2400 },
      );
    },
    fadeIn() {
      $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in' });
    },
  };
}
