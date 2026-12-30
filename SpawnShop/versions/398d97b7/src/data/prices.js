// What people usually pay in your shop for one of each kind of resource in data/resources.js, in
// gold. Every level down it's `deeper` times as much.

export const PRICES = { hard: 5, soft: 4, hunt: 3, rare: 40, trophy: 80 };

export const deeper = 2;

// Your customers come once for every trip. At the usual price they buy all you've put out. If you
// ask for more, each piece is a little less likely to sell, down to none at `most` times the
// usual price.
export const CUSTOMERS = { most: 1.6 };
