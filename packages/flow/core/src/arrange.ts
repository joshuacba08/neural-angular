import { getNodeDescendants, sortNodesForRendering } from './hierarchy.js';
import { isContainerNode } from './lanes.js';
import type { NFlowNode, NFlowPoint, NFlowRect } from './types.js';

/** Side or center line that `alignRects` brings the rectangles to. */
export type NFlowAlignment =
  | 'left'
  | 'center'
  | 'right'
  | 'top'
  | 'middle'
  | 'bottom';

/** Axis along which `distributeRects` leaves equal gaps. */
export type NFlowDistribution = 'horizontal' | 'vertical';

/** Where `reorderNodes` moves the nodes in the stack. */
export type NFlowReorder = 'front' | 'forward' | 'backward' | 'back';

/**
 * Returns how much each rectangle has to move so all of them share a side or a
 * center line of the area they cover.
 */
export function alignRects(
  rects: ReadonlyMap<string, NFlowRect>,
  alignment: NFlowAlignment,
): Map<string, NFlowPoint> {
  const all = [...rects.values()];
  const left = Math.min(...all.map((r) => r.x));
  const right = Math.max(...all.map((r) => r.x + r.width));
  const top = Math.min(...all.map((r) => r.y));
  const bottom = Math.max(...all.map((r) => r.y + r.height));

  const moves = new Map<string, NFlowPoint>();
  for (const [id, r] of rects) {
    const x = {
      left: left - r.x,
      center: (left + right - r.width) / 2 - r.x,
      right: right - r.width - r.x,
    }[alignment as 'left' | 'center' | 'right'];
    const y = {
      top: top - r.y,
      middle: (top + bottom - r.height) / 2 - r.y,
      bottom: bottom - r.height - r.y,
    }[alignment as 'top' | 'middle' | 'bottom'];
    moves.set(id, { x: x ?? 0, y: y ?? 0 });
  }
  return moves;
}

/**
 * Returns how much each rectangle has to move so the gaps between them are the
 * same. The first and the last one stay where they are.
 */
export function distributeRects(
  rects: ReadonlyMap<string, NFlowRect>,
  direction: NFlowDistribution,
): Map<string, NFlowPoint> {
  const horizontal = direction === 'horizontal';
  const items = [...rects]
    .map(([id, r]) => ({
      id,
      start: horizontal ? r.x : r.y,
      size: horizontal ? r.width : r.height,
    }))
    .sort((a, b) => a.start + a.size / 2 - (b.start + b.size / 2));

  const moves = new Map<string, NFlowPoint>();
  if (items.length < 3) {
    return moves;
  }
  const last = items[items.length - 1];
  const room = last.start + last.size - items[0].start;
  const used = items.reduce((sum, item) => sum + item.size, 0);
  const gap = (room - used) / (items.length - 1);

  let next = items[0].start;
  for (const item of items) {
    const move = next - item.start;
    moves.set(item.id, horizontal ? { x: move, y: 0 } : { x: 0, y: move });
    next += item.size + gap;
  }
  return moves;
}

/** Stack level of a node when it is not selected or dragged. */
export function getNodeZIndex(node: NFlowNode): number {
  if (node.zIndex !== undefined) {
    return node.zIndex;
  }
  if (isContainerNode(node)) {
    return 0;
  }
  return node.parentId ? 15 : 5;
}

/**
 * Moves nodes in front of or behind the other ones of their group, or of the
 * canvas. The content of a group always moves with it and stays above it.
 *
 * `overlaps` tells whether two nodes cover each other. With it, `forward` and
 * `backward` go past the next node that they cover, instead of one that is
 * somewhere else. Returns the same array when nothing changes.
 */
export function reorderNodes(
  nodes: readonly NFlowNode[],
  ids: ReadonlySet<string>,
  direction: NFlowReorder,
  overlaps: (a: string, b: string) => boolean = () => true,
): NFlowNode[] {
  const known = new Set(nodes.map((n) => n.id));
  const domIndex = new Map(
    sortNodesForRendering(nodes).map((n, index) => [n.id, index]),
  );
  const byLevel = (a: NFlowNode, b: NFlowNode): number =>
    getNodeZIndex(a) - getNodeZIndex(b) ||
    domIndex.get(a.id)! - domIndex.get(b.id)!;

  const siblings = new Map<string | null, NFlowNode[]>();
  for (const node of nodes) {
    const parent =
      node.parentId && known.has(node.parentId) ? node.parentId : null;
    siblings.set(parent, [...(siblings.get(parent) ?? []), node]);
  }

  let changed = false;
  for (const [parent, list] of siblings) {
    const before = [...list].sort(byLevel);
    const after = moveInList(before, ids, direction, overlaps);
    changed ||= after.some((node, index) => node !== before[index]);
    siblings.set(parent, after);
  }
  if (!changed) {
    return nodes as NFlowNode[];
  }

  // Each group goes right below its content, so nothing ends up between them.
  const order: NFlowNode[] = [];
  const visited = new Set<string>();
  const visit = (parent: string | null): void => {
    for (const node of siblings.get(parent) ?? []) {
      if (!visited.has(node.id)) {
        visited.add(node.id);
        order.push(node);
        visit(node.id);
      }
    }
  };
  visit(null);

  // Only the levels that do not already give this order change.
  const moved = new Set<string>(ids);
  for (const id of ids) {
    for (const child of getNodeDescendants(id, nodes)) moved.add(child);
  }
  const levels = new Map<string, number>();
  let level = 0;
  let index = -1;
  for (const node of order) {
    const own = domIndex.get(node.id)!;
    const least = own > index ? level : level + 1;
    level = moved.has(node.id)
      ? least
      : Math.max(least, getNodeZIndex(node));
    index = own;
    levels.set(node.id, level);
  }
  return nodes.map((node) => {
    const next = levels.get(node.id);
    return next === undefined ||
      (next === getNodeZIndex(node) && !ids.has(node.id))
      ? node
      : { ...node, zIndex: next };
  });
}

function moveInList(
  list: readonly NFlowNode[],
  ids: ReadonlySet<string>,
  direction: NFlowReorder,
  overlaps: (a: string, b: string) => boolean,
): NFlowNode[] {
  if (direction === 'front' || direction === 'back') {
    const rest = list.filter((n) => !ids.has(n.id));
    const moving = list.filter((n) => ids.has(n.id));
    return direction === 'front' ? [...rest, ...moving] : [...moving, ...rest];
  }
  // Going backward is going forward in the reversed list.
  const next = direction === 'forward' ? [...list] : [...list].reverse();
  for (let i = next.length - 1; i >= 0; i--) {
    const node = next[i];
    if (!ids.has(node.id)) {
      continue;
    }
    const past = next.findIndex(
      (other, at) => at > i && !ids.has(other.id) && overlaps(node.id, other.id),
    );
    if (past > i) {
      next.splice(i, 1);
      next.splice(past, 0, node);
    }
  }
  return direction === 'forward' ? next : next.reverse();
}
