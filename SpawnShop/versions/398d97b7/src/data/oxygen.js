// The oxygen you breathe in the abyss, in seconds. Every trip starts with a minute of it for free,
// and what you buy on top is for that one trip. The winch takes you straight down to any floor
// you've been to before.

export const OXYGEN = {
  free: 60,
  step: 30, // how much more you buy at a time
  most: 900, // that you can carry, the free minute included
  price: 15, // gold, for the first step. With the first knives, those 30 seconds bring in about 40
  dearer: 1.14, // each step costs this many times the one before, because deeper trips pay more
  round: 5, // prices are whole numbers of this many gold
  ride: 60, // what the way down uses, for every level below the first
  low: 30, // the gauge turns red with this much left. It's enough to walk back to the rope from most places
  faint: 10, // and with this much it starts to go dark around you
};
