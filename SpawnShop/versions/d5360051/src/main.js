import { startLoop } from './loop.js';
import { createInput, STILL } from './input.js';
import { createRng } from './rng.js';
import { createMeter, floorToTry, stressCount } from './perf.js';
import { BOSSES } from './data/bosses.js';
import { FLOORS, TRAINING } from './data/floors.js';
import { NODES } from './data/nodes.js';
import { MORE_TIME, RUN, TRIAL } from './data/run.js';
import { CHEATS } from './data/dev.js';
import { ALLIES } from './data/allies.js';
import { COMPANIONS } from './data/companions.js';
import { loadFloor } from './load-floors.js';
import { createRun, leaveRun, stepRun, timeLeft } from './sim/run.js';
import { choosePerk, describeOffer, describeOwned } from './sim/perks.js';
import { applyCheats, goTo } from './sim/dev.js';
import { goldEarned } from './sim/gold.js';
import { fillRun } from './sim/stress.js';
import { upgradesFrom } from './meta/nodes.js';
import { LEVELS, hasReached, nodesFrom } from './meta/areas.js';
import { knownFloors, rememberFloors } from './meta/known.js';
import { ALL_SEEN, createHints, stepHints } from './meta/hints.js';
import { bankRun, newSave } from './meta/save.js';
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
import { capital, compass, inWords, placeName } from './ui/format.js';
import { createNodeTree } from './ui/node-tree.js';
import { createPerkScreen } from './ui/perk-screen.js';

const SIGN_NEAR = 64; // game pixels
const END_SCREEN_AFTER = 0.9; // seconds, long enough to see what happened

const canvas = document.querySelector('#game');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [art, training, ...floors] = await Promise.all([loadArt(), loadFloor(TRAINING), ...FLOORS.map(loadFloor)]);

const input = createInput(canvas);
const settings = createSettings({ shake: !calm, flash: true });
const renderer = createRenderer(canvas, art, () => settings.values.flash);
const hud = createHud();
const drawMinimap = createMinimap();
const store = createStore();
const nodeTree = createNodeTree({ store, onStart: () => newRun(), onSettings: () => menu.settings() });
const endScreen = createEndScreen({ onAgain: () => newRun(), onNodes: () => nodeTree.show(nodesFrom(fresh)[0]) });
const perkScreen = createPerkScreen((index) => {
  choosePerk(run, index);
  if (run.offer) showPerks(); // more than one level at once
});
const cheats = {
  values: Object.fromEntries(Object.keys(CHEATS).map((id) => [id, false])),
  set: (id, on) => (cheats.values[id] = on),
};
const devTab = createDevTab({ inTest: () => stress > 0, onRun: changeRun, onSave: changeSave });
const menu = createMenu({ settings, cheats, devTab, onLeave: leave, onErase: erase, onSpeedTest: () => startStress(300) });
const meter = createMeter();

let layout;
let run;
let effects;
let stress = 0; // how many monsters to keep on the floor in the speed test
let trial; // the place you asked to start in, if you did
let started = false; // nothing moves until you do
let hints; // for your first run
let endWait;
let warned; // about the last seconds on the clock
let before; // your save when this run started
let beaten; // which of your best results this run beat
let fresh; // the areas it got to for the first time

function resize() {
  layout = layoutView(innerWidth, innerHeight, devicePixelRatio || 1);
  renderer.resize(layout);
}

function newRun() {
  const rng = createRng(Date.now());
  before = store.load();
  run = stress ? createRun([training], rng) : createRun(floors, rng, upgradesFrom(before), knownFloors(before, floors));
  if (stress) run.limit = Infinity;
  if (trial) startTrial(rng);
  warned = false;
  perkScreen.hide();
  effects = createEffects({ calm, shakes: () => settings.values.shake });
  hints = createHints(trial ? ALL_SEEN : before.hints); // nothing in a trial is kept
  endWait = END_SCREEN_AFTER;
  beaten = fresh = [];
  if (run.offer) showPerks();
}

function startTrial(rng) {
  const first = floors.find(({ name }) => name === trial.name);
  run = createRun([first, ...floors.filter((floor) => floor !== first)], rng, TRIAL.upgrades);
  goTo(run, trial.name, trial.id);
  Object.assign(run, { time: TRIAL.start, limit: TRIAL.limit });
}

function step(dt) {
  if (nodeTree.open || menu.open) return;
  const { direction } = input;
  if (!started) {
    if (direction === STILL && !stress) return;
    started = true;
  }
  if (stress) fillRun(run, stress);
  if (run.offer) return; // waiting for a pick
  if (!stress) applyCheats(run, cheats.values, dt);
  stepRun(run, direction, layout, dt);
  effects.step(run.events, dt);
  for (const event of run.events) show(event);
  if (!stress) stepHint();
  if (!warned && timeLeft(run) <= RUN.warning) {
    warned = true;
    hud.say(`${RUN.warning} seconds left`);
  }
  if (run.offer) showPerks();
  if (run.over && endWait > 0) {
    endWait -= dt;
    if (endWait <= 0) endScreen.show(run, store.load(), beaten, fresh);
  }
}

// Kept at once, so closing the page doesn't bring it back.
function stepHint() {
  const id = stepHints(hints, run);
  if (!id) return;
  const save = store.load();
  store.keep({ ...save, hints: { ...save.hints, [id]: 1 } });
}

// Only while the clock runs. At a pick or on the end screen the game has stopped already.
function pause(page = 'pause') {
  if (!menu.open && !nodeTree.open && !run.offer && !run.over) menu[page]();
}

function leave() {
  if (stress) {
    stopStress();
    return nodeTree.show();
  }
  leaveRun(run);
  keepRun();
  endWait = 0;
  endScreen.show(run, store.load(), beaten, fresh);
}

function erase() {
  store.keep(newSave());
  stopStress();
  nodeTree.hide();
}

// The two kinds of buttons on the dev tab.
function changeRun(change, goOn) {
  run.events = []; // the last step's have been shown
  change(run);
  effects.step(run.events, 0);
  for (const event of run.events) show(event);
  if (!goOn) return;
  started = true;
  menu.close();
}

function changeSave(change) {
  before = change(store.load());
  store.keep(before);
  if (nodeTree.open) nodeTree.show();
  return before;
}

const yours = (kind) => `your ${COMPANIONS[kind].name.toLowerCase()}`;

function showPerks() {
  const { kind, level, cards } = describeOffer(run);
  if (kind) {
    perkScreen.show(`${COMPANIONS[kind].name}, level ${level}`, `Pick what ${yours(kind)} becomes. It lasts until the run ends.`, cards);
    return;
  }
  // The ones before level 2 are from your nodes.
  perkScreen.show(level > 1 ? `Level ${level}` : 'Before you go', 'Pick one. It lasts until the run ends.', cards, describeOwned(run));
}

// Right when the run ends, so closing the page can't lose anything.
function keepRun() {
  if (stress || trial) return;
  const { level, depth, kills, visited: areas } = run;
  const banked = bankRun(store.load(), { gold: goldEarned(run).total, depth, level, kills, areas });
  store.keep(rememberFloors(banked.save, run));
  ({ beaten, fresh } = banked);
}

function show({ type, kind, left, x, y, fromX, fromY, key, onward }) {
  if (type === 'over') keepRun();
  if (type === 'hurt' && settings.values.flash) hud.flashHurt();
  if (type === 'revive') hud.say('Second wind', 'You get back up');
  if (type === 'secret') hud.say('A hidden ladder', 'It stays on your map');
  if (type === 'gate') hud.say(key ? 'Your key fits' : 'A gate opens', key ? 'The gate stays open' : `To the ${compass(x - fromX, y - fromY)}`);
  if (type === 'pet') hud.say(COMPANIONS[kind].name, left ? capital(`${yours(left)} waits here`) : 'Comes with you');
  if (type === 'companionGone') {
    const back = Object.hasOwn(ALLIES, kind) ? 'Back with you in the next run' : 'Find another one';
    hud.say(capital(`${yours(kind)} is gone`), back);
  }
  if (type === 'petRevive') hud.say('Loyal', capital(`${yours(kind)} gets back up`));
  if (type === 'floor') arrive(run.floor, onward);
  if (type === 'wake') hud.say(BOSSES[kind].name, BOSSES[kind].line);
  if (type === 'beaten') hud.say(`${BOSSES[kind].name} is beaten`, `${MORE_TIME.boss} more seconds. The way on is open`);
}

// `onward` is how many seconds you got for a stage that you left behind.
function arrive(place, onward) {
  const { name, depth, about, ladders, title, id, number, boss } = place;
  const more = onward ? `${onward} more seconds` : '';
  if (title) {
    hud.fadeIn();
    return hud.say(title, 'Something guards the way in');
  }
  if (boss || number > 1) {
    hud.fadeIn();
    return hud.say(placeName(place), boss ? `${more}${more && '. '}Something is waiting here` : more);
  }
  const level = `Floor ${depth + 1} of ${LEVELS}`;
  if (!hasReached(before, name)) return hud.arrive(name, level, about, nodesFrom([name]).map((id) => NODES[id].name).join(', '));
  hud.fadeIn();
  const task = ladders.length === 0 ? 'The last floor. Hold out until time runs out' : `${level}. Find a ladder down`;
  hud.say(name, id ? level : task);
}

// Every floor has several ladders, so the one beside you says where it goes, once you know.
function signOf({ ladders, player, over }) {
  const near = ladders.find(({ x, y, found }) => found && Math.hypot(x - player.x, y - player.y) < SIGN_NEAR);
  if (!near || over) return '';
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
    if (nodeTree.open) return; // it covers the whole game
    const from = performance.now();
    // When nothing moves, there is nothing to smooth.
    renderer.draw(run, run.over || run.offer || menu.open ? 1 : alpha, effects);
    hud.update(run, input.stick);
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
      `${run.monsters.length} monsters, ${run.projectiles.length} knives, ${run.pickups.length} pickups`,
    ].join('\n'),
  );
}

function startStress(count) {
  stress = count;
  if (stress) nodeTree.hide();
  trial = stress ? undefined : floorToTry(location, FLOORS);
  meter.restart();
  newRun();
}

// Back to the game as it opens, waiting for you to move.
function stopStress() {
  stress = 0;
  started = false;
  hud.setSpeed('');
  newRun();
}

// Some phones run a page inside another page at half speed until it's touched.
canvas.addEventListener('pointerdown', () => meter.restart(), { once: true });
document.querySelector('#pause').addEventListener('click', () => pause());
addEventListener('keydown', (event) => {
  if (!['Escape', 'KeyP', 'Backquote'].includes(event.code) || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault(); // or the same press of Escape would close the menu again
  pause(event.code === 'Backquote' ? 'dev' : 'pause');
});
// Another tab, another app or a locked phone.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && started) pause();
});

addEventListener('resize', resize);
addEventListener('hashchange', () => {
  menu.close();
  startStress(stressCount(location));
});
resize();
startStress(stressCount(location));
if (!stress && !trial && store.load().runs > 0) nodeTree.show();
