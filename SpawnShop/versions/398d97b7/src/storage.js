// Keeps the save in the browser. If the browser doesn't allow that, the save lasts
// until the page closes.

import { readSettings } from './meta/settings.js';
import { isFromBeforeTown, newSave, readSave, writeSave } from './meta/save.js';

const KEY = 'spawnshop-save';
const SETTINGS_KEY = 'spawnshop-settings';
const BEFORE_TOWN = 'spawnshop-save-3'; // a copy of the last save that had nodes, in case it's ever wanted

export function createStore() {
  let save = newSave();
  let works = true;

  // From the browser each time, in case the game is open in another tab too.
  function load() {
    try {
      const text = localStorage.getItem(KEY);
      if (text !== null) save = readSave(text);
      if (isFromBeforeTown(text) && localStorage.getItem(BEFORE_TOWN) === null) localStorage.setItem(BEFORE_TOWN, text);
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

export function createSettings(defaults) {
  let text = null;
  try {
    text = localStorage.getItem(SETTINGS_KEY);
  } catch {
    // They last until the page closes.
  }
  const values = readSettings(text, defaults);
  return {
    values,
    set(name, value) {
      values[name] = value;
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(values));
      } catch {
        // As above.
      }
    },
  };
}
