// What nodes cost before their prices changed, for each version of the save. A save says how much
// gold you earned, but not what you paid, so this is how an old one finds out what is left. A node
// that isn't in a list cost then what it does now.
//
// 1 is from before the tree was reworked (8.12), and 2 from when the mountain was the third level.

export const OLD_PRICES = {
  1: {
    start: [10],
    // Fight
    edge: [15, 40, 100, 250, 600], tough: [20, 50, 120, 300, 700], quick: [40, 100, 250, 600],
    practice: [100, 300, 900], mail: [200, 600], reach: [120, 350, 1000], wind: [2500], more: [4000],
    // Explore
    boots: [15, 40, 110, 300], eyes: [20, 60, 180], map: [100, 400], chests: [150, 500],
    herbs: [60, 180, 500], study: [40, 130, 400],
    // Time
    early: [10, 20, 40, 80], late: [120, 200, 320], lantern: [500, 800, 1200], oil: [2000, 3000],
    // Gold
    coins: [15, 40, 100, 250, 600], magnet: [20, 60, 180], pockets: [40, 120, 350], pay: [80, 250, 700],
    spoils: [100, 300, 900], hunt: [200, 600], favour: [3000], touch: [1500, 3500],
    // Pets
    fed: [15, 40, 110, 300], teeth: [20, 60, 150, 400, 900], rest: [40, 130, 400], tracks: [200],
    learner: [150, 500, 1500], fur: [120, 350], loyal: [2000], friend: [2500],
    // Allies
    warrior: [80], blade: [150, 500], archer: [400], arrows: [500, 1200], mage: [1200],
    coals: [800, 2000], banner: [250, 700, 1800],
  },
  2: { rope: [600] },
};
