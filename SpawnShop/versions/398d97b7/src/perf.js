import { listPlaces } from './sim/stages.js';

// Measures how smoothly the game runs, over the last five seconds. Used by the
// speed test (#stress-300).

const WINDOW = 5000; // milliseconds

export function createMeter() {
  let frames = []; // { at, gap, rules, drawing }, all in milliseconds
  let last = null;
  return {
    restart() {
      frames = [];
      last = null;
    },
    add(now, rules, drawing) {
      if (last !== null) frames.push({ at: now, gap: now - last, rules, drawing });
      last = now;
      while (frames.length && frames[0].at <= now - WINDOW) frames.shift();
    },
    read() {
      if (frames.length === 0) return null;
      const average = (key) => frames.reduce((sum, frame) => sum + frame[key], 0) / frames.length;
      const gaps = frames.map((frame) => frame.gap).sort((a, b) => a - b);
      return {
        fps: 1000 / average('gap'),
        // One frame in 100 is slower than this.
        slow: gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * 0.99))],
        rules: average('rules'),
        drawing: average('drawing'),
      };
    },
  };
}

// How many monsters the address asks for: ?stress=300 or #stress-300. Zero for a
// normal game.
export function stressCount({ search = '', hash = '' }) {
  const match = /\bstress[=-](\d+)/.exec(`${search} ${hash}`);
  return match ? Math.min(Number(match[1]), 2000) : 0;
}

// The place the address asks to start in, by the name of its map: #try-desert, #try-forest-3 or
// #try-forest-boss. It's { name, id }, or undefined for a normal game.
export const floorToTry = ({ hash = '' }, floors) =>
  floors.flatMap((floor) => listPlaces(floor).map(({ id, map }) => ({ name: floor.name, id, map }))).find(({ map }) => hash === `#try-${map}`);
