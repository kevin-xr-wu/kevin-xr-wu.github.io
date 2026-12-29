// The dev tab in the settings: shortcuts for trying things out. The switches are part of the
// menu, and the buttons are made here.

import { ALLIES } from '../data/allies.js';
import { CHEATS, DEV } from '../data/dev.js';
import { FLOORS } from '../data/floors.js';
import { PETS } from '../data/pets.js';
import * as saves from '../meta/dev.js';
import { goldLeft } from '../meta/nodes.js';
import * as dev from '../sim/dev.js';
import { listPlaces, placeIn } from '../sim/stages.js';
import { placeName } from './format.js';

const $ = (selector) => document.querySelector(selector);
// Where a floor starts once nothing guards it any more.
const pastGuard = ({ guard, stages }) => (guard ? null : stages?.[0].id);
const amount = (number) => number.toLocaleString('en');
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Each button is [its words, what it does, what it says after]. The ones for a run change it,
// and the others give the save they make.
const FOR_RUN = {
  'Go to': FLOORS.map((floor) => [floor.name, (run) => dev.goTo(run, floor.name, pastGuard(floor))]),
  'Go to a stage or a boss': FLOORS.flatMap((floor) =>
    listPlaces(floor).filter(({ id }) => id).map(({ id }) => [placeName(placeIn(floor, id)), (run) => dev.goTo(run, floor.name, id)]),
  ),
  You: [
    ...DEV.levels.map((count) => [`+${plural(count, 'level')}`, (run) => dev.addLevels(run, count), 'You pick when you go on']),
    ['Every perk', dev.takeEveryPerk],
    ['Full HP', dev.heal],
    ['Die', dev.fall, 'It happens when you go on'],
  ],
  'With you': [
    ...[...Object.entries(PETS), ...Object.entries(ALLIES)].map(([kind, { name }]) => [name, (run) => dev.giveCompanion(run, kind), `${name} is with you`]),
    [`+${plural(DEV.companionLevels, 'level')} for all`, (run) => dev.addCompanionLevels(run, DEV.companionLevels), 'They’re stronger. Any subclass picks come when you go on'],
  ],
  'This floor': [
    ['Show the map', dev.showMap, 'It’s all on the minimap, and stays there in later runs'],
    ['Defeat everyone', dev.defeatAll, 'It happens when you go on'],
    ['Call an elite', dev.callElite, 'It comes when you go on'],
    ['Weaken the boss', dev.weakenBoss, 'Once until it’s angry, and twice until it’s nearly beaten'],
  ],
  Clock: [
    [`+${DEV.seconds} seconds`, (run) => dev.addTime(run, DEV.seconds)],
    [`${DEV.lastSeconds} seconds left`, (run) => dev.leaveTime(run, DEV.lastSeconds)],
  ],
};

const FOR_SAVE = {
  Gold: DEV.gold.map((gold) => [`+${amount(gold)}`, (save) => saves.addGold(save, gold)]),
  'Nodes, from the next run': [
    ['Own every node', saves.ownEverything],
    ['Sell every node', saves.sellNodes],
  ],
  Progress: [
    ['Find every area', saves.findAreas],
    ['Forget the areas', saves.forgetAreas, 'You can reach each of them for the first time again'],
    ['Bring the hints back', saves.bringHintsBack, 'They come in the next run'],
  ],
};

// `inTest` says if the speed test is on, which can't be changed. `onRun` gets a change for the run and whether to go straight on with it, and `onSave` one for
// the save. It gives the new save.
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
    said.textContent = title === 'Progress' ? words : `You have ${amount(goldLeft(save))} gold`;
  });
  addGroups(forRun, FOR_RUN, (change, words, title) => {
    said.textContent = words;
    onRun(change, title.startsWith('Go to'));
  });

  return {
    // `inRun` says if there's a run to change.
    show(inRun) {
      forRun.hidden = !inRun || inTest();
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
