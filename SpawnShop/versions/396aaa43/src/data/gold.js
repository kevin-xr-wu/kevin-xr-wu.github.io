// Gold. A floor's `strength.gold` in floors.js multiplies what a coin is worth.

export const GOLD = {
  coin: 2,
  chance: 0.07, // that a monster drops a coin, for each XP its kind is worth
  // Seconds after a monster's coin before another can drop. Without it, a strong
  // build earns so much from a crowd that a few runs buy every node.
  gap: 3.5,
  elite: 5, // coins, whenever you beat one
  chest: 6, // coins
  // Paid when the run ends, for the deepest floor you reached. The first of these
  // makes sure that even the worst run pays for something.
  reached: [10, 30, 80],
  large: 12, // gold in one coin from which it's drawn as a pile
};
