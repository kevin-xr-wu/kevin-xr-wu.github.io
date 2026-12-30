// What the dev tab offers. It's for trying things out quickly, not a part of the game.

export const DEV = {
  gold: [1000, 10000, 100000],
  resources: 10, // of each kind
  oxygen: 60, // seconds more of it
  lastOxygen: 15, // seconds, to see how it runs out
};

// They stay on from run to run, until you turn them off or close the page. `changes` are to
// your stats, as in gear.js.
export const CHEATS = {
  unhurt: { name: 'Nothing can hurt you', short: 'unhurt' },
  frozen: { name: 'Your oxygen never runs out', short: 'endless oxygen' },
  strong: { name: 'Hits do 10 times the damage', short: 'damage × 10', changes: ['damage', 'petDamage'].map((stat) => ({ stat, times: 10 })) },
  swift: { name: 'You run twice as fast', short: 'running × 2', changes: [{ stat: 'speed', times: 2 }] },
  hasty: { name: 'The game runs twice as fast', short: 'game × 2' },
};
