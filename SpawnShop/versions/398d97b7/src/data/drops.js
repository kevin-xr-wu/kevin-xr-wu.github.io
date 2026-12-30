// What monsters and chests leave. All of it is the resources of the floor you're on, from
// data/resources.js: `hunt` is what its monsters drop, `rare` its rare one, and `hard` and `soft`
// what you gather there.

export const DROPS = {
  // Ordinary monsters: the chance for one with 20 HP on the first floor. One with twice that
  // drops twice as often.
  chance: 0.4,
  hp: 20,
  // Seconds after one drop before another. Without it a strong build gets so much from a crowd
  // that gathering is a waste of time.
  gap: 3,
  elite: { hunt: 3, rare: 1, rareChance: 0.25 },
  boss: { hunt: 6, rare: 2 },
  chest: { hard: 2, soft: 2 },
  richChest: { hard: 4, soft: 4, hunt: 3 },
};

// The bosses in front of the hidden floors leave one of these as well.
export const TROPHIES = { 'pale-stag': 'pale-antler', 'last-sentinel': 'sentinel-core' };
