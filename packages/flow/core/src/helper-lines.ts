import type {
  NFlowDimensions,
  NFlowHelperLine,
  NFlowNode,
  NFlowPoint,
  NFlowRect,
} from './types.js';
import { getNodeDimensions } from './viewport.js';

export interface NFlowHelperLineResult {
  snappedPosition: NFlowPoint;
  lines: NFlowHelperLine[];
}

/**
 * Computes magnetic alignment guidelines (left, center-X, right, top, center-Y, bottom)
 * between a dragged node and all stationary visible nodes within `threshold` flow pixels.
 */
export function resolveHelperLines(
  draggingNodeId: string,
  candidatePosition: NFlowPoint,
  candidateDimensions: NFlowDimensions,
  nodes: readonly NFlowNode[],
  measured?: ReadonlyMap<string, NFlowDimensions>,
  excludedNodeIds?: ReadonlySet<string>,
  threshold = 7,
  absolutePositions?: ReadonlyMap<string, NFlowPoint>,
): NFlowHelperLineResult {
  const dragLeft = candidatePosition.x;
  const dragRight = candidatePosition.x + candidateDimensions.width;
  const dragCenterX = candidatePosition.x + candidateDimensions.width / 2;

  const dragTop = candidatePosition.y;
  const dragBottom = candidatePosition.y + candidateDimensions.height;
  const dragCenterY = candidatePosition.y + candidateDimensions.height / 2;

  let bestVerticalDist = threshold + 0.001;
  let snappedX = candidatePosition.x;
  let verticalLine: NFlowHelperLine | null = null;

  let bestHorizontalDist = threshold + 0.001;
  let snappedY = candidatePosition.y;
  let horizontalLine: NFlowHelperLine | null = null;

  for (const other of nodes) {
    if (
      other.hidden ||
      other.id === draggingNodeId ||
      excludedNodeIds?.has(other.id)
    ) {
      continue;
    }

    const otherDims = getNodeDimensions(other, measured);
    const otherAbs = absolutePositions?.get(other.id) ?? other.position;
    const otherRect: NFlowRect = {
      x: otherAbs.x,
      y: otherAbs.y,
      width: otherDims.width,
      height: otherDims.height,
    };

    const otherLeft = otherRect.x;
    const otherRight = otherRect.x + otherRect.width;
    const otherCenterX = otherRect.x + otherRect.width / 2;

    const otherTop = otherRect.y;
    const otherBottom = otherRect.y + otherRect.height;
    const otherCenterY = otherRect.y + otherRect.height / 2;

    // Vertical alignment checks (snap X)
    const verticalChecks: readonly [number, number, number][] = [
      [dragLeft, otherLeft, otherLeft],
      [dragRight, otherRight, otherRight - candidateDimensions.width],
      [dragCenterX, otherCenterX, otherCenterX - candidateDimensions.width / 2],
      [dragLeft, otherRight, otherRight],
      [dragRight, otherLeft, otherLeft - candidateDimensions.width],
    ];

    for (const [dragAnchor, targetX, nextX] of verticalChecks) {
      const dist = Math.abs(dragAnchor - targetX);
      if (dist < bestVerticalDist) {
        bestVerticalDist = dist;
        snappedX = nextX;
        const spanStart = Math.min(dragTop, otherTop) - 20;
        const spanEnd = Math.max(dragBottom, otherBottom) + 20;
        verticalLine = {
          orientation: 'vertical',
          position: targetX,
          start: spanStart,
          end: spanEnd,
          distance: Math.round(
            Math.max(0, Math.max(dragTop - otherBottom, otherTop - dragBottom)),
          ),
        };
      }
    }

    // Horizontal alignment checks (snap Y)
    const horizontalChecks: readonly [number, number, number][] = [
      [dragTop, otherTop, otherTop],
      [dragBottom, otherBottom, otherBottom - candidateDimensions.height],
      [dragCenterY, otherCenterY, otherCenterY - candidateDimensions.height / 2],
      [dragTop, otherBottom, otherBottom],
      [dragBottom, otherTop, otherTop - candidateDimensions.height],
    ];

    for (const [dragAnchor, targetY, nextY] of horizontalChecks) {
      const dist = Math.abs(dragAnchor - targetY);
      if (dist < bestHorizontalDist) {
        bestHorizontalDist = dist;
        snappedY = nextY;
        const spanStart = Math.min(dragLeft, otherLeft) - 20;
        const spanEnd = Math.max(dragRight, otherRight) + 20;
        horizontalLine = {
          orientation: 'horizontal',
          position: targetY,
          start: spanStart,
          end: spanEnd,
          distance: Math.round(
            Math.max(0, Math.max(dragLeft - otherRight, otherLeft - dragRight)),
          ),
        };
      }
    }
  }

  const lines: NFlowHelperLine[] = [];
  if (verticalLine) {
    lines.push(verticalLine);
  }
  if (horizontalLine) {
    lines.push(horizontalLine);
  }

  return {
    snappedPosition: { x: snappedX, y: snappedY },
    lines,
  };
}
