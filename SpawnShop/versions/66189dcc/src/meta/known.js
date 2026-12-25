// What you remember of each floor from earlier runs, for the minimap: the squares you've
// seen, and the hidden ladders you've found. The save keeps one bit for each square,
// written as text, and which of the map's ladder spots they are.

// The save with everything seen in this run added.
export function rememberFloors(save, run) {
  const known = { ...save.known };
  for (const { name, map } of run.floors) {
    const now = run.known[name];
    if (now) known[name] = { map: map.id, seen: pack(now.tiles), found: now.found };
  }
  return { ...save, known };
}

// For createRun: what you know, by the floor's name. A floor whose map has
// changed since then is new to you again.
export function knownFloors(save, floors) {
  const known = {};
  for (const { name, map } of floors) {
    const before = save.known[name];
    const tiles = before?.map === map.id ? unpack(before.seen, map.cols * map.rows) : null;
    if (tiles) known[name] = { tiles, found: before.found };
  }
  return known;
}

function pack(tiles) {
  const bytes = new Uint8Array(Math.ceil(tiles.length / 8));
  tiles.forEach((seen, tile) => {
    if (seen) bytes[tile >> 3] |= 1 << (tile & 7);
  });
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

// Null if it's damaged.
function unpack(text, size) {
  let bytes;
  try {
    bytes = atob(text);
  } catch {
    return null;
  }
  if (bytes.length !== Math.ceil(size / 8)) return null;
  return Uint8Array.from({ length: size }, (_, tile) => (bytes.charCodeAt(tile >> 3) >> (tile & 7)) & 1);
}
