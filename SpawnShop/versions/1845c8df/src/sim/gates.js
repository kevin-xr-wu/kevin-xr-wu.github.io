// Gates that shut off parts of a floor, and the levers that open them.

import { LEVER } from '../data/run.js';
import { AROUND_MARK, knows, reveal } from './explore.js';

// A map with walls of its own, so a gate you open is shut again in the next run. `more` says that
// something besides gates stands on it that can go.
export function withOwnWalls(map, more = false) {
  return map.gates.length === 0 && !more ? map : { ...map, solid: map.solid.slice(), tall: map.tall.slice() };
}

function unlock({ solid, tall }, { tiles }) {
  for (const tile of tiles) solid[tile] = tall[tile] = 0;
}

// The same map with nothing locked, to work out how far one place is from another.
export function allOpen(map) {
  const open = withOwnWalls(map);
  for (const gate of open.gates) unlock(open, gate);
  return open;
}

// A floor's gates and levers at the start of a run. `floor.levers` says what opens what.
export const shutGates = (map) => map.gates.map((gate) => ({ ...gate, open: false }));

export const setLevers = (map, { levers = [] }, seen) =>
  levers.map(({ spot, gate }) => {
    const at = map.levers[spot];
    return { ...at, gate, pulled: false, found: knows(map, seen, at) };
  });

// Walking up to a lever pulls it, and its gate stays open for the rest of the run. With a key
// you can walk straight up to the gate.
export function openGates(run) {
  const { player, stats } = run;
  const isNear = ({ x, y }, reach) => Math.hypot(x - player.x, y - player.y) <= reach;
  for (const lever of run.levers) {
    if (lever.pulled) continue;
    const gate = run.gates[lever.gate];
    const key = stats.keys > 0 && isNear(gate, LEVER.keyReach);
    if (!key && !isNear(lever, LEVER.reach)) continue;
    lever.pulled = true;
    openGate(run, gate);
    run.events.push({ type: 'gate', x: gate.x, y: gate.y, fromX: lever.x, fromY: lever.y, key });
  }
}

function openGate(run, gate) {
  const { map, seen } = run;
  gate.open = true;
  unlock(map, gate);
  run.pathsWait = 0; // there's a new way through
  reveal(map, seen, gate.x, gate.y, AROUND_MARK);
  seen.changes++;
}
