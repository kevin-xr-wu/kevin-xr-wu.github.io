// What a piece of gear does, in a few words.

import { STATS } from '../data/stats.js';

const percent = (part) => `${Math.round(part * 100)}%`;
const signed = (number, text) => `${number < 0 ? '−' : '+'}${text}`;

// The rest are in the notes in data/gear.js, because a number alone wouldn't say much.
const WORDS = {
  damage: ({ add, times }) => (times ? `${times}×\u00a0damage` : `+${percent(add)} damage`),
  maxHp: ({ add }) => `+${add} HP`,
  armor: ({ add }) => `+${add} armor`,
  haste: ({ add }) => `+${percent(add)} attack speed`,
  speed: ({ add, times }) => signed(add ?? times - 1, `${percent(Math.abs(add ? add / STATS.speed : times - 1))} walking speed`),
  gather: ({ add }) => `+${percent(add)} gathering`,
  magnet: () => 'picks things up from further away',
};

// One line for a level: its note, then the numbers.
export function describeLevel({ note, changes }) {
  const numbers = changes.map((change) => WORDS[change.stat]?.(change)).filter(Boolean).join(', ');
  if (!note) return numbers[0].toUpperCase() + numbers.slice(1);
  return numbers ? `${note}. ${numbers[0].toUpperCase()}${numbers.slice(1)}` : note;
}
