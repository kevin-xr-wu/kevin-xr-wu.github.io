// What a floor is made of. Some floors are one large map. The others are several stages, each with
// a map of its own: rooms where monsters arrive, and the paths between them. The last stage has the
// floor's boss. A floor can also have a `guard`: a place with a boss of its own that you have to
// beat before you get in.
//
// Everywhere else in the rules, `floor` is the place you're in: the floor, with whatever is
// different about this stage of it.

const BARE = { ladders: [], levers: [], chests: 0, riches: 0, farApart: 0, pack: 0, next: null };

// Its places in the order you get to them. A floor that is one large map is its own only place.
const placesIn = (floor) => [...(floor.guard ? [floor.guard] : []), ...(floor.stages ?? [floor])];

const idOf = (floor, place) => (place === floor ? null : place.id);

// Each as { id, map }. The id is null for a floor that is one large map.
export const listPlaces = (floor) => placesIn(floor).map((place) => ({ id: idOf(floor, place), map: place.map }));

// Everything about one of its places. Without an id it's the first one.
export function placeIn(floor, id = listPlaces(floor)[0].id) {
  const place = placesIn(floor).find((one) => idOf(floor, one) === id);
  if (!place) throw new Error(`${floor.name} has no place called ${id}`);
  if (place === floor) return floor;
  const { guard, stages, ...shared } = floor;
  const { kinds, pets, ...own } = place;
  const spawns = own.spawns ?? { ...floor.spawns, kinds: kinds ? only(floor.spawns.kinds, kinds) : floor.spawns.kinds };
  return { ...shared, ...BARE, ...own, name: floor.name, inside: placeAfterGuard(floor), of: stageCount(floor), spawns, pets: pets ? { ...floor.pets, count: pets } : null };
}

export const isGuarded = ({ id }) => id === 'guard';

const only = (all, kinds) => all.filter(({ kind }) => kinds.includes(kind));

// The first place you get to that is the floor itself. The guard isn't, if there is one.
export const placeAfterGuard = (floor) => idOf(floor, (floor.stages ?? [floor])[0]);

// What the minimap's memory of a place is kept under.
export const keyOf = ({ name }, id) => (id ? `${name}/${id}` : name);

// The ladders to other floors, wherever on this one they are.
export const laddersOf = ({ ladders, stages }) => (stages ?? [{ ladders }]).flatMap((stage) => stage.ladders ?? []);

// This stage's part of something that the whole floor has `count` of, as evenly as it goes. A floor
// that is one large map has all of it, and a place with a boss none.
export function shareOf({ id, number, of }, count) {
  if (!number) return id ? 0 : count;
  return Math.floor((count * number) / of) - Math.floor((count * (number - 1)) / of);
}

// If this is where the floor's rare thing to gather is: where a map says so (F), or else halfway.
export function hasRare(floor, { id, map }) {
  const stages = floor.stages?.filter(({ number }) => number);
  if (!stages) return id !== 'guard';
  if (stages.some((stage) => stage.map.rares.length > 0)) return map.rares.length > 0;
  return stages[Math.floor(stages.length / 2)].id === id;
}

// Which way a path leaves the map: the direction to the nearest edge of it, as [x, y].
export function outOf({ width, height }, { x, y }) {
  const sides = [[x, -1, 0], [width - x, 1, 0], [y, 0, -1], [height - y, 0, 1]];
  const [, outX, outY] = sides.sort(([a], [b]) => a - b)[0];
  return [outX, outY];
}

// How many stages it has, without the one where the boss is.
export const stageCount = ({ stages = [] }) => stages.filter(({ number }) => number).length;
