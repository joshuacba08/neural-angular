import type {
  NFlowConnection,
  NFlowDefaultEdgeOptions,
  NFlowEdge,
  NFlowEdgeChange,
  NFlowNode,
  NFlowNodeChange,
} from './types.js';

/** Returns the id of the edge that joins two handles. */
export function createEdgeId(connection: NFlowConnection): string {
  const sourceHandle = connection.sourceHandle ?? 'default';
  const targetHandle = connection.targetHandle ?? 'default';
  return `nf-edge__${connection.source}:${sourceHandle}->${connection.target}:${targetHandle}`;
}

/** Checks whether an edge joins the same handles as a connection. */
export function isSameConnection(
  edge: Pick<
    NFlowEdge,
    'source' | 'target' | 'sourceHandle' | 'targetHandle'
  >,
  connection: NFlowConnection,
): boolean {
  return (
    edge.source === connection.source &&
    edge.target === connection.target &&
    (edge.sourceHandle ?? null) === (connection.sourceHandle ?? null) &&
    (edge.targetHandle ?? null) === (connection.targetHandle ?? null)
  );
}

/**
 * Returns the nodes that come after a node following the edges, or the ones that
 * come before it. The node itself is only there if it is in a cycle.
 */
export function getReachableNodeIds(
  nodeId: string,
  edges: readonly Pick<NFlowEdge, 'source' | 'target'>[],
  direction: 'after' | 'before' = 'after',
): Set<string> {
  const next = new Map<string, string[]>();
  for (const { source, target } of edges) {
    const [from, to] = direction === 'after' ? [source, target] : [target, source];
    const list = next.get(from);
    if (list) {
      list.push(to);
    } else {
      next.set(from, [to]);
    }
  }
  const found = new Set<string>();
  const pending = [nodeId];
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    for (const other of next.get(id) ?? []) {
      if (!found.has(other)) {
        found.add(other);
        pending.push(other);
      }
    }
  }
  return found;
}

/** Checks whether a connection would let somebody go back to where they started. */
export function createsCycle(
  connection: Pick<NFlowConnection, 'source' | 'target'>,
  edges: readonly Pick<NFlowEdge, 'source' | 'target'>[],
): boolean {
  return (
    connection.source === connection.target ||
    getReachableNodeIds(connection.target, edges).has(connection.source)
  );
}

/**
 * Immutably adds an edge from a connection or edge object, preventing exact duplicates.
 */
export function addEdge<TData = Record<string, unknown>>(
  edgeParams: NFlowConnection | NFlowEdge<TData>,
  edges: readonly NFlowEdge<TData>[],
  defaults?: NFlowDefaultEdgeOptions,
): NFlowEdge<TData>[] {
  if (!edgeParams.source || !edgeParams.target) {
    return [...edges];
  }

  const alreadyExists = edges.some((edge) =>
    isSameConnection(edge, edgeParams),
  );
  if (alreadyExists) {
    return [...edges];
  }

  const candidateId =
    'id' in edgeParams && edgeParams.id
      ? edgeParams.id
      : createEdgeId(edgeParams);

  const newEdge: NFlowEdge<TData> = {
    ...(defaults ?? {}),
    ...edgeParams,
    id: candidateId,
    sourceHandle: edgeParams.sourceHandle ?? null,
    targetHandle: edgeParams.targetHandle ?? null,
  };

  return [...edges, newEdge];
}

/** Returns the nodes with a list of changes applied. */
export function applyNodeChanges<TData = Record<string, unknown>>(
  changes: readonly NFlowNodeChange<TData>[],
  nodes: readonly NFlowNode<TData>[],
): NFlowNode<TData>[] {
  if (changes.length === 0) {
    return [...nodes];
  }

  let next = [...nodes];

  for (const change of changes) {
    switch (change.type) {
      case 'position':
        next = next.map((node) =>
          node.id === change.id ? { ...node, position: change.position } : node,
        );
        break;
      case 'dimensions':
        next = next.map((node) =>
          node.id === change.id
            ? {
                ...node,
                width: change.dimensions.width,
                height: change.dimensions.height,
              }
            : node,
        );
        break;
      case 'select':
        next = next.map((node) =>
          node.id === change.id ? { ...node, selected: change.selected } : node,
        );
        break;
      case 'remove':
        next = next.filter((node) => node.id !== change.id);
        break;
      case 'add':
        if (!next.some((node) => node.id === change.item.id)) {
          next = [...next, change.item];
        }
        break;
      case 'replace':
        next = next.map((node) =>
          node.id === change.id ? change.item : node,
        );
        break;
    }
  }

  return next;
}

/** Returns the edges with a list of changes applied. */
export function applyEdgeChanges<TData = Record<string, unknown>>(
  changes: readonly NFlowEdgeChange<TData>[],
  edges: readonly NFlowEdge<TData>[],
): NFlowEdge<TData>[] {
  if (changes.length === 0) {
    return [...edges];
  }

  let next = [...edges];

  for (const change of changes) {
    switch (change.type) {
      case 'select':
        next = next.map((edge) =>
          edge.id === change.id ? { ...edge, selected: change.selected } : edge,
        );
        break;
      case 'remove':
        next = next.filter((edge) => edge.id !== change.id);
        break;
      case 'add':
        if (!next.some((edge) => edge.id === change.item.id)) {
          next = [...next, change.item];
        }
        break;
      case 'replace':
        next = next.map((edge) =>
          edge.id === change.id ? change.item : edge,
        );
        break;
    }
  }

  return next;
}

/** Returns the edges that start or end at any of the nodes. */
export function getConnectedEdges<TData = Record<string, unknown>>(
  nodeIds: readonly string[],
  edges: readonly NFlowEdge<TData>[],
): NFlowEdge<TData>[] {
  const idSet = new Set(nodeIds);
  return edges.filter((edge) => idSet.has(edge.source) || idSet.has(edge.target));
}

/** Returns the nodes with an edge to this node. */
export function getIncomers<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
>(
  nodeId: string,
  nodes: readonly NFlowNode<TNodeData>[],
  edges: readonly NFlowEdge<TEdgeData>[],
): NFlowNode<TNodeData>[] {
  const incomingSourceIds = new Set(
    edges.filter((e) => e.target === nodeId).map((e) => e.source),
  );
  return nodes.filter((node) => incomingSourceIds.has(node.id));
}

/** Returns the nodes that this node has an edge to. */
export function getOutgoers<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
>(
  nodeId: string,
  nodes: readonly NFlowNode<TNodeData>[],
  edges: readonly NFlowEdge<TEdgeData>[],
): NFlowNode<TNodeData>[] {
  const outgoingTargetIds = new Set(
    edges.filter((e) => e.source === nodeId).map((e) => e.target),
  );
  return nodes.filter((node) => outgoingTargetIds.has(node.id));
}
