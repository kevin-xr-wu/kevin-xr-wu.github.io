// What the nodes of the old skill tree cost, for each version of the save that had one. Such a save
// says how much gold you earned, but not what you had left, so this is how it's found out.
//
// 1 is from before the tree was reworked (8.12), and 2 from when the mountain was the third level.

// 3 is what they cost in the end.
const LAST = {
  start: [10],
  // Fight
  edge: [30, 600], more: [150], tough: [80, 900], quick: [450], mail: [1200], practice: [700, 3500], wind: [16000],
  // Explore
  boots: [30, 500], map: [100], eyes: [250], study: [800], chests: [2000], herbs: [1500],
  // Time
  early: [10, 80], last: [120], late: [700], lantern: [3000], oil: [12000],
  // Gold
  coins: [40, 1000], fever: [100], magnet: [200], pockets: [400], spoils: [1800], pay: [500], hunt: [1200], favour: [18000],
  // Pets
  fed: [40], tracks: [100], teeth: [180, 1500], learner: [700, 4000], friend: [2500], loyal: [12000],
  // Allies
  warrior: [150], blade: [1000], archer: [900], arrows: [2200], mage: [2800], coals: [4000], banner: [10000],
  // Places
  skin: [150], waders: [150], crystal: [1000], vane: [1000], key: [1000], embers: [4000], hourglass: [4000], rope: [6000],
};

export const OLD_PRICES = {
  1: {
    ...LAST,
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
  2: { ...LAST, rope: [600] },
  3: LAST,
};
