// What you bring back from the abyss. Every floor has four of its own:
//   forage  two that you gather all over it: a hard one, for blades and plates, and a soft one,
//           for handles, cloth and straps. `from` is what it's gathered from
//   hunt    one that its monsters drop
//   rare    one from a single hard-to-reach spot, now and then from an elite, and from its boss
// The bosses that guard the hidden floors each have a `trophy` of their own as well.
// The order is also the order of the icons in assets/resources.png, 16 × 16 each, in one row.
// The save holds the ids, so never change one that is out.

const onFloor = (floor, hard, soft, hunt, rare) => [
  { floor, kind: 'forage', material: 'hard', ...hard },
  { floor, kind: 'forage', material: 'soft', ...soft },
  { floor, kind: 'hunt', ...hunt },
  { floor, kind: 'rare', ...rare },
];

const LIST = [
  ...onFloor(
    'Forest',
    { id: 'copper-ore', name: 'Copper ore', from: 'Copper rock' },
    { id: 'oak-wood', name: 'Oak wood', from: 'Fallen oak' },
    { id: 'rough-hide', name: 'Rough hide' },
    { id: 'heartwood', name: 'Heartwood', from: 'Ancient root' },
  ),
  ...onFloor(
    'Desert',
    { id: 'iron-ore', name: 'Iron ore', from: 'Iron rock' },
    { id: 'agave-fibre', name: 'Agave fibre', from: 'Agave' },
    { id: 'dry-sinew', name: 'Dry sinew' },
    { id: 'sunstone', name: 'Sunstone', from: 'Sunstone vein' },
  ),
  ...onFloor(
    'Sunken marsh',
    { id: 'bog-amber', name: 'Bog amber', from: 'Amber stump' },
    { id: 'marsh-reed', name: 'Marsh reed', from: 'Reed bed' },
    { id: 'slick-hide', name: 'Slick hide' },
    { id: 'marsh-pearl', name: 'Marsh pearl', from: 'Giant mussel' },
  ),
  ...onFloor(
    'Crystal caves',
    { id: 'cave-crystal', name: 'Cave crystal', from: 'Crystal cluster' },
    { id: 'glowcap', name: 'Glowcap', from: 'Glowcaps' },
    { id: 'cave-claw', name: 'Cave claw' },
    { id: 'geode-heart', name: 'Geode heart', from: 'Closed geode' },
  ),
  ...onFloor(
    'Buried city',
    { id: 'old-silver', name: 'Old silver', from: 'Silver urn' },
    { id: 'burial-silk', name: 'Burial silk', from: 'Silk bales' },
    { id: 'grave-dust', name: 'Grave dust' },
    { id: 'kings-gold', name: "King's gold", from: 'Royal coffer' },
  ),
  ...onFloor(
    'Walled garden',
    { id: 'green-bronze', name: 'Green bronze', from: 'Toppled bronze' },
    { id: 'rosewood', name: 'Rosewood', from: 'Old rose' },
    { id: 'black-feather', name: 'Black feather' },
    { id: 'moonrose', name: 'Moonrose', from: 'Moonrose bush' },
  ),
  ...onFloor(
    'Ember depths',
    { id: 'obsidian', name: 'Obsidian', from: 'Obsidian spur' },
    { id: 'fire-lily', name: 'Fire lily', from: 'Fire lilies' },
    { id: 'cinder-scale', name: 'Cinder scale' },
    { id: 'living-ember', name: 'Living ember', from: 'Ember nest' },
  ),
  ...onFloor(
    'Frozen lake',
    { id: 'frost-ore', name: 'Frost ore', from: 'Frost rock' },
    { id: 'ice-lotus', name: 'Ice lotus', from: 'Ice lotus' },
    { id: 'thick-fur', name: 'Thick fur' },
    { id: 'everfrost', name: 'Everfrost', from: 'Everfrost spire' },
  ),
  ...onFloor(
    'Mountain',
    { id: 'star-iron', name: 'Star iron', from: 'Fallen star' },
    { id: 'silver-pine', name: 'Silver pine', from: 'Silver pine' },
    { id: 'great-horn', name: 'Great horn' },
    { id: 'thunderstone', name: 'Thunderstone', from: 'Struck rock' },
  ),
  { id: 'pale-antler', name: 'Pale antler', floor: 'Crystal caves', kind: 'trophy' },
  { id: 'sentinel-core', name: 'Sentinel core', floor: 'Buried city', kind: 'trophy' },
];

export const RESOURCES = Object.fromEntries(LIST.map((one, icon) => [one.id, { ...one, icon }]));

// The ones of a floor, by its name in data/floors.js, in the order above.
export const resourcesOf = (floor) => LIST.filter((one) => one.floor === floor).map(({ id }) => RESOURCES[id]);
