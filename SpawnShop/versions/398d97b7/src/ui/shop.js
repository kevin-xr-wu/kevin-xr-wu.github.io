// Your shop: what customers paid while you were away, and everything you have, with how much of it
// is for sale and at what price.

import { RESOURCES } from '../data/resources.js';
import { chanceOf, emptyTill, forSale, priceOf, putAllOut, putOut, setPrice, usualPrice } from '../meta/shop.js';
import { listBag } from '../sim/bag.js';
import { createPanel } from './panel.js';
import { createIcon } from './resource.js';

// What to expect at a price, from the most likely to sell to the least.
const OUTLOOK = [
  [1, 'All of it sells on your next trip'],
  [0.7, 'Most of it sells on your next trip'],
  [0.4, 'About half sells on your next trip'],
  [0.001, 'Only a little sells on your next trip'],
  [0, 'Nobody pays that much'],
];

const amount = (number) => number.toLocaleString('en');

const button = (text, act) => {
  const made = document.createElement('button');
  made.type = 'button';
  made.textContent = text;
  made.addEventListener('click', act);
  return made;
};

export function createShop({ store, onClose }) {
  const panel = createPanel({ name: 'shop', title: 'Your shop', store, onOpen: draw, onClose });
  const said = document.createElement('p');
  said.setAttribute('role', 'status');
  const till = button('', collect);
  till.className = 'main';
  const every = button('Put everything out', () => {
    store.keep(putAllOut(store.load()));
    draw();
    every.focus();
  });
  const counter = document.createElement('div');
  counter.className = 'counter';
  counter.append(said, till, every);
  const list = document.createElement('ul');
  list.className = 'wares';
  panel.body.append(counter, list);

  function collect() {
    const { shop } = store.load();
    store.keep(emptyTill(store.load()));
    panel.showGold();
    draw();
    said.textContent = `You collect ${amount(shop.till)} gold.`;
    panel.focusFirst();
  }

  function draw() {
    const save = store.load();
    const wares = listBag(save.store);
    said.textContent = greet(save, wares);
    till.hidden = save.shop.till === 0;
    till.textContent = `Collect ${amount(save.shop.till)} gold`;
    every.hidden = wares.length === 0;
    list.replaceChildren(...wares.map(([id, count]) => createRow(store, id, count)));
  }

  return {
    get open() {
      return panel.open;
    },
    show: panel.show,
  };
}

// The first thing you're told.
function greet({ shop }, wares) {
  if (shop.till > 0) return `Customers bought ${inOneLine(listBag(shop.sold).map(([id, count]) => `${amount(count)} ${RESOURCES[id].name.toLowerCase()}`))}.`;
  if (wares.length === 0) return 'Your shelves are empty. Bring something up from the abyss.';
  return 'Put out what you want to sell, and keep what the blacksmith needs. Customers come while you’re in the abyss.';
}

const inOneLine = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]);

// One kind of resource: how many you have, how many of them are for sale, and for how much.
function createRow(store, id, count) {
  const { name } = RESOURCES[id];
  const row = document.createElement('li');
  row.innerHTML = `
    <span class="ware-name"></span>
    <input type="range" min="0" step="1" />
    <span class="ware-count"></span>
    <span class="ware-price"><button type="button">−</button><span class="gold"><i class="coin"></i><span></span></span><button type="button">+</button></span>
    <small></small>`;
  row.prepend(createIcon(id));
  const slider = row.querySelector('input');
  const [less, more] = row.querySelectorAll('button');
  const usual = usualPrice(id);
  const step = Math.max(1, Math.round(usual / 10));
  row.querySelector('.ware-name').textContent = name;
  slider.max = count;
  slider.setAttribute('aria-label', `${name} for sale`);
  less.setAttribute('aria-label', `Ask less for ${name.toLowerCase()}`);
  more.setAttribute('aria-label', `Ask more for ${name.toLowerCase()}`);

  function show() {
    const save = store.load();
    const out = forSale(save, id);
    const price = priceOf(save, id);
    slider.value = out;
    slider.setAttribute('aria-valuetext', `${amount(out)} of ${amount(count)}`);
    row.classList.toggle('out', out > 0);
    row.querySelector('.ware-count').textContent = `${amount(out)} of ${amount(count)}`;
    row.querySelector('.gold span').textContent = amount(price);
    row.querySelector('small').textContent = describe(save, out);
    less.disabled = price - step < 1;
    more.disabled = chanceOf(save, id) === 0;
  }

  function describe(save, out) {
    const asks = priceOf(save, id);
    const chance = chanceOf(save, id);
    if (chance > 0 && out === 0) return 'Not for sale';
    const outlook = OUTLOOK.find(([least]) => chance >= least)[1];
    if (chance < 1) return outlook;
    return `${outlook}, for ${amount(out * asks)}${asks < usual ? `. People would pay ${amount(usual)} for one` : ''}`;
  }

  const change = (act) => {
    store.keep(act(store.load()));
    show();
  };
  slider.addEventListener('input', () => change((save) => putOut(save, id, Number(slider.value))));
  less.addEventListener('click', () => change((save) => setPrice(save, id, priceOf(save, id) - step)));
  more.addEventListener('click', () => change((save) => setPrice(save, id, priceOf(save, id) + step)));
  show();
  return row;
}
