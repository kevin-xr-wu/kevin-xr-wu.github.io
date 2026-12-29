// The one place that works out a number from its starting value and everything
// that changes it. All the additions come first, then all the multipliers, so the
// order you pick things in never matters.
//
// A change is { stat, add } or { stat, times }.

export function workOut(start, changes) {
  const totals = { ...start };
  for (const { stat, add = 0 } of changes) {
    if (!(stat in start)) throw new Error(`There is no stat called "${stat}"`);
    totals[stat] += add;
  }
  for (const { stat, times = 1 } of changes) totals[stat] *= times;
  return totals;
}
