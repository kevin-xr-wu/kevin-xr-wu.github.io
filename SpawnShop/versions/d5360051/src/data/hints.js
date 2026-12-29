// What a new player is told, each once. Times in seconds, distances in game pixels.
// The one about moving is in index.html, because it depends on what you play with.

export const HINTS = {
  // Waits until you move.
  move: {},
  ladder: { after: 2.5, lasts: 6, text: 'Find the path to the next stage. A boss waits at the end of the floor' },
  clock: { after: 12, lasts: 6, text: 'New stages and beaten bosses add time. You keep your gold when it runs out' },
  // Comes up when you're this close, even over another one.
  stand: { near: 80, lasts: 5, text: 'Stand on the ladder to go down' },
};
