// How a trip went: what you brought home, what you lost, and a map of where you got to.

import { LEVELS, areaMap, hasReached } from '../meta/areas.js';
import { RESOURCES } from '../data/resources.js';
import { listBag, putIn } from '../sim/bag.js';
import { formatTime, placeName } from './format.js';
import { createIcon } from './resource.js';

const $ = (selector) => document.querySelector(selector);

const ENDS = {
  home: ['Home again', 'You brought up all you gathered.'],
  died: ['You died', 'You wake up in town. Half of what you gathered is gone.'],
  air: ['Out of oxygen', 'You wake up in town. Half of what you gathered is gone.'],
  left: ['You gave up', 'You made it home, but half of what you gathered is gone.'],
};
const NOTHING = 'You come back with empty hands.';
const EDGE = 5; // percent of the map of areas

export function createEndScreen({ onTown }) {
  const screen = $('#end');
  const on = $('#to-town');
  const drawAreas = createAreaMap($('#areas'));

  on.addEventListener('click', () => {
    screen.hidden = true;
    onTown();
  });

  // One line for each kind, with how many of it you have now and how many are gone.
  function drawHaul(kept, lost) {
    $('#haul').replaceChildren(
      ...listBag(putIn(kept, lost)).map(([id]) => {
        const line = document.createElement('li');
        const count = document.createElement('b');
        count.textContent = kept[id] ?? 0;
        line.append(createIcon(id), RESOURCES[id].name, count);
        if (lost[id]) {
          const gone = document.createElement('s');
          gone.textContent = `${lost[id]} lost`;
          line.append(gone);
        }
        return line;
      }),
    );
  }

  return {
    // `trip` is what endTrip gave.
    show(run, { save, kept, lost, fresh }) {
      const [title, text] = ENDS[run.over];
      const place = placeName(run.floor);
      const empty = listBag(putIn(kept, lost)).length === 0;
      $('#end-title').textContent = title;
      $('#end-text').textContent = empty ? NOTHING : text;
      drawHaul(kept, lost);
      $('#end-till').textContent = save.shop.till > 0 ? `Customers paid ${save.shop.till.toLocaleString('en')} gold. It's waiting in your shop.` : '';
      $('#end-floor').textContent = place === run.floor.name ? `${place}, ${run.depth + 1} of ${LEVELS}` : place;
      $('#end-time').textContent = formatTime(run.time);
      $('#end-kills').textContent = run.kills;
      drawAreas(run.visited, save, fresh);
      screen.hidden = false;
      on.focus({ preventScroll: true }); // so Enter and Space work too
      screen.scrollTop = 0;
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
