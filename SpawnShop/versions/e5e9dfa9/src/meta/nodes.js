// The rules of the node tree. A save says how much gold you have ever earned and
// which nodes you own, so what is left to spend follows from the prices.

import { NODES } from '../data/nodes.js';
import { hasReached } from './areas.js';

export const rankOf = (save, id) => save.nodes[id] ?? 0;

export function spentOn(owned) {
  let spent = 0;
  for (const [id, rank] of Object.entries(owned)) {
    for (const cost of NODES[id].costs.slice(0, rank)) spent += cost;
  }
  return spent;
}

export const goldLeft = (save) => save.earned - spentOn(save.nodes);

const isOpen = (save, { after, area }) =>
  area ? hasReached(save, area) : after.length === 0 || after.some((id) => rankOf(save, id) > 0);

// What you can do with a node: 'locked', 'dear' (not enough gold), 'ready' or
// 'full' (you have every rank).
export function nodeState(save, id) {
  const node = NODES[id];
  const rank = rankOf(save, id);
  if (rank >= node.costs.length) return 'full';
  if (!isOpen(save, node)) return 'locked';
  return node.costs[rank] > goldLeft(save) ? 'dear' : 'ready';
}

// The save with one more rank of this node, or null if you can't buy it.
export function buyNode(save, id) {
  if (!Object.hasOwn(NODES, id) || nodeState(save, id) !== 'ready') return null;
  return { ...save, nodes: { ...save.nodes, [id]: rankOf(save, id) + 1 } };
}

// What your nodes do to a run, for createRun.
export function upgradesFrom(save) {
  return Object.entries(save.nodes).flatMap(([id, rank]) => Array(rank).fill(NODES[id].changes).flat());
}
