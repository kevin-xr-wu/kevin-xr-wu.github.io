// Pick 1 of 3 at a level up. Works by click, tap or the 1, 2 and 3 keys.

import { capital } from './format.js';

const $ = (selector) => document.querySelector(selector);

// Cards take no input at first, so a thumb that was already coming down to steer
// can't pick one.
const WAIT = 0.35;

export function createPerkScreen(onPick) {
  const screen = $('#perks');
  const cards = [...screen.querySelectorAll('button')];
  let readyAt = 0;

  function pick(index) {
    if (screen.hidden || cards[index].hidden || performance.now() < readyAt) return;
    screen.hidden = true;
    onPick(index);
  }

  cards.forEach((card, index) => card.addEventListener('click', () => pick(index)));
  addEventListener('keydown', (event) => {
    const index = ['1', '2', '3'].indexOf(event.key);
    if (index < 0 || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    pick(index);
  });

  return {
    // `perks` are the cards from describeOffer.
    show(title, text, perks) {
      $('#perks-title').textContent = title;
      $('#perks-text').textContent = text;
      cards.forEach((card, index) => {
        const perk = perks[index];
        card.hidden = !perk;
        if (!perk) return;
        const isNew = perk.level === 1;
        const special = perk.isWeapon ? 'weapon' : perk.isMove ? 'move' : null;
        card.classList.toggle('weapon', special !== null);
        card.querySelector('.perk-name').textContent = perk.name;
        card.querySelector('.perk-level').textContent =
          special && isNew ? `New ${special}` : `${special ? `${capital(special)}, level` : 'Level'} ${perk.level} of ${perk.most}`;
        card.querySelector('.perk-text').textContent = perk.text;
      });
      readyAt = performance.now() + WAIT * 1000;
      screen.hidden = false;
      // Not on a card: a held Enter or Space would pick it.
      screen.focus();
    },
    hide() {
      screen.hidden = true;
    },
  };
}
