// What a new player is told, each once. Times in seconds, distances in game pixels.
// The one about moving is in index.html, because it depends on what you play with.

export const HINTS = {
  // Waits until you move.
  move: {},
  ladder: { after: 2.5, lasts: 6, text: 'Look for a ladder. The next place is harder, and pays more' },
  clock: { after: 12, lasts: 6, text: 'This clock is for the whole run. You keep your gold when it ends' },
  // Comes up when you're this close, even over another one.
  stand: { near: 80, lasts: 5, text: 'Stand on the ladder to go down' },
};
