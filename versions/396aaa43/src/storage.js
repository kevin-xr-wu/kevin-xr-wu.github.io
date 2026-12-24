// Keeps the save in the browser. If the browser doesn't allow that, the save lasts
// until the page closes.

import { newSave, readSave, writeSave } from './meta/save.js';

const KEY = 'spawnshop-save';

export function createStore() {
  let save = newSave();
  let works = true;

  // From the browser each time, in case the game is open in another tab too.
  function load() {
    try {
      const text = localStorage.getItem(KEY);
      if (text !== null) save = readSave(text);
    } catch {
      works = false;
    }
    return save;
  }

  load();
  return {
    load,
    keep(next) {
      save = next;
      try {
        localStorage.setItem(KEY, writeSave(save));
      } catch {
        works = false;
      }
    },
    get works() {
      return works;
    },
  };
}
