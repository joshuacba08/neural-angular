import type {
  NFlowEdge,
  NFlowLayer,
  NFlowNode,
  NFlowSnapshot,
  NFlowViewport,
} from './types.js';

/** Version of what `toObject()` gives. It changes when an older Flow could not read it. */
export const N_FLOW_FORMAT_VERSION = 1;

/** What is wrong in a saved flow. */
export type NFlowSavedIssueCode =
  /** The text is not JSON. */
  | 'json'
  /** A newer Flow saved it. */
  | 'version'
  /** A field is missing or has something else. */
  | 'value'
  /** Two nodes, edges or layers have the same id. */
  | 'duplicate'
  /** It names a node that is not there. */
  | 'missing-node'
  /** A node is inside itself. */
  | 'cycle';

export interface NFlowSavedIssue {
  readonly code: NFlowSavedIssueCode;
  /** Where it is, such as `nodes[2].position`. */
  readonly path: string;
  /** In English, for the console or a log. */
  readonly message: string;
}

/** A flow that was saved. The ones of other programs can come without a viewport. */
export type NFlowSavedFlow<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
> = Omit<NFlowSnapshot<TNodeData, TEdgeData>, 'viewport'> & {
  viewport?: NFlowViewport;
};

export interface NFlowParseResult<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
> {
  /** It is `null` if something is wrong and `repair` could not help. */
  readonly flow: NFlowSavedFlow<TNodeData, TEdgeData> | null;
  /** What is wrong. With `repair`, what was left out. */
  readonly issues: readonly NFlowSavedIssue[];
}

export interface NFlowParseOptions {
  /** Leaves out what is wrong, and opens the rest. */
  repair?: boolean;
}

type Check = (value: unknown) => boolean;
type Fields = Readonly<Record<string, readonly [check: Check, expected: string]>>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string';
const isId = (value: unknown): value is string => isText(value) && value !== '';
const isNumber = (value: unknown): value is number => Number.isFinite(value);
const isSize = (value: unknown): value is number => isNumber(value) && value > 0;
const isPoint: Check = (value) =>
  isRecord(value) && isNumber(value['x']) && isNumber(value['y']);
const isListOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);
const isOneOf =
  (...values: unknown[]): Check =>
  (value) =>
    values.includes(value);

const text = [isText, 'a text'] as const;
const flag = [isOneOf(true, false), 'true or false'] as const;
const number = [isNumber, 'a number'] as const;
const size = [isSize, 'a number greater than 0'] as const;
const oneOf = (...values: string[]) =>
  [isOneOf(...values), `one of ${values.join(', ')}`] as const;
const side = oneOf('top', 'right', 'bottom', 'left');
const dash = [
  (value) =>
    isOneOf('solid', 'dashed', 'dotted', 'dashdot')(value) ||
    isListOf((length) => isNumber(length) && length >= 0)(value),
  'the name of a dash or a list of lengths',
] as const satisfies readonly [Check, string];

/** Whether the fields of a record that are present have what they should. */
const fits = (value: unknown, fields: Fields): value is Record<string, unknown> =>
  isRecord(value) &&
  Object.entries(fields).every(
    ([name, [check]]) => value[name] == null || check(value[name]),
  );

const isMarker: Check = (value) =>
  isText(value) ||
  (isRecord(value) &&
    isText(value['type']) &&
    fits(value, { color: text, width: size, height: size, strokeWidth: number }));
const marker = [isMarker, 'a marker'] as const;

const isPort: Check = (value) =>
  fits(value, { label: text, portType: text, position: side }) &&
  isId(value['id']) &&
  isOneOf('source', 'target')(value['type']);

const isPart: Check = (value) =>
  fits(value, { color: text }) &&
  isId(value['id']) &&
  isText(value['label']) &&
  isSize(value['size']);

const isLanes: Check = (value) =>
  fits(value, {
    direction: oneOf('horizontal', 'vertical'),
    phases: [isListOf(isPart), ''],
  }) &&
  isListOf(isPart)(value['lanes']) &&
  (value['lanes'] as unknown[]).length > 0;

const isField: Check = (value) =>
  fits(value, {
    type: text,
    key: oneOf('primary', 'foreign', 'both'),
    optional: flag,
    visibility: oneOf('public', 'private', 'protected', 'package'),
    parameters: text,
    static: flag,
    abstract: flag,
  }) &&
  isId(value['id']) &&
  isText(value['name']);

const isFieldList = (...lists: unknown[]): boolean => {
  const fields = lists.flatMap((list) => list ?? []) as { id: string }[];
  return new Set(fields.map(({ id }) => id)).size === fields.length;
};

const isRecordNode: Check = (value) =>
  fits(value, {
    methods: [isListOf(isField), ''],
    stereotype: text,
    abstract: flag,
  }) &&
  isListOf(isField)(value['fields']) &&
  isFieldList(value['fields'], value['methods']);

const NODE_FIELDS: Fields = {
  type: text,
  appearance: [
    (value) =>
      fits(value, {
        shape: text,
        color: text,
        fill: text,
        strokeWidth: number,
        strokeDash: dash,
      }),
    'the look of a shape',
  ],
  shapePorts: [isListOf(isPort), 'a list of ports'],
  lanes: [isLanes, 'lanes with an id, a label and a size'],
  record: [isRecordNode, 'fields with a name and an id that no other one has'],
  layer: text,
  width: size,
  height: size,
  parentId: text,
  extent: oneOf('parent'),
  expandParent: flag,
  collapsed: flag,
  expandedSize: [
    (value) => isRecord(value) && isSize(value['width']) && isSize(value['height']),
    'a width and a height greater than 0',
  ],
  pinned: flag,
  selected: flag,
  draggable: flag,
  selectable: flag,
  connectable: flag,
  resizable: flag,
  deletable: flag,
  hidden: flag,
  zIndex: number,
  status: oneOf('idle', 'queued', 'running', 'success', 'error', 'skipped'),
  sourcePosition: side,
  targetPosition: side,
  className: text,
  ariaLabel: text,
};

const EDGE_FIELDS: Fields = {
  sourceHandle: text,
  targetHandle: text,
  type: oneOf(
    'bezier',
    'simplebezier',
    'smoothstep',
    'step',
    'straight',
    'smart',
    'tree',
  ),
  label: text,
  startLabel: text,
  endLabel: text,
  labelPosition: [
    (value) => isNumber(value) && value >= 0 && value <= 1,
    'a number from 0 to 1',
  ],
  floating: [
    isOneOf(true, false, 'horizontal', 'vertical'),
    'true, false, horizontal or vertical',
  ],
  waypoints: [isListOf(isPoint), 'a list of points'],
  animated: flag,
  animation: oneOf('none', 'dash', 'pulse', 'both'),
  pulseColor: text,
  pulseDuration: size,
  pinned: flag,
  selected: flag,
  selectable: flag,
  deletable: flag,
  hidden: flag,
  layer: text,
  markerStart: marker,
  markerEnd: marker,
  curvature: number,
  borderRadius: number,
  pathOffset: number,
  strokeColor: text,
  strokeWidth: size,
  strokeDash: dash,
  lineCap: oneOf('butt', 'round', 'square'),
  zIndex: number,
  data: [isRecord, 'an object'],
  className: text,
  ariaLabel: text,
};

const LAYER_FIELDS: Fields = { visible: flag, locked: flag };

/**
 * Reads a flow that `toObject()` gave, as an object or as the text of a file.
 * It says everything that is wrong, and where. What is in the `data` of the
 * nodes belongs to your application, and it does not look at it.
 */
export function parseFlow<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
>(
  saved: unknown,
  options: NFlowParseOptions = {},
): NFlowParseResult<TNodeData, TEdgeData> {
  const issues: NFlowSavedIssue[] = [];
  const report = (code: NFlowSavedIssueCode, path: string, message: string) => {
    issues.push({ code, path, message });
  };
  let value = saved;
  if (typeof saved === 'string') {
    try {
      value = JSON.parse(saved);
    } catch (error) {
      report('json', '', `It is not JSON. ${(error as Error).message}`);
      return { flow: null, issues };
    }
  }
  if (!isRecord(value)) {
    report('value', '', 'It should be an object with nodes and edges.');
    return { flow: null, issues };
  }

  // Without a version, it is from before 0.15, which was the same without it.
  const version = value['version'] ?? N_FLOW_FORMAT_VERSION;
  if (!Number.isInteger(version) || (version as number) < 1) {
    report('version', 'version', 'The version should be a whole number.');
    return { flow: null, issues };
  }
  if ((version as number) > N_FLOW_FORMAT_VERSION) {
    report(
      'version',
      'version',
      `It has version ${version}, and this Flow reads up to ${N_FLOW_FORMAT_VERSION}. Update @neuralangular/angular-flow.`,
    );
    return { flow: null, issues };
  }
  for (const name of ['nodes', 'edges']) {
    if (!Array.isArray(value[name])) {
      report('value', name, `${name} should be a list.`);
    }
  }
  if (issues.length > 0) {
    return { flow: null, issues };
  }

  /** A copy of the item without the fields that are wrong. */
  const readFields = (
    item: Record<string, unknown>,
    fields: Fields,
    path: string,
  ): Record<string, unknown> => {
    const result = { ...item };
    for (const [name, [check, expected]] of Object.entries(fields)) {
      if (item[name] === null) {
        // JSON has no other way to say that there is nothing.
        if (name !== 'sourceHandle' && name !== 'targetHandle') delete result[name];
      } else if (item[name] !== undefined && !check(item[name])) {
        report('value', `${path}.${name}`, `${name} should be ${expected}.`);
        delete result[name];
      }
    }
    return result;
  };

  /** Reads a list of things with an id. `required` returns what is missing. */
  const readList = (
    list: unknown[],
    name: string,
    fields: Fields,
    required: (item: Record<string, unknown>) => readonly [string, string] | null,
  ) => {
    const ids = new Set<string>();
    return list.flatMap((item, index) => {
      const path = `${name}[${index}]`;
      if (!isRecord(item)) {
        report('value', path, 'It should be an object.');
        return [];
      }
      const id = item['id'];
      if (!isId(id)) {
        report('value', `${path}.id`, 'id should be a text.');
        return [];
      }
      if (ids.has(id)) {
        report('duplicate', `${path}.id`, `There is already another "${id}".`);
        return [];
      }
      const missing = required(item);
      if (missing) {
        report('value', `${path}.${missing[0]}`, `${missing[0]} should be ${missing[1]}.`);
        return [];
      }
      ids.add(id);
      return [{ path, item: readFields(item, fields, path) }];
    });
  };

  const nodes = readList(value['nodes'] as unknown[], 'nodes', NODE_FIELDS, (node) =>
    !isPoint(node['position'])
      ? ['position', 'a point with x and y']
      : !isRecord(node['data'])
        ? ['data', 'an object']
        : null,
  );
  const byId = new Map(nodes.map(({ item }) => [item['id'] as string, item]));
  for (const { item, path } of nodes) {
    const parentId = item['parentId'] as string | undefined;
    if (!parentId) continue;
    if (!byId.has(parentId)) {
      report('missing-node', `${path}.parentId`, `There is no node "${parentId}".`);
      delete item['parentId'];
      continue;
    }
    const seen = new Set([item['id']]);
    for (
      let parent: string | undefined = parentId;
      parent;
      parent = byId.get(parent)?.['parentId'] as string | undefined
    ) {
      if (parent === item['id']) {
        report('cycle', `${path}.parentId`, `"${item['id']}" is inside itself.`);
        delete item['parentId'];
      }
      if (seen.has(parent)) break;
      seen.add(parent);
    }
  }

  const edges = readList(value['edges'] as unknown[], 'edges', EDGE_FIELDS, () => null)
    .filter(({ item, path }) =>
      ['source', 'target'].every((end) => {
        const id = item[end];
        if (!isId(id)) {
          report('value', `${path}.${end}`, `${end} should be the id of a node.`);
          return false;
        }
        if (!byId.has(id)) {
          report('missing-node', `${path}.${end}`, `There is no node "${id}".`);
          return false;
        }
        return true;
      }),
    );

  let layers: NFlowLayer[] | undefined;
  if (value['layers'] != null) {
    if (Array.isArray(value['layers'])) {
      layers = readList(value['layers'], 'layers', LAYER_FIELDS, (layer) =>
        isText(layer['label']) ? null : ['label', 'a text'],
      ).map(({ item }) => item as unknown as NFlowLayer);
    } else {
      report('value', 'layers', 'layers should be a list.');
    }
  }

  let viewport: NFlowViewport | undefined;
  const view = value['viewport'];
  if (view != null) {
    if (isRecord(view) && isPoint(view) && isSize(view['zoom'])) {
      viewport = { x: view['x'] as number, y: view['y'] as number, zoom: view['zoom'] };
    } else {
      report('value', 'viewport', 'viewport should have x, y and a zoom greater than 0.');
    }
  }

  return {
    flow:
      issues.length > 0 && !options.repair
        ? null
        : {
            version: N_FLOW_FORMAT_VERSION,
            nodes: nodes.map(({ item }) => item) as unknown as NFlowNode<TNodeData>[],
            edges: edges.map(({ item }) => item) as unknown as NFlowEdge<TEdgeData>[],
            ...(viewport && { viewport }),
            ...(layers && { layers }),
          },
    issues,
  };
}
