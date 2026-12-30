// The dev tab in the settings: shortcuts for trying things out. The switches are part of the
// menu, and the buttons are made here.

import { CHEATS, DEV } from '../data/dev.js';
import { FLOORS } from '../data/floors.js';
import { PETS } from '../data/pets.js';
import * as saves from '../meta/dev.js';
import * as dev from '../sim/dev.js';
import { listPlaces, placeIn } from '../sim/stages.js';
import { placeName } from './format.js';

const $ = (selector) => document.querySelector(selector);
// Where a floor starts once nothing guards it any more.
const pastGuard = ({ guard, stages }) => (guard ? null : stages?.[0].id);
const amount = (number) => number.toLocaleString('en');

// Each button is [its words, what it does, what it says after]. The ones for a run change it,
// and the others give the save they make.
const FOR_RUN = {
  'Go to': FLOORS.map((floor) => [floor.name, (run) => dev.goTo(run, floor.name, pastGuard(floor))]),
  'Go to a stage or a boss': FLOORS.flatMap((floor) =>
    listPlaces(floor).filter(({ id }) => id).map(({ id }) => [placeName(placeIn(floor, id)), (run) => dev.goTo(run, floor.name, id)]),
  ),
  You: [
    [`+${DEV.resources} of what's here`, (run) => dev.fillBag(run, DEV.resources), 'It’s in your bag'],
    ['Full HP', dev.heal],
    ['Die', dev.fall, 'It happens when you go on'],
  ],
  'With you': Object.entries(PETS).map(([kind, { name }]) => [name, (run) => dev.givePet(run, kind), `${name} is with you`]),
  'This floor': [
    ['Show the map', dev.showMap, 'It’s all on the minimap, and stays there on later trips'],
    ['Defeat everyone', dev.defeatAll, 'It happens when you go on'],
    ['Call an elite', dev.callElite, 'It comes when you go on'],
    ['Weaken the boss', dev.weakenBoss, 'Once until it’s angry, and twice until it’s nearly beaten'],
  ],
  Oxygen: [
    [`+${DEV.oxygen} seconds`, (run) => dev.addOxygen(run, DEV.oxygen)],
    [`${DEV.lastOxygen} seconds left`, (run) => dev.leaveOxygen(run, DEV.lastOxygen)],
  ],
};

const FOR_SAVE = {
  Gold: DEV.gold.map((gold) => [`+${amount(gold)}`, (save) => saves.addGold(save, gold)]),
  'In town': [
    [`+${DEV.resources} of everything`, (save) => saves.fillStore(save, DEV.resources)],
    ['Own all gear at its best', saves.ownEverything],
    ['Back to your first gear', saves.forgetGear],
  ],
  Progress: [
    ['Find every area', saves.findAreas],
    ['Forget the areas', saves.forgetAreas, 'You can reach each of them for the first time again'],
    ['Bring the hints back', saves.bringHintsBack, 'They come the next time you’re in each place'],
  ],
};

// `inTest` says if the speed test is on, which can't be changed. `onRun` gets a change for the trip
// and whether to go straight on with it, and `onSave` one for the save. It gives the new save.
export function createDevTab({ inTest, onRun, onSave }) {
  const forRun = $('#dev-run');
  const said = $('#dev-said');

  for (const [id, { name }] of Object.entries(CHEATS)) {
    const cheat = document.createElement('button');
    cheat.type = 'button';
    cheat.setAttribute('role', 'switch');
    cheat.dataset.cheat = id;
    cheat.textContent = name;
    $('#cheats').append(cheat);
  }

  function addGroups(place, groups, act) {
    for (const [title, buttons] of Object.entries(groups)) {
      const heading = document.createElement('h2');
      heading.textContent = title;
      const row = document.createElement('div');
      row.className = 'chips';
      for (const [words, change, after = 'Done'] of buttons) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = words;
        button.addEventListener('click', () => act(change, `${words}: ${after}`, title));
        row.append(button);
      }
      place.append(heading, row);
    }
  }
  addGroups($('#dev-save'), FOR_SAVE, (change, words, title) => {
    const save = onSave(change);
    said.textContent = title === 'Gold' ? `You have ${amount(save.gold)} gold` : words;
  });
  addGroups(forRun, FOR_RUN, (change, words, title) => {
    said.textContent = words;
    onRun(change, title.startsWith('Go to'));
  });
  // Going somewhere works from town too. Everything else needs a trip to change.
  const onlyOnTrip = [...forRun.children].filter((_, i) => Object.keys(FOR_RUN)[i >> 1].startsWith('Go to') === false);

  return {
    // `onTrip` says if there's a trip to change.
    show(onTrip) {
      forRun.hidden = inTest();
      for (const part of onlyOnTrip) part.hidden = !onTrip;
      said.textContent = '';
    },
  };
}

// The switches that are on, in a few words.
export const describeCheats = (on) =>
  Object.keys(CHEATS)
    .filter((id) => on[id])
    .map((id) => CHEATS[id].short)
    .join(', ');
