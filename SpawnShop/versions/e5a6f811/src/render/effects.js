// Short-lived things that only matter to the eye: damage numbers, puffs, bolts,
// embers and the shake when you're hit. The rules say what happened; this shows it.

const MOST = 120;
const NUMBER_TIME = 0.6;
const PUFF_TIME = 0.35;
const BOLT_TIME = 0.22;
const EMBER_TIME = 0.4;
const SWEEP_TIME = 0.25;
const SHAKE_TIME = 0.2;
const PUFFS = ['kill', 'chest', 'pet', 'petGone', 'petRevive']; // what they show

export function createEffects({ calm = false } = {}) {
  const effects = {
    numbers: [],
    puffs: [],
    bolts: [],
    embers: [],
    sweeps: [],
    shake: 0,

    step(events, dt) {
      for (const event of events) {
        if (event.type === 'hit' || event.type === 'hurt') {
          effects.numbers.push({ kind: event.type, x: event.x, y: event.y, text: String(event.amount), age: 0 });
        }
        if (event.type === 'petHurt') {
          effects.numbers.push({ kind: 'hurt', x: event.x, y: event.y + 10, text: String(event.amount), age: 0 });
        }
        if ((event.type === 'chest' || event.type === 'petHeal') && event.amount > 0) {
          effects.numbers.push({ kind: 'heal', x: event.x, y: event.y + 12, text: `+${event.amount}`, age: 0 });
        }
        if (event.type === 'floor') {
          effects.numbers = [];
          effects.puffs = [];
          effects.bolts = [];
          effects.embers = [];
          effects.sweeps = [];
        }
        if (event.type === 'burn') effects.embers.push({ x: event.x, y: event.y, age: 0 });
        if (event.type === 'bolt') effects.bolts.push({ x: event.x, y: event.y, age: 0 });
        if (event.type === 'sweep') effects.sweeps.push({ x: event.x, y: event.y, radius: event.radius, age: 0 });
        if (PUFFS.includes(event.type)) {
          for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + event.x;
            effects.puffs.push({ x: event.x, y: event.y, dirX: Math.cos(angle), dirY: Math.sin(angle), age: 0 });
          }
        }
        if (event.type === 'hurt' && !calm) effects.shake = SHAKE_TIME;
      }
      effects.numbers = grow(effects.numbers, NUMBER_TIME, dt);
      effects.puffs = grow(effects.puffs, PUFF_TIME, dt);
      effects.bolts = grow(effects.bolts, BOLT_TIME, dt);
      effects.embers = grow(effects.embers, EMBER_TIME, dt);
      effects.sweeps = grow(effects.sweeps, SWEEP_TIME, dt);
      effects.shake = Math.max(0, effects.shake - dt);
    },

    // How far to move the picture, in game pixels.
    shakeOffset() {
      const strength = (effects.shake / SHAKE_TIME) * 3;
      return { x: Math.sin(effects.shake * 90) * strength, y: Math.cos(effects.shake * 70) * strength };
    },
  };
  return effects;
}

export const NUMBER_RISE = 14;
export const PUFF_REACH = 14;

function grow(list, time, dt) {
  for (const item of list) item.age += dt / time; // from 0 to 1
  return list.filter((item) => item.age < 1).slice(-MOST);
}
