// What perks and nodes can't change. The rest is in stats.js. Distances are in
// game pixels, times in seconds.

export const PLAYER = {
  radius: 6,
  safeTime: 0.5, // nothing can hurt you for this long after a hit
  safeAfterPick: 0.6, // or after picking a perk, to find your feet again
  safeAfterRevive: 2.5, // or after getting back up
  weapon: 'knife', // what every run starts with
};
