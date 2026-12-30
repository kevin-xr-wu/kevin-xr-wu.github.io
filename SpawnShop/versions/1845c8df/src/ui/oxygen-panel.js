// The edge of the abyss: where the winch takes you, how much oxygen you take down, and what it
// costs. You pay when you go.

import { OXYGEN } from '../data/oxygen.js';
import { AMOUNTS, buyOxygen, floorsBelow, leastOxygen, mostOxygen, oxygenPrice, rideTo } from '../meta/oxygen.js';
import { formatTime, inWords } from './format.js';
import { createPanel } from './panel.js';

const INSIDE = `
  <div class="floors" data-is="floors" role="group" aria-label="Where to"></div>
  <div class="pick">
    <button type="button" data-is="less" aria-label="Less oxygen">−</button>
    <span class="amount"><i class="tank"></i><strong data-is="amount" role="status"></strong></span>
    <button type="button" data-is="more" aria-label="More oxygen">+</button>
  </div>
  <input type="range" step="1" data-is="slider" aria-label="Oxygen" />
  <p class="next" data-is="next"></p>
  <p data-is="about"></p>
  <button type="button" class="main" data-is="go">Go down <span class="gold" data-is="cost"><i class="coin"></i><span data-is="price"></span></span></button>`;

const amount = (number) => number.toLocaleString('en');

// `onGo` gets the floor you go to and how many seconds of oxygen you bring. They're paid for by then.
export function createOxygenPanel({ store, onGo, onClose }) {
  const panel = createPanel({ name: 'oxygen-shop', title: 'The abyss', store, onOpen, onClose });
  panel.body.innerHTML = INSIDE;
  const part = Object.fromEntries([...panel.body.querySelectorAll('[data-is]')].map((one) => [one.dataset.is, one]));
  // The same as last time, if you can still pay for it.
  let floor = floorsBelow(store.load())[0];
  let wanted = OXYGEN.free;

  function onOpen() {
    const save = store.load();
    const floors = floorsBelow(save);
    const most = mostOxygen(save);
    if (!floors.includes(floor) || leastOxygen(floor) > most) pick(floors[0]);
    part.floors.hidden = floors.length === 1;
    part.floors.replaceChildren(...floors.map((name) => floorButton(name, most)));
    choose(wanted);
  }

  function floorButton(name, most) {
    const button = document.createElement('button');
    const price = oxygenPrice(leastOxygen(name));
    button.type = 'button';
    button.dataset.floor = name;
    button.disabled = leastOxygen(name) > most;
    button.innerHTML = '<span></span><small></small>';
    button.firstChild.textContent = name;
    button.lastChild.textContent = price ? `from ${amount(price)} gold` : 'free';
    button.addEventListener('click', () => {
      pick(name);
      choose(wanted);
    });
    return button;
  }

  // You keep as much oxygen for when you're there.
  function pick(name) {
    wanted += rideTo(name) - rideTo(floor);
    floor = name;
  }

  function choose(seconds) {
    const save = store.load();
    const least = leastOxygen(floor);
    const most = mostOxygen(save);
    const ride = rideTo(floor);
    wanted = Math.min(most, Math.max(least, seconds));
    const price = oxygenPrice(wanted);
    const next = AMOUNTS[AMOUNTS.indexOf(wanted) + 1];
    part.amount.textContent = formatTime(wanted);
    part.less.disabled = wanted === least;
    part.more.disabled = wanted === most;
    part.slider.min = AMOUNTS.indexOf(least);
    part.slider.max = AMOUNTS.indexOf(most);
    part.slider.value = AMOUNTS.indexOf(wanted);
    part.slider.disabled = most === least;
    part.slider.setAttribute('aria-valuetext', `${formatTime(wanted)}, ${amount(price)} gold`);
    part.next.textContent = describeNext(next && oxygenPrice(next) - price, save.gold - price, save.shop.till);
    const about = ride ? `The way down to ${inWords(floor)} takes ${formatTime(ride)}, so you have ${formatTime(wanted - ride)} when you get there.` : 'The first minute is free.';
    part.about.textContent = `${about} Climb back up a rope before it runs out, or you lose half of what you gathered.`;
    for (const button of part.floors.children) button.setAttribute('aria-pressed', button.dataset.floor === floor);
    part.price.textContent = amount(price);
    part.cost.hidden = price === 0;
  }

  part.slider.addEventListener('input', () => choose(AMOUNTS[part.slider.value]));
  part.less.addEventListener('click', () => choose(wanted - OXYGEN.step));
  part.more.addEventListener('click', () => choose(wanted + OXYGEN.step));
  part.go.addEventListener('click', () => {
    const paid = buyOxygen(store.load(), wanted);
    if (!paid) return choose(wanted); // only if the gold went somewhere else, such as another tab
    store.keep(paid);
    panel.close();
    onGo({ floor, oxygen: wanted });
  });

  return {
    get open() {
      return panel.open;
    },
    show() {
      panel.show();
      part.go.focus(); // so Enter takes you straight down
    },
  };
}

// What one step more costs, with this much gold left over and this much still in your shop.
function describeNext(cost, left, till) {
  if (!cost) return 'You can’t carry more than this';
  if (cost > left) {
    const need = `You need ${amount(cost - left)} more gold for ${OXYGEN.step} more seconds`;
    return till > 0 ? `${need}. There’s ${amount(till)} waiting in your shop` : need;
  }
  return `${OXYGEN.step} more seconds cost ${amount(cost)} gold`;
}
