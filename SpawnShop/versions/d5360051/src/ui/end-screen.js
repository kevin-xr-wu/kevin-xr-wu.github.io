// What the run came to. The gold counts up, a map shows where you got to and what is left to
// find, and the way on is to spend the gold.

import { goldEarned } from '../sim/gold.js';
import { NODES } from '../data/nodes.js';
import { LEVELS, areaMap, hasReached, nodesFrom } from '../meta/areas.js';
import { formatTime, placeName } from './format.js';

const $ = (selector) => document.querySelector(selector);

const TITLES = { died: 'You died', time: 'Time ran out', left: 'You left' };
const COUNT_TIME = 0.9; // seconds
const EDGE = 5; // percent of the map of areas

export function createEndScreen({ onAgain, onNodes }) {
  const screen = $('#end');
  const gold = $('#end-gold');
  const nodes = $('#to-nodes');
  let counting = 0;
  const drawAreas = createAreaMap($('#areas'));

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
    // `beaten` lists which of your best results this run beat, and `fresh` the areas you had
    // never been to.
    show(run, save, beaten, fresh) {
      const { coins, reached, total } = goldEarned(run);
      const best = (name) => beaten.includes(name);
      $('#end-title').textContent = TITLES[run.over];
      setRow('#end-floor', placeName(run.floor) === run.floor.name ? `${run.floor.name}, ${run.depth + 1} of ${LEVELS}` : placeName(run.floor), best('depth'));
      setRow('#end-time', formatTime(run.time), false);
      setRow('#end-level', run.level, best('level'));
      setRow('#end-kills', run.kills, best('kills'));
      setRow('#end-coins', coins, false);
      setRow('#end-reached', reached, false);
      drawAreas(run.visited, save, fresh);
      const opened = nodesFrom(fresh).map((id) => NODES[id].name);
      $('#opened').hidden = opened.length === 0;
      $('#opened-names').textContent = opened.join(', ');
      gold.classList.toggle('best', best('gold'));
      countUp(total);
      screen.hidden = false;
      nodes.focus(); // so Enter and Space work too
    },
  };
}

// Every area and what leads where. The way you took is bright, and what you haven't found
// is only a question mark.
function createAreaMap(field) {
  const areas = areaMap();
  // From top to bottom, like the way down. All in percent.
  const middle = ({ column, row, rows }) => [((row + 0.5) / rows) * 100, ((column + 0.5) / LEVELS) * 100];
  const drawing = field.querySelector('svg');
  const lines = areas.flatMap((from) =>
    from.leads.map((to) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      const below = areas.find(({ name }) => name === to);
      const [x1, y1] = middle(from);
      const [x2, y2] = middle(below);
      // One that skips a level goes around whatever is in between.
      const side = x2 < x1 ? EDGE : 100 - EDGE;
      const bends = below.column - from.column > 1 ? [[side, y1], [side, y2]] : [];
      line.setAttribute('points', [[x1, y1], ...bends, [x2, y2]].join(' '));
      drawing.append(line);
      return { line, from: from.name, to };
    }),
  );
  const boxes = areas.map((area) => {
    const box = document.createElement('span');
    const [left, top] = middle(area);
    box.style.left = `${left}%`;
    box.style.top = `${top}%`;
    field.append(box);
    return { box, name: area.name };
  });
  return (visited, save, fresh) => {
    for (const { line, from, to } of lines) line.classList.toggle('taken', visited.some((name, i) => name === from && visited[i + 1] === to));
    for (const { box, name } of boxes) {
      const reached = hasReached(save, name);
      box.textContent = reached ? name : '???';
      box.className = fresh.includes(name) ? 'visited fresh' : visited.includes(name) ? 'visited' : reached ? '' : 'unknown';
    }
  };
}
