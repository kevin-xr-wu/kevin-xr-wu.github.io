// Spots you stand on for a moment to go somewhere else: the doors in town, and the rope that
// takes you home from the abyss. Each is { x, y, to, held, left }.

import { DOOR } from '../data/town.js';

// You can arrive on top of one, so it does nothing until you've stepped `left` of it once.
// `gold` is how much of it waits for you inside.
export const createDoor = ({ x, y }, to) => ({ x, y, to, held: 0, left: false, gold: 0 });

// The one you've stood on long enough, if there is one. It doesn't open again until you've
// stepped away from it.
export function holdDoor({ doors, player }, dt) {
  for (const door of doors) {
    const far = Math.hypot(door.x - player.x, door.y - player.y);
    if (far > DOOR.away) door.left = true;
    door.held = door.left && far < (door.to === 'home' ? DOOR.rope : DOOR.reach) ? door.held + dt : 0;
  }
  const open = doors.find(({ held }) => held >= DOOR.hold) ?? null;
  if (open) Object.assign(open, { held: 0, left: false });
  return open;
}
