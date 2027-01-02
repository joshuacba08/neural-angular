import type {
  NFlowEdge,
  NFlowEdgeDiff,
  NFlowGraphDiff,
  NFlowNode,
  NFlowNodeDiff,
  NFlowSnapshot,
} from './types.js';

export interface NFlowDiffOptions {
  /** Ignore tiny sub-pixel position changes below this threshold in flow units. Default: 1 */
  positionTolerance?: number;
  /** Ignore node position changes completely (compare topology & data only). Default: false */
  ignorePosition?: boolean;
}

function stableStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return String(value);
  }
  if (typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(
    ([a], [b]) => a.localeCompare(b),
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(',')}}`;
}

function compareNodeFields(
  before: NFlowNode,
  after: NFlowNode,
  positionTolerance: number,
  ignorePosition: boolean,
): string[] {
  const changed: string[] = [];

  if (!ignorePosition) {
    const dx = Math.abs(before.position.x - after.position.x);
    const dy = Math.abs(before.position.y - after.position.y);
    if (dx > positionTolerance || dy > positionTolerance) {
      changed.push('position');
    }
  }

  if ((before.type ?? 'default') !== (after.type ?? 'default')) {
    changed.push('type');
  }

  if ((before.parentId ?? null) !== (after.parentId ?? null)) {
    changed.push('parentId');
  }

  if (stableStringify(before.lanes) !== stableStringify(after.lanes)) {
    changed.push('lanes');
  }

  if (stableStringify(before.record) !== stableStringify(after.record)) {
    changed.push('record');
  }

  if ((before.layer ?? null) !== (after.layer ?? null)) {
    changed.push('layer');
  }

  if (Boolean(before.collapsed) !== Boolean(after.collapsed)) {
    changed.push('collapsed');
  }

  if (
    before.width !== after.width ||
    before.height !== after.height
  ) {
    changed.push('dimensions');
  }

  if (stableStringify(before.data) !== stableStringify(after.data)) {
    changed.push('data');
  }

  return changed;
}

function compareEdgeFields(before: NFlowEdge, after: NFlowEdge): string[] {
  const changed: string[] = [];

  if (
    before.source !== after.source ||
    before.target !== after.target ||
    (before.sourceHandle ?? null) !== (after.sourceHandle ?? null) ||
    (before.targetHandle ?? null) !== (after.targetHandle ?? null)
  ) {
    changed.push('connection');
  }

  if ((before.layer ?? null) !== (after.layer ?? null)) {
    changed.push('layer');
  }

  if ((before.type ?? 'bezier') !== (after.type ?? 'bezier')) {
    changed.push('type');
  }

  if (
    (before.label ?? '') !== (after.label ?? '') ||
    (before.startLabel ?? '') !== (after.startLabel ?? '') ||
    (before.endLabel ?? '') !== (after.endLabel ?? '')
  ) {
    changed.push('label');
  }

  if (stableStringify(before.waypoints ?? []) !== stableStringify(after.waypoints ?? [])) {
    changed.push('waypoints');
  }

  if (
    Boolean(before.animated) !== Boolean(after.animated) ||
    (before.animation ?? 'none') !== (after.animation ?? 'none')
  ) {
    changed.push('animation');
  }

  if (stableStringify(before.data ?? null) !== stableStringify(after.data ?? null)) {
    changed.push('data');
  }

  return changed;
}

/**
 * Computes a deterministic structural and data diff between two workflow snapshots.
 * Used for Visual Graph Diff overlays, PR reviews, and version comparison.
 */
export function diffWorkflowGraphs(
  base: Pick<NFlowSnapshot, 'nodes' | 'edges'>,
  target: Pick<NFlowSnapshot, 'nodes' | 'edges'>,
  options: NFlowDiffOptions = {},
): NFlowGraphDiff {
  const positionTolerance = options.positionTolerance ?? 1;
  const ignorePosition = options.ignorePosition ?? false;

  const baseNodes = new Map(base.nodes.map((n) => [n.id, n]));
  const targetNodes = new Map(target.nodes.map((n) => [n.id, n]));
  const nodes: Record<string, NFlowNodeDiff> = {};
  const removedNodeItems: NFlowNode[] = [];

  let addedNodes = 0;
  let removedNodes = 0;
  let modifiedNodes = 0;
  let unchangedNodes = 0;

  for (const [id, after] of targetNodes) {
    const before = baseNodes.get(id);
    if (!before) {
      nodes[id] = { id, status: 'added', changedFields: ['node'], after };
      addedNodes++;
      continue;
    }
    const changedFields = compareNodeFields(
      before,
      after,
      positionTolerance,
      ignorePosition,
    );
    if (changedFields.length > 0) {
      nodes[id] = { id, status: 'modified', changedFields, before, after };
      modifiedNodes++;
    } else {
      nodes[id] = { id, status: 'unchanged', changedFields: [], before, after };
      unchangedNodes++;
    }
  }

  for (const [id, before] of baseNodes) {
    if (!targetNodes.has(id)) {
      nodes[id] = { id, status: 'removed', changedFields: ['node'], before };
      removedNodeItems.push(before);
      removedNodes++;
    }
  }

  const baseEdges = new Map(base.edges.map((e) => [e.id, e]));
  const targetEdges = new Map(target.edges.map((e) => [e.id, e]));
  const edges: Record<string, NFlowEdgeDiff> = {};
  const removedEdgeItems: NFlowEdge[] = [];

  let addedEdges = 0;
  let removedEdges = 0;
  let modifiedEdges = 0;
  let unchangedEdges = 0;

  for (const [id, after] of targetEdges) {
    const before = baseEdges.get(id);
    if (!before) {
      edges[id] = { id, status: 'added', changedFields: ['edge'], after };
      addedEdges++;
      continue;
    }
    const changedFields = compareEdgeFields(before, after);
    if (changedFields.length > 0) {
      edges[id] = { id, status: 'modified', changedFields, before, after };
      modifiedEdges++;
    } else {
      edges[id] = { id, status: 'unchanged', changedFields: [], before, after };
      unchangedEdges++;
    }
  }

  for (const [id, before] of baseEdges) {
    if (!targetEdges.has(id)) {
      edges[id] = { id, status: 'removed', changedFields: ['edge'], before };
      removedEdgeItems.push(before);
      removedEdges++;
    }
  }

  const hasChanges =
    addedNodes > 0 ||
    removedNodes > 0 ||
    modifiedNodes > 0 ||
    addedEdges > 0 ||
    removedEdges > 0 ||
    modifiedEdges > 0;

  return {
    nodes,
    edges,
    removedNodeItems,
    removedEdgeItems,
    summary: {
      addedNodes,
      removedNodes,
      modifiedNodes,
      unchangedNodes,
      addedEdges,
      removedEdges,
      modifiedEdges,
      unchangedEdges,
      hasChanges,
    },
  };
}
