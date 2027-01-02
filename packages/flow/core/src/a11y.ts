import { getNodeDimensions } from './viewport.js';
import type { NFlowDirection, NFlowNode, NFlowPoint } from './types.js';

/** Orders nodes as people read them: from top to bottom, and from left to right. */
export function sortInReadingOrder<TNode extends Pick<NFlowNode, 'id' | 'position'>>(
  nodes: readonly TNode[],
  absolutePositions?: ReadonlyMap<string, NFlowPoint>,
): TNode[] {
  return [...nodes].sort((a, b) => {
    const pa = absolutePositions?.get(a.id) ?? a.position;
    const pb = absolutePositions?.get(b.id) ?? b.position;
    return Math.round(pa.y / 40) - Math.round(pb.y / 40) || pa.x - pb.x;
  });
}

/**
 * Orders visible nodes in natural reading order (top-to-bottom, left-to-right)
 * for predictable WCAG 2.2 AA Tab / Shift+Tab keyboard traversal.
 */
export function getKeyboardSelectionCycle(
  nodes: readonly NFlowNode[],
  absolutePositions: ReadonlyMap<string, NFlowPoint>,
  currentNodeId: string | null,
  reverse = false,
): NFlowNode | null {
  const candidates = sortInReadingOrder(
    nodes.filter((n) => !n.hidden && n.selectable !== false),
    absolutePositions,
  );

  if (candidates.length === 0) {
    return null;
  }
  if (!currentNodeId) {
    return reverse ? candidates[candidates.length - 1] : candidates[0];
  }
  const idx = candidates.findIndex((n) => n.id === currentNodeId);
  if (idx === -1) {
    return candidates[0];
  }
  const nextIdx =
    (idx + (reverse ? -1 : 1) + candidates.length) % candidates.length;
  return candidates[nextIdx];
}

/**
 * Finds the nearest spatial neighbor node in the requested cardinal direction
 * for keyboard arrow navigation across the graph canvas.
 */
export function findDirectionalNeighborNode(
  currentNodeId: string,
  direction: NFlowDirection,
  nodes: readonly NFlowNode[],
  absolutePositions: ReadonlyMap<string, NFlowPoint>,
): NFlowNode | null {
  const current = nodes.find((n) => n.id === currentNodeId);
  if (!current) {
    return null;
  }

  const curPos = absolutePositions.get(current.id) ?? current.position;
  const curDims = getNodeDimensions(current);
  const cx = curPos.x + curDims.width / 2;
  const cy = curPos.y + curDims.height / 2;

  let best: NFlowNode | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const candidate of nodes) {
    if (
      candidate.id === currentNodeId ||
      candidate.hidden ||
      candidate.selectable === false
    ) {
      continue;
    }

    const pos = absolutePositions.get(candidate.id) ?? candidate.position;
    const dims = getNodeDimensions(candidate);
    const tx = pos.x + dims.width / 2;
    const ty = pos.y + dims.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let secondary = 0;

    if (direction === 'right') {
      if (dx <= 10) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -10) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 10) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else {
      if (dy >= -10) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    // Weight secondary-axis misalignment so neighbors along the same lane win
    const score = primary + secondary * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

/** Returns the name of a node for assistive technology. */
export function getAccessibleNodeLabel(node: NFlowNode): string {
  if (node.ariaLabel) {
    return node.ariaLabel;
  }
  const raw = node.data?.['title'] ?? node.data?.['label'];
  return typeof raw === 'string' && raw.length > 0 ? raw : node.id;
}
