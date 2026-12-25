// What the dev tab offers. It's for trying things out quickly, not a part of the game.

export const DEV = {
  gold: [1000, 10000, 100000],
  levels: [1, 5],
  companionLevels: 4, // so one that has just joined you gets to pick a subclass
  seconds: 60, // more on the clock
  lastSeconds: 10, // on the clock, to see how a run ends
};

// They stay on from run to run, until you turn them off or close the page. `changes` are to
// your stats, as in nodes.js.
export const CHEATS = {
  unhurt: { name: 'Nothing can hurt you', short: 'unhurt' },
  frozen: { name: 'Stop the clock', short: 'clock stopped' },
  strong: { name: 'Hits do 10 times the damage', short: 'damage × 10', changes: ['damage', 'petDamage', 'allyDamage'].map((stat) => ({ stat, times: 10 })) },
  swift: { name: 'You run twice as fast', short: 'running × 2', changes: [{ stat: 'speed', times: 2 }] },
  hasty: { name: 'The game runs twice as fast', short: 'game × 2' },
};
