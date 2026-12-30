// The pause menu and the settings: one box over the game that shows one page at a time. While
// it's open, nothing behind it can be touched.

const $ = (selector) => document.querySelector(selector);

// What to ask before something that can't be undone.
const QUESTIONS = {
  leave: {
    title: 'Give up this trip?',
    text: 'You wake up in town with half of what you gathered. The rope would take you home with all of it.',
    yes: 'Give up',
    no: 'Keep going',
  },
  erase: {
    title: 'Erase everything?',
    text: 'Your gold, your gear, your storeroom and your maps will be gone, and you start again from nothing. This can’t be undone.',
    yes: 'Erase it all',
    no: 'Keep it',
  },
};

// `settings` is from createSettings, and `cheats` has the same shape. `onLeave`, `onErase` and `onSpeedTest` run once the menu
// has closed.
export function createMenu({ settings, cheats, devTab, onLeave, onErase, onSpeedTest }) {
  const menu = $('#menu');
  const pages = [...menu.querySelectorAll('[data-page]')];
  const switches = [...menu.querySelectorAll('[role="switch"]')].map((button) => {
    const { setting, cheat } = button.dataset;
    return { button, name: setting ?? cheat, from: setting ? settings : cheats };
  });
  const tabs = [...menu.querySelectorAll('[role="tab"]')];
  let trail = []; // the pages you came through, with the one you see last
  let question;

  function turnTo(page) {
    for (const one of pages) one.hidden = one.dataset.page !== page;
    const shown = pages.find((one) => !one.hidden);
    menu.setAttribute('aria-labelledby', shown.querySelector('h1').id);
    shown.querySelector('[data-first]').focus();
  }

  function open(page) {
    trail = [page];
    if (!menu.open) menu.showModal();
    turnTo(page);
  }

  function go(page) {
    trail.push(page);
    turnTo(page);
  }

  function back() {
    trail.pop();
    if (trail.length === 0) menu.close();
    else turnTo(trail.at(-1));
  }

  function ask(id) {
    question = id;
    for (const part of ['title', 'text', 'yes', 'no']) $(`#ask-${part}`).textContent = QUESTIONS[id][part];
    go('ask');
  }

  function showTab(tab) {
    for (const one of tabs) {
      const on = one === tab;
      one.setAttribute('aria-selected', on);
      $(`#${one.getAttribute('aria-controls')}`).hidden = !on;
    }
    $('#dev-said').textContent = '';
    menu.scrollTop = 0;
  }
  for (const tab of tabs) tab.addEventListener('click', () => showTab(tab));
  showTab(tabs[0]);

  for (const { button, name, from } of switches) {
    const show = () => button.setAttribute('aria-checked', from.values[name]);
    button.addEventListener('click', () => {
      from.set(name, !from.values[name]);
      show();
    });
    show();
  }

  $('#resume').addEventListener('click', back);
  $('#to-settings').addEventListener('click', () => go('settings'));
  $('#leave').addEventListener('click', () => ask('leave'));
  $('#erase').addEventListener('click', () => ask('erase'));
  $('#settings-done').addEventListener('click', back);
  $('#ask-no').addEventListener('click', back);
  $('#ask-yes').addEventListener('click', () => {
    menu.close();
    if (question === 'leave') onLeave();
    else onErase();
  });
  $('#speed-test').addEventListener('click', () => {
    menu.close();
    onSpeedTest();
  });
  // Escape goes back a page. P and ` go back to the game.
  menu.addEventListener('cancel', (event) => {
    event.preventDefault();
    back();
  });
  menu.addEventListener('keydown', (event) => {
    if (['KeyP', 'Backquote'].includes(event.code) && !event.repeat && trail[0] === 'pause') menu.close();
    event.stopPropagation(); // or the same press would open it again
  });

  return {
    get open() {
      return menu.open;
    },
    // In town there's no trip to give up, and none that the speed test would end.
    pause(inTown) {
      $('#leave').hidden = inTown;
      $('#speed-test').hidden = !inTown;
      devTab.show(!inTown);
      open('pause');
    },
    // Straight to the dev tab.
    dev(inTown) {
      this.pause(inTown);
      go('settings');
      showTab($('#tab-dev'));
      $('#tab-dev').focus();
    },
    close: () => menu.close(),
  };
}
