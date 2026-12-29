import { parseMap } from './sim/map.js';

// Reads the map file of a floor from data/floors.js.
export async function loadFloor(floor) {
  const response = await fetch(new URL(`./maps/${floor.map}.txt`, import.meta.url));
  if (!response.ok) throw new Error(`Couldn't load the map "${floor.map}"`);
  return { ...floor, map: parseMap(await response.text()) };
}
