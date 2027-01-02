import type { ApiManifest } from './manifest.ts';

export interface FlowNodeInput {
  id?: unknown;
  type?: unknown;
  position?: unknown;
  data?: unknown;
  parentId?: unknown;
  extent?: unknown;
  expandParent?: unknown;
  status?: unknown;
  [key: string]: unknown;
}

export interface FlowEdgeInput {
  id?: unknown;
  source?: unknown;
  target?: unknown;
  sourceHandle?: unknown;
  targetHandle?: unknown;
  type?: unknown;
  animation?: unknown;
  markerStart?: unknown;
  markerEnd?: unknown;
  [key: string]: unknown;
}

/** Handles of a node type. `null` stands for a handle without an id. */
export interface FlowNodeHandles {
  sources: (string | null)[];
  targets: (string | null)[];
}

export interface FlowGraphInput {
  nodes: FlowNodeInput[];
  edges: FlowEdgeInput[];
  /** Custom node types, with their handles when they are known. */
  nodeTypes?: Record<string, Partial<FlowNodeHandles>>;
  allowSelfConnections?: boolean;
}

export interface FlowReport {
  /** The graph does not render or behave as written. */
  errors: string[];
  /** The graph renders, but probably not as intended. */
  warnings: string[];
}

const BUILT_IN: Record<string, FlowNodeHandles> = {
  default: { sources: [null], targets: [null] },
  input: { sources: [null], targets: [] },
  output: { sources: [], targets: [null] },
  group: { sources: [], targets: [] },
};

/**
 * Node types added after 0.2: the component that shows them, and the handles
 * that it draws for a node.
 */
const ADDED_LATER: Record<
  string,
  {
    component: string;
    handles: (node: FlowNodeInput) => Partial<FlowNodeHandles>;
  }
> = {
  trigger: {
    component: 'NFlowTriggerNodeComponent',
    handles: () => ({ sources: ['out'], targets: [] }),
  },
  http: {
    component: 'NFlowHttpNodeComponent',
    handles: () => ({ sources: ['out'], targets: ['in'] }),
  },
  integration: {
    component: 'NFlowHttpNodeComponent',
    handles: () => ({ sources: ['out'], targets: ['in'] }),
  },
  subflow: {
    component: 'NFlowSubflowNodeComponent',
    handles: (node) => portsInData(node, 'id'),
  },
  code: {
    component: 'NFlowCodeNodeComponent',
    handles: (node) => portsInData(node, 'name'),
  },
  shape: {
    component: 'NFlowShapeNodeComponent',
    handles: ({ shapePorts }) => {
      if (shapePorts === undefined || shapePorts === null) {
        return { sources: ['out'], targets: ['in'] };
      }
      if (!Array.isArray(shapePorts)) return {};
      const idsOf = (type: string) =>
        textsOf(
          shapePorts.filter((port) => port?.type === type),
          'id',
        );
      return { sources: idsOf('source'), targets: idsOf('target') };
    },
  },
};

/** Checks a graph for `n-flow` before it is rendered. */
export function validateFlow(
  graph: FlowGraphInput,
  manifest: ApiManifest,
): FlowReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const allowed = (typeName: string) => literalsOf(manifest, typeName);
  const nodes = new Map<string, FlowNodeInput>();

  graph.nodes.forEach((node, index) => {
    if (typeof node.id !== 'string' || node.id === '') {
      errors.push(`nodes[${index}] needs an "id" with text.`);
      return;
    }
    const where = `Node "${node.id}"`;
    if (nodes.has(node.id)) errors.push(`${where} appears more than once.`);
    nodes.set(node.id, node);
    if (!isPoint(node.position)) {
      errors.push(`${where} needs "position" with numeric "x" and "y".`);
    }
    if (typeof node.data !== 'object' || node.data === null) {
      errors.push(`${where} needs a "data" object. It can be empty.`);
    }
    checkValue(where, 'status', node.status, allowed('NFlowExecutionStatus'));
    const shape = (node.appearance as { shape?: unknown } | undefined | null)
      ?.shape;
    const shapes = allowed('NFlowBuiltInShape');
    if (shapes.length === 0) {
      // Before 0.12, a flow only had its own shapes.
      checkValue(where, 'appearance.shape', shape, allowed('NFlowNodeShape'));
    } else if (shape && !shapes.includes(String(shape))) {
      warnings.push(
        `${where} has the shape "${shape}". Register it in [shapes], or use one of: ${shapes.join(', ')}.`,
      );
    }
    const type = node.type ?? 'default';
    if (typeof type !== 'string') {
      errors.push(`${where} has a "type" that is not text.`);
    } else if (!handlesOf(node, graph, manifest)) {
      warnings.push(
        `${where} has the type "${type}". Register it in [nodeTypes] or with an nFlowNodeTemplate.`,
      );
    }
  });

  for (const [id, node] of nodes) {
    const { parentId } = node;
    if (parentId === undefined || parentId === null) {
      if (node.extent === 'parent' || node.expandParent) {
        warnings.push(
          `Node "${id}" uses "extent" or "expandParent", which need a "parentId".`,
        );
      }
    } else if (!nodes.has(String(parentId))) {
      errors.push(
        `Node "${id}" has the parent "${parentId}", which does not exist.`,
      );
    } else if (isInsideItself(id, nodes)) {
      errors.push(`Node "${id}" is inside itself through "parentId".`);
    }
  }

  const edgeIds = new Set<string>();
  const connections = new Map<string, string>();
  graph.edges.forEach((edge, index) => {
    if (typeof edge.id !== 'string' || edge.id === '') {
      errors.push(`edges[${index}] needs an "id" with text.`);
    } else if (edgeIds.has(edge.id)) {
      errors.push(`Edge "${edge.id}" appears more than once.`);
    } else {
      edgeIds.add(edge.id);
    }
    const name = typeof edge.id === 'string' && edge.id ? edge.id : `#${index}`;
    const where = `Edge "${name}"`;
    for (const end of ['source', 'target'] as const) {
      const node = nodes.get(String(edge[end]));
      if (!node) {
        errors.push(
          `${where} has the ${end} "${edge[end]}", which is not a node. It will not be drawn.`,
        );
      } else {
        checkHandle(where, edge, end, node);
      }
    }
    if (edge.source === edge.target && !graph.allowSelfConnections) {
      warnings.push(
        `${where} connects "${edge.source}" to itself. Users cannot draw that unless [allowSelfConnections] is on.`,
      );
    }
    const key = JSON.stringify([
      edge.source,
      edge.sourceHandle ?? null,
      edge.target,
      edge.targetHandle ?? null,
    ]);
    const twin = connections.get(key);
    if (twin)
      warnings.push(`${where} repeats the connection of edge "${twin}".`);
    else connections.set(key, name);

    checkValue(where, 'type', edge.type, allowed('NFlowEdgeType'));
    checkValue(
      where,
      'animation',
      edge.animation,
      allowed('NFlowEdgeAnimation'),
    );
    for (const side of ['markerStart', 'markerEnd'] as const) {
      const marker = edge[side];
      const type =
        typeof marker === 'object' && marker !== null
          ? (marker as { type?: unknown }).type
          : marker;
      checkValue(where, side, type, [...allowed('NFlowMarkerType'), ...allowed('NFlowMarkerInput')]);
    }
  });

  return { errors, warnings };

  function checkHandle(
    where: string,
    edge: FlowEdgeInput,
    end: 'source' | 'target',
    node: FlowNodeInput,
  ): void {
    const type = typeof node.type === 'string' ? node.type : 'default';
    const handles = handlesOf(node, graph, manifest)?.[`${end}s`];
    if (!handles) return;
    const wanted = edge[`${end}Handle`] ?? null;
    if (handles.length === 0) {
      warnings.push(
        `${where}: "${node.id}", of type "${type}", has no ${end} handle.`,
      );
    } else if (wanted !== null && !handles.includes(wanted as string)) {
      const known = handles.filter((handle) => handle !== null);
      warnings.push(
        `${where}: "${node.id}" has no ${end} handle "${wanted}". ` +
          (known.length > 0
            ? `Use one of: ${known.join(', ')}.`
            : `Leave out "${end}Handle", because its handle has no id.`),
      );
    } else if (
      wanted === null &&
      !handles.includes(null) &&
      handles.length > 1
    ) {
      warnings.push(
        `${where}: "${node.id}" has several ${end} handles. Set "${end}Handle" to one of: ${handles.join(', ')}.`,
      );
    }
  }

  function checkValue(
    where: string,
    property: string,
    value: unknown,
    values: string[],
  ): void {
    if (value === undefined || value === null || values.length === 0) return;
    if (!values.includes(value as string)) {
      errors.push(
        `${where} has ${property} "${value}". Use one of: ${values.join(', ')}.`,
      );
    }
  }
}

function handlesOf(
  node: FlowNodeInput,
  graph: FlowGraphInput,
  manifest: ApiManifest,
): Partial<FlowNodeHandles> | undefined {
  const type = typeof node.type === 'string' ? node.type : 'default';
  const added = own(ADDED_LATER, type);
  const isAvailable = manifest.declarations.some(
    ({ name }) => name === added?.component,
  );
  return (
    own(graph.nodeTypes, type) ??
    own(graph.nodeTypes, '*') ??
    own(BUILT_IN, type) ??
    (isAvailable ? added?.handles(node) : undefined)
  );
}

/** Handles of the nodes that list their `inputs` and `outputs` in `data`. */
function portsInData(
  { data }: FlowNodeInput,
  key: 'id' | 'name',
): Partial<FlowNodeHandles> {
  const { inputs, outputs } = (data ?? {}) as Record<string, unknown>;
  return {
    ...(Array.isArray(outputs) ? { sources: textsOf(outputs, key) } : {}),
    ...(Array.isArray(inputs) ? { targets: textsOf(inputs, key) } : {}),
  };
}

function textsOf(items: readonly unknown[], key: string): string[] {
  return items
    .map((item) => (item as Record<string, unknown> | null)?.[key])
    .filter((value) => typeof value === 'string');
}

function own<T>(record: Record<string, T> | undefined, key: string) {
  return record && Object.hasOwn(record, key) ? record[key] : undefined;
}

/** The strings of a union type, read from the manifest of the version in use. */
function literalsOf(manifest: ApiManifest, typeName: string): string[] {
  const definition = manifest.types.find(
    ({ name }) => name === typeName,
  )?.definition;
  return [...(definition ?? '').matchAll(/'([^']+)'/g)].map(
    (match) => match[1],
  );
}

function isPoint(value: unknown): boolean {
  const point = value as { x?: unknown; y?: unknown } | null | undefined;
  return Number.isFinite(point?.x) && Number.isFinite(point?.y);
}

function isInsideItself(
  id: string,
  nodes: Map<string, FlowNodeInput>,
): boolean {
  const seen = new Set<unknown>();
  let parent = nodes.get(id)?.parentId;
  while (parent !== undefined && parent !== null && !seen.has(parent)) {
    if (parent === id) return true;
    seen.add(parent);
    parent = nodes.get(String(parent))?.parentId;
  }
  return false;
}
