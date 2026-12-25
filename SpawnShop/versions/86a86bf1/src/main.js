import { startLoop } from './loop.js';
import { createInput, STILL } from './input.js';
import { createRng } from './rng.js';
import { createMeter, stressCount } from './perf.js';
import { FLOORS, TRAINING } from './data/floors.js';
import { NODES } from './data/nodes.js';
import { RUN } from './data/run.js';
import { ALLIES } from './data/allies.js';
import { COMPANIONS } from './data/companions.js';
import { loadFloor } from './load-floors.js';
import { createRun, stepRun, timeLeft } from './sim/run.js';
import { choosePerk, describeOffer, describeOwned } from './sim/perks.js';
import { goldEarned } from './sim/gold.js';
import { fillRun } from './sim/stress.js';
import { upgradesFrom } from './meta/nodes.js';
import { hasReached, nodesFrom } from './meta/areas.js';
import { knownFloors, rememberFloors } from './meta/known.js';
import { bankRun } from './meta/save.js';
import { createStore } from './storage.js';
import { loadArt } from './render/art.js';
import { createEffects } from './render/effects.js';
import { createRenderer } from './render/renderer.js';
import { layoutView } from './render/view.js';
import { createHud } from './ui/hud.js';
import { createMinimap } from './ui/minimap.js';
import { createEndScreen } from './ui/end-screen.js';
import { capital, compass } from './ui/format.js';
import { createNodeTree } from './ui/node-tree.js';
import { createPerkScreen } from './ui/perk-screen.js';

const END_SCREEN_AFTER = 0.9; // seconds, long enough to see what happened

const canvas = document.querySelector('#game');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [art, training, ...floors] = await Promise.all([loadArt(), loadFloor(TRAINING), ...FLOORS.map(loadFloor)]);

const input = createInput(canvas);
const renderer = createRenderer(canvas, art);
const hud = createHud();
const drawMinimap = createMinimap();
const store = createStore();
const nodeTree = createNodeTree({ store, onStart: () => newRun() });
const endScreen = createEndScreen({ onAgain: () => newRun(), onNodes: () => nodeTree.show(nodesFrom(fresh)[0]) });
const perkScreen = createPerkScreen((index) => {
  choosePerk(run, index);
  if (run.offer) showPerks(); // more than one level at once
});
const meter = createMeter();

let layout;
let run;
let effects;
let stress = 0; // how many monsters to keep on the floor in the speed test
let started = false; // nothing moves until you do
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
  warned = false;
  perkScreen.hide();
  effects = createEffects({ calm });
  endWait = END_SCREEN_AFTER;
  beaten = fresh = [];
  if (run.offer) showPerks();
}

function step(dt) {
  if (nodeTree.open) return;
  const { direction } = input;
  if (!started) {
    if (direction === STILL && !stress) return;
    started = true;
    hud.setHint(false);
  }
  if (stress) fillRun(run, stress);
  if (run.offer) return; // waiting for a pick
  stepRun(run, direction, layout, dt);
  effects.step(run.events, dt);
  for (const event of run.events) show(event);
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
  if (stress) return;
  const { level, depth, kills, visited: areas } = run;
  const banked = bankRun(store.load(), { gold: goldEarned(run).total, depth, level, kills, areas });
  store.keep(rememberFloors(banked.save, run));
  ({ beaten, fresh } = banked);
}

function show({ type, kind, left, x, y, fromX, fromY, key }) {
  if (type === 'over') keepRun();
  if (type === 'hurt') hud.flashHurt();
  if (type === 'revive') hud.say('Second wind', 'You get back up');
  if (type === 'secret') hud.say('A hidden ladder', 'It stays on your map');
  if (type === 'gate') hud.say(key ? 'Your key fits' : 'A gate opens', key ? 'The gate stays open' : `To the ${compass(x - fromX, y - fromY)}`);
  if (type === 'pet') hud.say(COMPANIONS[kind].name, left ? capital(`${yours(left)} waits here`) : 'Comes with you');
  if (type === 'companionGone') {
    const back = Object.hasOwn(ALLIES, kind) ? 'Back with you in the next run' : 'Find another one';
    hud.say(capital(`${yours(kind)} is gone`), back);
  }
  if (type === 'petRevive') hud.say('Loyal', capital(`${yours(kind)} gets back up`));
  if (type === 'floor') arrive(run.floor);
}

function arrive({ name, about, ladders }) {
  if (!hasReached(before, name)) return hud.arrive(name, about, nodesFrom([name]).map((id) => NODES[id].name).join(', '));
  hud.fadeIn();
  hud.say(name, ladders.length === 0 ? 'The last floor. Hold out until time runs out' : 'Find the ladder down');
}

let rulesTime = 0;
let drawingTime = 0;

startLoop({
  step(dt) {
    const from = performance.now();
    step(dt);
    rulesTime += performance.now() - from;
  },
  draw(alpha, now) {
    if (nodeTree.open) return; // it covers the whole game
    const from = performance.now();
    // When nothing moves, there is nothing to smooth.
    renderer.draw(run, run.over || run.offer ? 1 : alpha, effects);
    hud.update(run, input.stick);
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
  meter.restart();
  newRun();
}

// Some phones run a page inside another page at half speed until it's touched.
canvas.addEventListener('pointerdown', () => meter.restart(), { once: true });
document.querySelector('#speed-test').addEventListener('click', () => startStress(300));

addEventListener('resize', resize);
addEventListener('hashchange', () => startStress(stressCount(location)));
resize();
hud.setHint(true);
startStress(stressCount(location));
if (!stress && store.load().runs > 0) nodeTree.show();
