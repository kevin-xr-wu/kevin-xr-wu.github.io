// The node tree between runs. Drag to look around, tap a node to read about it,
// then buy it.

import { NODES } from '../data/nodes.js';
import { KEYS } from '../input.js';
import { hasReached, isSecret } from '../meta/areas.js';
import { buyNode, goldLeft, nodeState, rankOf } from '../meta/nodes.js';
import { capital, inWords } from './format.js';

const $ = (selector) => document.querySelector(selector);

// In CSS pixels. Column and row 0 are where the first node is.
const STEP = { x: 108, y: 104 };
const EDGE = { x: 66, y: 62 }; // from the outer nodes' middles to the edge of the tree
const DRAG_FROM = 7; // how far a finger or the mouse moves before it's a drag, not a tap
const KEY_STEP = 40; // how far a press of an arrow key looks

const STATUS = { full: 'Owned', locked: 'Locked' };

export function createNodeTree({ store, onStart, onSettings }) {
  const screen = $('#nodes');
  const tree = $('#tree');
  const buy = $('#buy');
  const buttons = new Map();
  const lines = [];
  let save;
  let selected = 'start';

  build();

  buy.addEventListener('click', () => {
    // From the browser's copy, in case another tab has spent gold.
    save = store.load();
    const next = buyNode(save, selected);
    if (next) store.keep((save = next));
    refresh();
    const button = buttons.get(selected);
    if (buy.disabled) button.focus({ preventScroll: true });
    if (next && !calm()) button.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 200);
  });
  $('#start-run').addEventListener('click', () => {
    screen.hidden = true;
    onStart();
  });
  $('#nodes-settings').addEventListener('click', onSettings);
  dragToLook(tree);
  addEventListener('keydown', ({ code }) => {
    if (screen.hidden || !KEYS[code]) return;
    const [x, y] = KEYS[code];
    tree.scrollBy(x * KEY_STEP, y * KEY_STEP);
  });

  function build() {
    const all = Object.values(NODES).map(({ at }) => at);
    const [left, top] = [0, 1].map((axis) => Math.min(...all.map((at) => at[axis])));
    const [right, bottom] = [0, 1].map((axis) => Math.max(...all.map((at) => at[axis])));
    const place = ([col, row]) => [EDGE.x + (col - left) * STEP.x, EDGE.y + (row - top) * STEP.y];
    const field = $('#tree-field');
    const width = EDGE.x * 2 + (right - left) * STEP.x;
    const height = EDGE.y * 2 + (bottom - top) * STEP.y;
    field.style.width = `${width}px`;
    field.style.height = `${height}px`;
    const drawing = field.querySelector('svg');
    drawing.setAttribute('viewBox', `0 0 ${width} ${height}`);

    for (const [id, { name, branch, at, after, costs }] of Object.entries(NODES)) {
      const [x, y] = place(at);
      for (const from of after) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const [fromX, fromY] = place(NODES[from].at);
        for (const [key, value] of Object.entries({ x1: fromX, y1: fromY, x2: x, y2: y })) line.setAttribute(key, value);
        drawing.append(line);
        lines.push({ line, from });
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'node';
      button.dataset.branch = branch;
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      const part = (className, text = '') => {
        const span = document.createElement('span');
        span.className = className;
        span.textContent = text;
        button.append(span);
        return span;
      };
      part('node-name', name);
      const pips = part('pips');
      for (let i = 0; i < costs.length; i++) pips.append(document.createElement('i'));
      part('node-status');
      button.addEventListener('click', () => select(id));
      field.append(button);
      buttons.set(id, button);
    }
  }

  // What an area you haven't found yet opens stays a secret too.
  const isUnknown = ({ area }) => area && isSecret(area) && !hasReached(save, area);

  function select(id) {
    selected = id;
    refresh();
  }

  function refresh() {
    const gold = goldLeft(save);
    $('#nodes-gold').textContent = gold;
    for (const [id, button] of buttons) {
      const state = nodeState(save, id);
      const rank = rankOf(save, id);
      const { costs } = NODES[id];
      const name = isUnknown(NODES[id]) ? '???' : NODES[id].name;
      button.querySelector('.node-name').textContent = name;
      button.dataset.state = state;
      button.classList.toggle('owned', rank > 0);
      button.setAttribute('aria-pressed', id === selected);
      button.setAttribute('aria-label', `${name}, ${describe(id, state, rank, gold)}`);
      [...button.querySelectorAll('.pips i')].forEach((pip, i) => pip.classList.toggle('on', i < rank));
      button.querySelector('.node-status').textContent = STATUS[state] ?? costs[rank];
    }
    for (const { line, from } of lines) line.classList.toggle('open', rankOf(save, from) > 0);

    const node = NODES[selected];
    const state = nodeState(save, selected);
    const rank = rankOf(save, selected);
    const ranks = node.costs.length;
    $('#node-name').textContent = isUnknown(node) ? '???' : node.name;
    $('#node-rank').textContent = ranks > 1 ? `Rank ${rank} of ${ranks}` : '';
    $('#node-text').textContent = isUnknown(node) ? node.clue : node.text;
    $('#node-why').textContent = state === 'ready' ? '' : capital(describe(selected, state, rank, gold));
    // It stays where it is, so the start button next to it never moves.
    buy.disabled = state !== 'ready';
    buy.classList.toggle('priced', !STATUS[state]);
    $('#buy-text').textContent = STATUS[state] ?? 'Buy for';
    $('#buy-cost').textContent = STATUS[state] ? '' : node.costs[rank];
  }

  // Why you can or can't buy it, in words.
  function describe(id, state, rank, gold) {
    const { costs, after, area } = NODES[id];
    if (state === 'full') return costs.length > 1 ? 'you have every rank' : 'you have it';
    if (isUnknown(NODES[id])) return 'go down that ladder and beat what guards it, and this opens when the run ends';
    if (state === 'locked' && area) return `reach ${inWords(area)} first`;
    if (state === 'locked') return `get ${after.map((needed) => NODES[needed].name).join(' or ')} first`;
    if (state === 'dear') return `costs ${costs[rank]} gold, ${costs[rank] - gold} more than you have`;
    return `costs ${costs[rank]} gold`;
  }

  return {
    get open() {
      return !screen.hidden;
    },
    hide() {
      screen.hidden = true;
    },
    // On this node, if you say which.
    show(id = selected) {
      selected = id;
      save = store.load();
      screen.hidden = false;
      $('#no-save').hidden = store.works;
      refresh();
      const { offsetLeft, offsetTop } = buttons.get(selected);
      tree.scrollTo(offsetLeft - tree.clientWidth / 2, offsetTop - tree.clientHeight / 2);
      $('#start-run').focus(); // so Enter and Space start the next run
    },
  };
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Drags the tree with a finger or a mouse. Letting the browser scroll it would lock
// a finger to one direction at a time.
function dragToLook(tree) {
  let from = null;
  let dragged = false;
  tree.addEventListener('pointerdown', (event) => {
    if (from || event.button !== 0) return;
    dragged = false;
    from = { pointer: event.pointerId, x: event.clientX, y: event.clientY, left: tree.scrollLeft, top: tree.scrollTop };
  });
  addEventListener('pointermove', (event) => {
    if (event.pointerId !== from?.pointer) return;
    const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
    if (!dragged && Math.hypot(dx, dy) < DRAG_FROM) return;
    dragged = true;
    tree.classList.add('dragging');
    tree.scrollTo(from.left - dx, from.top - dy);
  });
  const letGo = () => {
    from = null;
    tree.classList.remove('dragging');
  };
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, letGo);
  // The click at the end of a drag isn't meant for the node under it.
  tree.addEventListener('click', (event) => dragged && event.stopPropagation(), true);
}
