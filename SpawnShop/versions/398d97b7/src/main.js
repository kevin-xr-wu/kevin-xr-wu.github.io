import { startLoop } from './loop.js';
import { createInput, STILL } from './input.js';
import { createRng } from './rng.js';
import { createMeter, floorToTry, stressCount } from './perf.js';
import { BOSSES } from './data/bosses.js';
import { RESOURCES } from './data/resources.js';
import { FLOORS, TRAINING } from './data/floors.js';
import { OXYGEN } from './data/oxygen.js';
import { TRIAL } from './data/run.js';
import { TOWN } from './data/town.js';
import { CHEATS } from './data/dev.js';
import { COMPANIONS } from './data/companions.js';
import { loadFloor } from './load-floors.js';
import { createRun, isLow, leaveRun, stepRun } from './sim/run.js';
import { workOutStrength } from './sim/strength.js';
import { applyCheats, goTo } from './sim/dev.js';
import { fillRun } from './sim/stress.js';
import { LEVELS, hasReached } from './meta/areas.js';
import { knownFloors, rememberFloors } from './meta/known.js';
import { ALL_SEEN, createHints, stepHints } from './meta/hints.js';
import { newSave } from './meta/save.js';
import { serveCustomers } from './meta/shop.js';
import { endTrip, packFor } from './meta/trips.js';
import { createSettings, createStore } from './storage.js';
import { loadArt } from './render/art.js';
import { createEffects } from './render/effects.js';
import { createRenderer } from './render/renderer.js';
import { layoutView } from './render/view.js';
import { createHud } from './ui/hud.js';
import { createMenu } from './ui/menu.js';
import { createMinimap } from './ui/minimap.js';
import { createDevTab, describeCheats } from './ui/dev-tab.js';
import { createEndScreen } from './ui/end-screen.js';
import { createOxygenPanel } from './ui/oxygen-panel.js';
import { createShop } from './ui/shop.js';
import { createSmith } from './ui/smith.js';
import { capital, compass, inWords, placeName } from './ui/format.js';

const SIGN_NEAR = 64; // game pixels
const END_SCREEN_AFTER = 0.9; // seconds, long enough to see what happened
const DOOR_SIGNS = { shop: 'Your shop', smith: 'The blacksmith', abyss: 'The way down into the abyss', home: 'The rope home. Stand here to climb back up' };

const canvas = document.querySelector('#game');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [art, town, training, ...floors] = await Promise.all([loadArt(), loadFloor(TOWN), loadFloor(TRAINING), ...FLOORS.map(loadFloor)]);

const input = createInput(canvas);
const settings = createSettings({ shake: !calm, flash: true });
const renderer = createRenderer(canvas, art, () => settings.values.flash);
const hud = createHud();
const drawMinimap = createMinimap();
const store = createStore();
// What opens at each door in town.
const inside = {
  shop: createShop({ store, onClose: leaveDoor }),
  smith: createSmith({ store, art, calm, onClose: leaveDoor }),
  abyss: createOxygenPanel({ store, onGo: goDown, onClose: leaveDoor }),
};
const endScreen = createEndScreen({ onTown: goHome });
const cheats = {
  values: Object.fromEntries(Object.keys(CHEATS).map((id) => [id, false])),
  set: (id, on) => (cheats.values[id] = on),
};
const devTab = createDevTab({ inTest: () => stress > 0, onRun: changeRun, onSave: changeSave });
const menu = createMenu({ settings, cheats, devTab, onLeave: leave, onErase: erase, onSpeedTest: () => startStress(300) });
const meter = createMeter();

let layout;
let run; // the trip you're on, or your walk through town
let effects;
let stress = 0; // how many monsters to keep on the floor in the speed test
let trial; // the place you asked to start in, if you did
let started = false; // nothing moves until you do
let hints;
let endWait;
let warned; // that your oxygen is low
let before; // your save when this trip started
let result; // what endTrip gave, once it's over

const inTown = () => run.floor.name === TOWN.name;

function resize() {
  layout = layoutView(innerWidth, innerHeight, devicePixelRatio || 1);
  renderer.resize(layout);
}

// Everything that starts afresh with each trip and each time you're back in town.
function begin(next, shownHints) {
  run = next;
  hints = shownHints;
  effects = createEffects({ calm, shakes: () => settings.values.shake });
  warned = false;
  result = null;
  endWait = END_SCREEN_AFTER;
}

function goHome() {
  trial = undefined;
  before = store.load();
  begin(createRun([town], createRng(Date.now()), packFor(before, { oxygen: Infinity })), createHints(before.hints, 'town', before.trips));
  showTill();
  hud.fadeIn();
}

// The only way a trip starts. `oxygen` is how many seconds of it you bring, and `floor` where to.
// Your customers come while you're away. It's worked out now, so closing the page doesn't undo it.
function goDown({ oxygen, floor }) {
  store.keep(serveCustomers(store.load(), createRng(Date.now())));
  before = store.load();
  const pack = { ...packFor(before, { oxygen, floor }), known: knownFloors(before, floors) };
  begin(createRun(floors, createRng(Date.now()), pack), createHints(before.hints, 'abyss', before.trips));
  started = false;
  hud.fadeIn();
  hud.say(placeName(run.floor));
}

// Over the door of your shop, for as long as there's gold in it.
function showTill() {
  run.doors.find(({ to }) => to === 'shop').gold = before.shop.till;
}

// Whatever you bought or put on shows at once.
function leaveDoor() {
  if (!inTown()) return;
  before = store.load();
  showTill();
  const { changes, worn } = packFor(before, { oxygen: Infinity });
  Object.assign(run, { changes, worn });
  workOutStrength(run);
}

const isBusy = () => menu.open || Object.values(inside).some(({ open }) => open);

function startTrial() {
  before = store.load();
  const rng = createRng(Date.now());
  const first = floors.find(({ name }) => name === trial.name);
  const next = createRun([first, ...floors.filter((floor) => floor !== first)], rng, { changes: TRIAL.changes, oxygen: TRIAL.oxygen });
  begin(next, createHints(ALL_SEEN, 'abyss')); // nothing in a trial is kept
  goTo(run, trial.name, trial.id);
}

function step(dt) {
  if (isBusy()) return;
  const { direction } = input;
  if (!started) {
    if (direction === STILL && !stress && !inTown()) return;
    started = true;
  }
  if (stress) fillRun(run, stress);
  else applyCheats(run, cheats.values, dt);
  stepRun(run, direction, layout, dt);
  effects.step(run.events, dt);
  for (const event of run.events) show(event);
  if (!stress) stepHint();
  if (!warned && isLow(run) && !run.over) {
    warned = true;
    hud.say(`${OXYGEN.low} seconds of oxygen left`, wayToRope(run));
  }
  if (run.over && endWait > 0) {
    endWait -= dt;
    if (endWait <= 0) endScreen.show(run, result);
  }
}

// Kept at once, so closing the page doesn't bring it back.
function stepHint() {
  const id = stepHints(hints, run);
  if (!id) return;
  const save = store.load();
  store.keep({ ...save, hints: { ...save.hints, [id]: 1 } });
}

// On the end screen the game has stopped already.
function pause(page = 'pause') {
  if (isBusy() || run.over) return;
  document.querySelector('#no-save').hidden = store.works;
  menu[page](inTown());
}

function leave() {
  if (stress) return stopStress();
  leaveRun(run);
  keepTrip();
  endWait = 0;
  endScreen.show(run, result);
}

function erase() {
  store.keep(newSave());
  stopStress();
}

// The two kinds of buttons on the dev tab.
function changeRun(change, goOn) {
  if (inTown()) goDown({ oxygen: OXYGEN.free });
  run.events = []; // the last step's have been shown
  change(run);
  effects.step(run.events, 0);
  for (const event of run.events) show(event);
  if (!goOn) return;
  started = true;
  menu.close();
}

function changeSave(change) {
  const save = change(store.load());
  store.keep(save);
  before = save;
  leaveDoor();
  return save;
}

const yours = (kind) => `your ${COMPANIONS[kind].name.toLowerCase()}`;

// Right when the trip ends, so closing the page can't lose anything.
function keepTrip() {
  result = endTrip(store.load(), run);
  if (stress || trial) return;
  store.keep(rememberFloors(result.save, run));
}

function show({ type, id, kind, left, x, y, fromX, fromY, key, to }) {
  if (type === 'over') keepTrip();
  if (type === 'door') inside[to].show();
  if (type === 'hurt' && settings.values.flash) hud.flashHurt();
  if (type === 'revive') hud.say('Second wind', 'You get back up');
  if (type === 'secret') hud.say('A hidden ladder', 'It stays on your map');
  if (type === 'rare') hud.say(RESOURCES[id].from, `${RESOURCES[id].name} is rare. It's on your map now`);
  if (type === 'gate') hud.say(key ? 'Your key fits' : 'A gate opens', key ? 'The gate stays open' : `To the ${compass(x - fromX, y - fromY)}`);
  if (type === 'pet') hud.say(COMPANIONS[kind].name, left ? capital(`${yours(left)} waits here`) : 'Comes with you');
  if (type === 'companionGone') hud.say(capital(`${yours(kind)} is gone`), 'Find another one');
  if (type === 'petRevive') hud.say('Loyal', capital(`${yours(kind)} gets back up`));
  if (type === 'floor') arrive(run.floor);
  if (type === 'wake') hud.say(BOSSES[kind].name, BOSSES[kind].line);
  if (type === 'beaten') hud.say(`${BOSSES[kind].name} is beaten`, 'The way on is open');
}

function arrive(place) {
  const { name, depth, about, ladders, title, id, number, boss } = place;
  if (title) {
    hud.fadeIn();
    return hud.say(title, 'Something guards the way in');
  }
  if (boss || number > 1) {
    hud.fadeIn();
    return hud.say(placeName(place), boss ? 'Something is waiting here' : '');
  }
  const level = `Floor ${depth + 1} of ${LEVELS}`;
  if (!hasReached(before, name)) return hud.arrive(name, level, about);
  hud.fadeIn();
  const task = ladders.length === 0 ? 'The last floor' : `${level}. Find a ladder down`;
  hud.say(name, id ? level : task);
}

// Which way it is to the rope that takes you home.
function wayToRope({ doors, player }) {
  const rope = doors.find(({ to }) => to === 'home');
  if (!rope) return '';
  const near = Math.hypot(rope.x - player.x, rope.y - player.y) < SIGN_NEAR;
  return near ? 'The rope home is right here' : `The rope home is to the ${compass(rope.x - player.x, rope.y - player.y)}`;
}

// What the door, the rope or the ladder beside you is. Every floor has several ladders, so one says
// where it goes, once you know.
function signOf({ doors, ladders, player, over }) {
  if (over) return '';
  const isNear = ({ x, y }) => Math.hypot(x - player.x, y - player.y) < SIGN_NEAR;
  const door = doors.find((one) => isNear(one) && (one.left || one.to !== 'home'));
  if (door) return door.gold > 0 ? `${DOOR_SIGNS[door.to]}. ${door.gold.toLocaleString('en')} gold is waiting` : DOOR_SIGNS[door.to];
  const near = ladders.find((ladder) => ladder.found && isNear(ladder));
  if (!near) return '';
  if (near.path) return near.stage === 'boss' ? `To the end of ${inWords(near.to)}` : `On to stage ${near.stage}`;
  const known = hasReached(before, near.to) || run.visited.includes(near.to);
  return `Down to ${known ? inWords(near.to) : "somewhere you haven't been"}`;
}

let rulesTime = 0;
let drawingTime = 0;

startLoop({
  step(dt) {
    const from = performance.now();
    step(dt);
    if (cheats.values.hasty && !stress) step(dt);
    rulesTime += performance.now() - from;
  },
  draw(alpha, now) {
    const from = performance.now();
    // When nothing moves, there is nothing to smooth.
    renderer.draw(run, run.over || isBusy() ? 1 : alpha, effects);
    hud.update(run, input.stick, inTown() ? before.gold : null);
    hud.setCheats(stress ? '' : describeCheats(cheats.values));
    hud.setHint(stress ? null : hints.now);
    hud.setSign(hints.now ? '' : signOf(run));
    drawMinimap(run);
    drawingTime = performance.now() - from;
    if (stress) showSpeed(now);
    rulesTime = 0;
  },
});

let nextReading = 0;

function showSpeed(now) {
  meter.add(now, rulesTime, drawingTime);
  if (now < nextReading) return;
  nextReading = now + 500;
  const reading = meter.read();
  if (!reading) return;
  hud.setSpeed(
    [
      `${reading.fps.toFixed(0)} frames a second`,
      `Slowest 1%: ${reading.slow.toFixed(0)} ms`,
      `Rules ${reading.rules.toFixed(1)} ms, drawing ${reading.drawing.toFixed(1)} ms`,
      `${run.monsters.length} monsters, ${run.projectiles.length} in the air, ${run.pickups.length} pickups`,
    ].join('\n'),
  );
}

// Starts what the address asks for: the speed test, a place to try, or the town.
function startStress(count) {
  stress = count;
  trial = stress ? undefined : floorToTry(location, FLOORS);
  meter.restart();
  started = false;
  if (stress) begin(createRun([training], createRng(Date.now()), { oxygen: Infinity }), createHints(ALL_SEEN, 'abyss'));
  else if (trial) startTrial();
  else goHome();
}

function stopStress() {
  stress = 0;
  hud.setSpeed('');
  goHome();
}

// Some phones run a page inside another page at half speed until it's touched.
canvas.addEventListener('pointerdown', () => meter.restart(), { once: true });
document.querySelector('#pause').addEventListener('click', () => pause());
addEventListener('keydown', (event) => {
  if (!['Escape', 'KeyP', 'Backquote'].includes(event.code) || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if (isBusy()) return; // whatever is open closes by itself
  event.preventDefault(); // or the same press of Escape would close the menu again
  pause(event.code === 'Backquote' ? 'dev' : 'pause');
});
// Another tab, another app or a locked phone. Nothing happens in town while you're away.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && started && !inTown()) pause();
});

addEventListener('resize', resize);
addEventListener('hashchange', () => {
  menu.close();
  startStress(stressCount(location));
});
resize();
startStress(stressCount(location));
