import { getNodeDimensions } from './viewport.js';
import { layoutWorkflowGraph } from './layout.js';
import { addEdge } from './graph.js';
import type {
  NFlowDimensions,
  NFlowEdge,
  NFlowLayoutOptions,
  NFlowNode,
  NFlowPoint,
  NFlowSubflowDefinition,
  NFlowSubflowInstanceData,
  NFlowSubflowPort,
} from './types.js';

/**
 * Splits an existing edge `A -> B` by inserting `newNode` directly onto the wire,
 * creating `A -> newNode -> B` while preserving original handles and edge metadata.
 */
export function insertNodeOnEdge(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  edgeId: string,
  newNode: NFlowNode,
  options: {
    targetHandle?: string | null;
    sourceHandle?: string | null;
    position?: NFlowPoint;
  } = {},
): { nodes: NFlowNode[]; edges: NFlowEdge[]; insertedNode: NFlowNode } {
  const targetEdge = edges.find((e) => e.id === edgeId);
  if (!targetEdge) {
    return {
      nodes: [...nodes],
      edges: [...edges],
      insertedNode: newNode,
    };
  }

  const sourceNode = nodes.find((n) => n.id === targetEdge.source);
  const destNode = nodes.find((n) => n.id === targetEdge.target);

  let position = options.position ?? newNode.position;
  if (!options.position && sourceNode && destNode) {
    const dims = getNodeDimensions(newNode);
    position = {
      x: Math.round(
        (sourceNode.position.x + destNode.position.x) / 2,
      ),
      y: Math.round(
        (sourceNode.position.y + destNode.position.y) / 2 +
          (dims.height > 0 ? 0 : 0),
      ),
    };
  }

  const insertedNode: NFlowNode = {
    ...newNode,
    position: { ...position },
  };

  const incomingEdge: NFlowEdge = {
    ...targetEdge,
    id: `${targetEdge.id}__in_${insertedNode.id}`,
    target: insertedNode.id,
    targetHandle: options.targetHandle ?? null,
    endLabel: undefined,
    waypoints: undefined,
  };

  const outgoingEdge: NFlowEdge = {
    ...targetEdge,
    id: `${targetEdge.id}__out_${insertedNode.id}`,
    source: insertedNode.id,
    sourceHandle: options.sourceHandle ?? null,
    label: undefined,
    startLabel: undefined,
    waypoints: undefined,
  };

  const nextEdges = [
    ...edges.filter((e) => e.id !== edgeId),
    incomingEdge,
    outgoingEdge,
  ];

  return {
    nodes: [...nodes, insertedNode],
    edges: nextEdges,
    insertedNode,
  };
}

/**
 * Deletes the specified nodes and automatically reconnects each deleted node's
 * incoming neighbors directly to its outgoing neighbors (healing the flow).
 * `canConnect` can leave out some of the new edges.
 */
export function deleteNodesAndReconnect(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  nodeIdsToDelete: Iterable<string>,
  canConnect: (edge: NFlowEdge, edges: readonly NFlowEdge[]) => boolean = () =>
    true,
): { nodes: NFlowNode[]; edges: NFlowEdge[]; reconnectedEdges: NFlowEdge[] } {
  const deleteSet = new Set(nodeIdsToDelete);
  if (deleteSet.size === 0) {
    return { nodes: [...nodes], edges: [...edges], reconnectedEdges: [] };
  }

  // Build adjacency maps for walking across chains of multiple deleted nodes
  const incomingByNode = new Map<string, NFlowEdge[]>();
  const outgoingByNode = new Map<string, NFlowEdge[]>();
  for (const edge of edges) {
    const inc = incomingByNode.get(edge.target) ?? [];
    inc.push(edge);
    incomingByNode.set(edge.target, inc);

    const out = outgoingByNode.get(edge.source) ?? [];
    out.push(edge);
    outgoingByNode.set(edge.source, out);
  }

  const findSurvivingSources = (
    nodeId: string,
    visited = new Set<string>(),
  ): Array<{
    source: string;
    sourceHandle?: string | null;
    template: NFlowEdge;
  }> => {
    if (visited.has(nodeId)) return [];
    visited.add(nodeId);
    const result: Array<{
      source: string;
      sourceHandle?: string | null;
      template: NFlowEdge;
    }> = [];
    for (const edge of incomingByNode.get(nodeId) ?? []) {
      if (!deleteSet.has(edge.source)) {
        result.push({
          source: edge.source,
          sourceHandle: edge.sourceHandle,
          template: edge,
        });
      } else {
        result.push(...findSurvivingSources(edge.source, visited));
      }
    }
    return result;
  };

  const findSurvivingTargets = (
    nodeId: string,
    visited = new Set<string>(),
  ): Array<{ target: string; targetHandle?: string | null }> => {
    if (visited.has(nodeId)) return [];
    visited.add(nodeId);
    const result: Array<{ target: string; targetHandle?: string | null }> = [];
    for (const edge of outgoingByNode.get(nodeId) ?? []) {
      if (!deleteSet.has(edge.target)) {
        result.push({
          target: edge.target,
          targetHandle: edge.targetHandle,
        });
      } else {
        result.push(...findSurvivingTargets(edge.target, visited));
      }
    }
    return result;
  };

  let nextEdges = edges.filter(
    (e) => !deleteSet.has(e.source) && !deleteSet.has(e.target),
  );
  const reconnectedEdges: NFlowEdge[] = [];

  for (const deletedId of deleteSet) {
    const sources = findSurvivingSources(deletedId);
    const targets = findSurvivingTargets(deletedId);

    for (const s of sources) {
      for (const t of targets) {
        if (s.source === t.target) continue;
        const candidate: NFlowEdge = {
          ...s.template,
          id: `e-heal-${s.source}-${t.target}-${reconnectedEdges.length + 1}`,
          source: s.source,
          sourceHandle: s.sourceHandle ?? null,
          target: t.target,
          targetHandle: t.targetHandle ?? null,
          waypoints: undefined,
        };
        if (!canConnect(candidate, nextEdges)) continue;
        const beforeLen = nextEdges.length;
        nextEdges = addEdge(candidate, nextEdges);
        if (nextEdges.length > beforeLen) {
          reconnectedEdges.push(nextEdges[nextEdges.length - 1]);
        }
      }
    }
  }

  const nextNodes = nodes.filter((n) => !deleteSet.has(n.id));
  return { nodes: nextNodes, edges: nextEdges, reconnectedEdges };
}

/**
 * Rearranges either the downstream branch starting at `rootNodeId` (when provided)
 * or the entire graph while strictly preserving the exact coordinates of all `pinned: true` nodes.
 */
export function rearrangeBranchPreservingPinned(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  rootNodeId: string | null,
  measured?: ReadonlyMap<string, NFlowDimensions>,
  options: NFlowLayoutOptions = {},
): NFlowNode[] {
  const branchIds = new Set<string>();

  if (rootNodeId) {
    // Collect downstream reachable nodes in the branch
    const queue = [rootNodeId];
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (branchIds.has(id)) continue;
      branchIds.add(id);
      for (const edge of edges) {
        if (edge.source === id && !branchIds.has(edge.target)) {
          queue.push(edge.target);
        }
      }
    }
  } else {
    for (const n of nodes) {
      if (!n.parentId) {
        branchIds.add(n.id);
      }
    }
  }

  const branchNodes = nodes.filter((n) => branchIds.has(n.id) && !n.parentId);
  if (branchNodes.length === 0) {
    return [...nodes];
  }

  const branchEdges = edges.filter(
    (e) => branchIds.has(e.source) && branchIds.has(e.target),
  );

  // Anchor origin to the root node's current position if available
  const rootNode = rootNodeId
    ? branchNodes.find((n) => n.id === rootNodeId)
    : undefined;
  const minX = Math.min(...branchNodes.map((n) => n.position.x));
  const minY = Math.min(...branchNodes.map((n) => n.position.y));
  const origin: NFlowPoint = options.origin ?? {
    x: rootNode ? rootNode.position.x : minX,
    y: rootNode ? rootNode.position.y : minY,
  };

  const laidOut = layoutWorkflowGraph(branchNodes, branchEdges, measured, {
    ...options,
    origin,
  });
  const laidOutPosById = new Map(laidOut.map((n) => [n.id, n.position]));

  return nodes.map((node) => {
    // Never move pinned nodes or nodes outside the target branch
    if (node.pinned || !laidOutPosById.has(node.id)) {
      return node;
    }
    return {
      ...node,
      position: { ...laidOutPosById.get(node.id)! },
    };
  });
}

function makePortSlug(raw: string, fallback: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return slug || fallback;
}

/**
 * Extracts a selection of nodes into a reusable subflow definition with automatically
 * discovered named input and output ports, replacing the selection with a single
 * subflow instance node whose external wires are preserved cleanly.
 */
export function extractSubflowFromSelection(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  selectedNodeIds: Iterable<string>,
  options: {
    id: string;
    name: string;
    description?: string;
    instanceId?: string;
  },
): {
  definition: NFlowSubflowDefinition;
  instanceNode: NFlowNode<NFlowSubflowInstanceData>;
  nodes: NFlowNode[];
  edges: NFlowEdge[];
} | null {
  const selectedSet = new Set(selectedNodeIds);
  const selectedNodes = nodes.filter(
    (n) => selectedSet.has(n.id) && n.type !== 'group' && !n.lanes,
  );
  if (selectedNodes.length === 0) {
    return null;
  }

  const exactSelectedIds = new Set(selectedNodes.map((n) => n.id));
  const minX = Math.min(...selectedNodes.map((n) => n.position.x));
  const minY = Math.min(...selectedNodes.map((n) => n.position.y));
  const avgX = Math.round(
    selectedNodes.reduce((sum, n) => sum + n.position.x, 0) /
      selectedNodes.length,
  );
  const avgY = Math.round(
    selectedNodes.reduce((sum, n) => sum + n.position.y, 0) /
      selectedNodes.length,
  );

  const internalNodes: NFlowNode[] = selectedNodes.map((n) => ({
    ...n,
    selected: false,
    parentId: undefined,
    position: {
      x: Math.round(n.position.x - minX),
      y: Math.round(n.position.y - minY),
    },
    data: { ...n.data },
  }));

  const internalEdges: NFlowEdge[] = [];
  const incomingBoundary: NFlowEdge[] = [];
  const outgoingBoundary: NFlowEdge[] = [];
  const untouchedEdges: NFlowEdge[] = [];

  for (const edge of edges) {
    const srcIn = exactSelectedIds.has(edge.source);
    const tgtIn = exactSelectedIds.has(edge.target);
    if (srcIn && tgtIn) {
      internalEdges.push({ ...edge });
    } else if (!srcIn && tgtIn) {
      incomingBoundary.push(edge);
    } else if (srcIn && !tgtIn) {
      outgoingBoundary.push(edge);
    } else {
      untouchedEdges.push(edge);
    }
  }

  // Build deduplicated named input ports
  const inputs: NFlowSubflowPort[] = [];
  const inputPortKeyMap = new Map<string, NFlowSubflowPort>();

  for (const edge of incomingBoundary) {
    const key = `${edge.target}::${edge.targetHandle ?? ''}`;
    let port = inputPortKeyMap.get(key);
    if (!port) {
      const idx = inputs.length + 1;
      const name =
        edge.label?.trim() ||
        (edge.targetHandle ? `${edge.targetHandle}` : `input_${idx}`);
      port = {
        id: `in_${idx}_${makePortSlug(name, `p${idx}`)}`,
        name,
        direction: 'input',
        internalNodeId: edge.target,
        internalHandleId: edge.targetHandle ?? null,
      };
      inputs.push(port);
      inputPortKeyMap.set(key, port);
    }
  }

  if (inputs.length === 0) {
    inputs.push({
      id: 'in_1_input',
      name: 'input',
      direction: 'input',
      internalNodeId: internalNodes[0].id,
      internalHandleId: null,
    });
  }

  // Build deduplicated named output ports
  const outputs: NFlowSubflowPort[] = [];
  const outputPortKeyMap = new Map<string, NFlowSubflowPort>();

  for (const edge of outgoingBoundary) {
    const key = `${edge.source}::${edge.sourceHandle ?? ''}`;
    let port = outputPortKeyMap.get(key);
    if (!port) {
      const idx = outputs.length + 1;
      const name =
        edge.label?.trim() ||
        (edge.sourceHandle ? `${edge.sourceHandle}` : `output_${idx}`);
      port = {
        id: `out_${idx}_${makePortSlug(name, `p${idx}`)}`,
        name,
        direction: 'output',
        internalNodeId: edge.source,
        internalHandleId: edge.sourceHandle ?? null,
      };
      outputs.push(port);
      outputPortKeyMap.set(key, port);
    }
  }

  if (outputs.length === 0) {
    const lastInternal = internalNodes[internalNodes.length - 1];
    outputs.push({
      id: 'out_1_output',
      name: 'output',
      direction: 'output',
      internalNodeId: lastInternal.id,
      internalHandleId: null,
    });
  }

  const maxPorts = Math.max(inputs.length, outputs.length);
  const width = 248;
  const height = Math.max(108, 66 + maxPorts * 26);

  const definition: NFlowSubflowDefinition = {
    id: options.id,
    name: options.name,
    description: options.description,
    version: '1.0.0',
    inputs,
    outputs,
    nodes: internalNodes,
    edges: internalEdges,
    width,
    height,
  };

  const instanceNode = instantiateSubflow(
    definition,
    { x: avgX, y: avgY },
    options.instanceId ?? `${options.id}-inst-1`,
    1,
  );

  // Rewire external edges to the subflow instance's named ports
  const rewiredEdges: NFlowEdge[] = [...untouchedEdges];

  for (const edge of incomingBoundary) {
    const key = `${edge.target}::${edge.targetHandle ?? ''}`;
    const port = inputPortKeyMap.get(key) ?? inputs[0];
    rewiredEdges.push({
      ...edge,
      id: `${edge.id}__sf_in`,
      target: instanceNode.id,
      targetHandle: port.id,
      waypoints: undefined,
    });
  }

  for (const edge of outgoingBoundary) {
    const key = `${edge.source}::${edge.sourceHandle ?? ''}`;
    const port = outputPortKeyMap.get(key) ?? outputs[0];
    rewiredEdges.push({
      ...edge,
      id: `${edge.id}__sf_out`,
      source: instanceNode.id,
      sourceHandle: port.id,
      waypoints: undefined,
    });
  }

  const remainingNodes = nodes.filter((n) => !exactSelectedIds.has(n.id));
  return {
    definition,
    instanceNode,
    nodes: [...remainingNodes, instanceNode],
    edges: rewiredEdges,
  };
}

/**
 * Instantiates a saved reusable subflow definition as a single node on the canvas
 * with all its named input and output ports ready to connect.
 */
export function instantiateSubflow(
  definition: NFlowSubflowDefinition,
  position: NFlowPoint,
  instanceId: string,
  instanceIndex?: number,
): NFlowNode<NFlowSubflowInstanceData> {
  return {
    id: instanceId,
    type: 'subflow',
    position: { ...position },
    width: definition.width,
    height: definition.height,
    selected: true,
    data: {
      subflowId: definition.id,
      name: definition.name,
      description: definition.description,
      inputs: definition.inputs.map((p) => ({ ...p })),
      outputs: definition.outputs.map((p) => ({ ...p })),
      nodeCount: definition.nodes.length,
      instanceIndex,
    },
  };
}
