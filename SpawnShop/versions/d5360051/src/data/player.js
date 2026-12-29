// What perks and nodes can't change. The rest is in stats.js. Distances are in
// game pixels, times in seconds.

export const PLAYER = {
  radius: 6,
  safeAfterPick: 0.6, // nothing can hurt you for this long after picking a perk, to find your feet again
  safeAfterRevive: 2.5, // or after getting back up
  feverFor: 3, // how long a coin makes you faster
  freshFor: 0.5, // how long you stay faster after the minimap last filled in
  restAfter: 5, // with a waterskin, you recover this long after your last hit
  guard: 12, // seconds for each hit that a charm stops
  shove: { reach: 60, knockback: 260 }, // what a hit does to the monsters around you
};
