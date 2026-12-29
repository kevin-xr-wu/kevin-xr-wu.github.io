import { parseMap } from './sim/map.js';

// Reads the map files of a floor from data/floors.js: its own, or those of its stages, and the
// one of its guard.
export async function loadFloor(floor) {
  const [map, guard, ...stages] = await Promise.all([floor.map && loadMap(floor.map), floor.guard && loadPlace(floor.guard), ...(floor.stages ?? []).map(loadPlace)]);
  return { ...floor, ...(map && { map }), ...(guard && { guard }), ...(floor.stages && { stages }) };
}

const loadPlace = async (place) => ({ ...place, map: await loadMap(place.map) });

async function loadMap(name) {
  const response = await fetch(new URL(`./maps/${name}.txt`, import.meta.url));
  if (!response.ok) throw new Error(`Couldn't load the map "${name}"`);
  return parseMap(await response.text());
}
