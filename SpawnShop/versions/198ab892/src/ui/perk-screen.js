// Pick 1 of 3 perks at a level up, or 1 of 2 subclasses for a pet or an ally. Works by
// click, tap or the 1, 2 and 3 keys.

const $ = (selector) => document.querySelector(selector);

// Cards take no input at first, so a thumb that was already coming down to steer
// can't pick one.
const WAIT = 0.35;

// The small line on a card.
function noteFor({ attack, isWeapon, level, most }) {
  if (attack) return `New attack: ${attack}`;
  if (isWeapon && level === 1) return 'New weapon';
  return `${isWeapon ? 'Weapon, level' : 'Level'} ${level} of ${most}`;
}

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
        card.classList.toggle('weapon', Boolean(perk.isWeapon || perk.attack));
        card.querySelector('.perk-name').textContent = perk.name;
        card.querySelector('.perk-level').textContent = noteFor(perk);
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
