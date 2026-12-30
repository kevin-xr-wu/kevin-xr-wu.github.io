// What a new player is told, each once. Times in seconds, distances in game pixels.
//
//   place  'town' or 'abyss'
//   after  this long after you got there
//   trips  only once you've finished this many
//   near   comes up when you're this close to a ladder instead, even over another one
// The one about moving is in index.html, because it depends on what you play with.

export const HINTS = {
  // Waits until you move.
  move: { place: 'town' },
  shop: { place: 'town', trips: 1, after: 0.8, lasts: 7, text: 'Make something at the blacksmith, and put the rest up for sale in your shop' },
  gather: { place: 'abyss', after: 1.5, lasts: 6, text: 'Stand beside rocks and plants to gather from them. Your weapon does it by itself' },
  rope: { place: 'abyss', after: 11, lasts: 7, text: 'The rope takes you home with all of it. If you die down here, you lose half' },
  oxygen: { place: 'abyss', after: 22, lasts: 6, text: 'When your oxygen runs out, you lose half of it too' },
  stand: { place: 'abyss', near: 80, lasts: 5, text: 'Stand on the ladder to go down' },
};
