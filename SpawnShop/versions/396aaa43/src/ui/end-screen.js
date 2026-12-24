// What the run came to. The gold counts up, and the way on is to spend it.

import { goldEarned } from '../sim/gold.js';
import { formatTime } from './format.js';

const $ = (selector) => document.querySelector(selector);

const TITLES = { died: 'You died', time: 'Time ran out' };
const COUNT_TIME = 0.9; // seconds

export function createEndScreen({ onAgain, onNodes }) {
  const screen = $('#end');
  const gold = $('#end-gold');
  const nodes = $('#to-nodes');
  let counting = 0;

  const leave = (then) => () => {
    screen.hidden = true;
    cancelAnimationFrame(counting);
    then();
  };
  $('#again').addEventListener('click', leave(onAgain));
  nodes.addEventListener('click', leave(onNodes));

  function countUp(total) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void (gold.textContent = total);
    const from = performance.now();
    const next = (now) => {
      const part = Math.min(1, Math.max(0, now - from) / 1000 / COUNT_TIME);
      gold.textContent = Math.round(total * (1 - (1 - part) ** 3)); // quick, then slowing down
      if (part < 1) counting = requestAnimationFrame(next);
    };
    gold.textContent = 0;
    counting = requestAnimationFrame(next);
  }

  function setRow(id, text, isBest) {
    $(id).textContent = text;
    $(id).classList.toggle('best', isBest);
  }

  return {
    // `beaten` lists which of your best results this run beat.
    show(run, beaten = []) {
      const { coins, reached, total } = goldEarned(run);
      const best = (name) => beaten.includes(name);
      $('#end-title').textContent = TITLES[run.over];
      setRow('#end-floor', `${run.floor.name}, floor ${run.depth + 1} of ${run.floors.length}`, best('depth'));
      setRow('#end-time', formatTime(run.time), false);
      setRow('#end-level', run.level, best('level'));
      setRow('#end-kills', run.kills, best('kills'));
      setRow('#end-coins', coins, false);
      setRow('#end-reached', reached, false);
      gold.classList.toggle('best', best('gold'));
      countUp(total);
      screen.hidden = false;
      nodes.focus(); // so Enter and Space work too
    },
  };
}
