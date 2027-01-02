import { getHandleAnchorPoint } from './paths.js';
import { findRecordField, getRecordAnchor } from './record.js';
import { getShapeAnchor } from './shapes.js';
import type {
  NFlowEdge,
  NFlowHandleType,
  NFlowNode,
  NFlowPoint,
  NFlowPosition,
  NFlowRect,
  NFlowShapeDefinition,
} from './types.js';

/**
 * Whether a node has several handles of a type, so the id of an edge says which
 * one it uses. A floating edge only leaves the handle of a node with one.
 */
export function hasSeveralHandles(
  type: NFlowHandleType,
  handles: readonly { readonly type: NFlowHandleType }[],
): boolean {
  return handles.filter((handle) => handle.type === type).length > 1;
}

export interface NFlowFloatingEnd {
  readonly point: NFlowPoint;
  readonly position: NFlowPosition;
}

/** Side of `rect` that looks at `other`. */
export function getFacingSide(
  rect: NFlowRect,
  other: NFlowRect,
  floating: NFlowEdge['floating'] = true,
): NFlowPosition {
  const x = other.x + other.width / 2 - rect.x - rect.width / 2;
  const y = other.y + other.height / 2 - rect.y - rect.height / 2;
  const isSideways =
    floating === 'horizontal' ||
    (floating !== 'vertical' &&
      Math.abs(x) * (rect.height + other.height) >=
        Math.abs(y) * (rect.width + other.width));
  return isSideways ? (x < 0 ? 'left' : 'right') : y < 0 ? 'top' : 'bottom';
}

/**
 * Whether an end of an edge goes to the side that looks at the other node. The
 * ones of a table or a class do it unless the edge has `floating: false`.
 */
export function isFloatingEnd(
  edge: Pick<NFlowEdge, 'floating' | 'sourceHandle' | 'targetHandle'>,
  type: NFlowHandleType,
  node: NFlowNode,
  handles: readonly { readonly type: NFlowHandleType }[],
  joinsItself = false,
): boolean {
  if (joinsItself) {
    return edge.floating !== false && !!findRecordField(node, edge[`${type}Handle`]);
  }
  return (
    (edge.floating ?? !!node.record) !== false &&
    (!edge[`${type}Handle`] ||
      !!node.record ||
      !hasSeveralHandles(type, node.shapePorts ?? handles))
  );
}

/**
 * End of a floating edge: the middle of the side of `rect` that looks at
 * `other`. In a table or a class, `fieldId` takes it to the row of a field.
 */
export function getFloatingEnd(
  node: NFlowNode,
  rect: NFlowRect,
  other: NFlowRect,
  floating?: NFlowEdge['floating'],
  shapes?: readonly NFlowShapeDefinition[],
  fieldId?: string | null,
): NFlowFloatingEnd {
  const inField = fieldId ? getRecordAnchor(node, rect, fieldId, { other }) : null;
  if (inField) {
    return inField;
  }
  const position = getFacingSide(rect, other, floating);
  const shapePorts = [{ id: '', type: 'source', position }] as const;
  return {
    position,
    point:
      getShapeAnchor({ ...node, shapePorts: [...shapePorts] }, rect, rect, 'source', '', shapes) ??
      getHandleAnchorPoint(rect, rect, position),
  };
}
