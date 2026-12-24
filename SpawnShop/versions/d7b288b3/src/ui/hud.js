// Everything drawn over the canvas while you play. Only touches the page when
// something changed.

import { RUN } from '../data/run.js';
import { STICK_RADIUS } from '../input.js';
import { goldEarned } from '../sim/gold.js';
import { timeLeft } from '../sim/run.js';
import { xpToNext } from '../sim/xp.js';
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
  const hp = $('#hp');
  let showing = null;

  const setHp = setter((text) => {
    const [now, most] = text.split('/').map(Number);
    $('#hp-text').textContent = `HP ${now}`;
    $('#hp-fill').style.transform = `scaleX(${now / most})`;
    hp.classList.toggle('low', now <= most * 0.3);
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
