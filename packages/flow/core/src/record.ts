import type {
  NFlowDimensions,
  NFlowEdge,
  NFlowNode,
  NFlowPosition,
  NFlowPoint,
  NFlowRecord,
  NFlowRecordField,
  NFlowRect,
} from './types.js';

/** Height of a field or a method. */
export const RECORD_ROW_SIZE = 26;
/** Height of the name of a table or a class. */
export const RECORD_HEADER_SIZE = 36;

const STEREOTYPE_SIZE = 14;
/** Room above and below the fields of a class, which also shows when it has none. */
const SECTION_PADDING = 5;
const MIN_WIDTH = 170;
const MAX_WIDTH = 380;

/** List of a record: the fields, or the methods of a class. */
export type NFlowRecordSection = 'fields' | 'methods';

/** Place of a field or a method in its node. */
export interface NFlowRecordRow {
  readonly section: NFlowRecordSection;
  readonly field: NFlowRecordField;
  /** From the top of the node. */
  readonly y: number;
  readonly height: number;
}

/** Places of the parts of a node with a record, from its top left corner. */
export interface NFlowRecordLayout extends NFlowDimensions {
  /** Height of the part with the name. */
  readonly header: number;
  readonly rows: readonly NFlowRecordRow[];
  /** Lines between the parts. */
  readonly lines: readonly number[];
}

/**
 * A change of the fields or the methods of a node. `move` takes one before
 * (`-1`) or after (`1`) the one next to it. `remove` also takes away its edges.
 */
export type NFlowRecordChange =
  | {
      type: 'add';
      section: NFlowRecordSection;
      field: NFlowRecordField;
      /** Id of the one that goes before. By default, it goes at the end. */
      after?: string;
    }
  | {
      type: 'update';
      id: string;
      changes: Partial<Omit<NFlowRecordField, 'id'>>;
    }
  | { type: 'move'; id: string; by: -1 | 1 }
  | { type: 'remove'; id: string };

const VISIBILITY = {
  public: '+',
  private: '-',
  protected: '#',
  package: '~',
} as const;

/**
 * Writes a field as people do: `email: text` in a table, and
 * `+ save(file: File): boolean` in a class.
 */
export function formatRecordField(field: NFlowRecordField): string {
  const { visibility, name, parameters, type } = field;
  return [
    visibility ? `${VISIBILITY[visibility]} ` : '',
    name,
    parameters === undefined ? '' : `(${parameters})`,
    type ? `: ${type}` : '',
  ].join('');
}

/**
 * Reads what `formatRecordField` writes. What is not in the text is
 * `undefined`, so `{ ...field, ...parseRecordField(text) }` takes it away.
 * Returns `null` if there is no name.
 */
export function parseRecordField(
  text: string,
): Pick<
  NFlowRecordField,
  'name' | 'type' | 'visibility' | 'parameters'
> | null {
  let rest = text.trim();
  const visibility = (
    Object.keys(VISIBILITY) as (keyof typeof VISIBILITY)[]
  ).find((key) => rest.startsWith(VISIBILITY[key]));
  if (visibility) {
    rest = rest.slice(1).trim();
  }
  let parameters: string | undefined;
  let name: string;
  let after: string;
  const open = rest.indexOf('(');
  const close = rest.lastIndexOf(')');
  const colon = rest.indexOf(':');
  if (open > 0 && close > open && (colon < 0 || open < colon)) {
    name = rest.slice(0, open);
    parameters = rest.slice(open + 1, close).trim();
    after = rest.slice(close + 1);
  } else {
    name = colon < 0 ? rest : rest.slice(0, colon);
    after = colon < 0 ? '' : rest.slice(colon);
  }
  name = name.trim();
  const type = after.replace(/^\s*:/, '').trim() || undefined;
  return name ? { visibility, name, parameters, type } : null;
}

const layouts = new WeakMap<
  NFlowRecord,
  { width?: number; title: unknown; layout: NFlowRecordLayout }
>();

/** Returns the places of the parts of a table or a class, or `null` if the node is not one. */
export function getRecordLayout(
  node: Pick<NFlowNode, 'record' | 'width'> & { readonly data?: unknown },
): NFlowRecordLayout | null {
  const { record, width } = node;
  if (!record) {
    return null;
  }
  const title = (node.data as Record<string, unknown> | undefined)?.['title'];
  const known = layouts.get(record);
  if (known && known.width === width && known.title === title) {
    return known.layout;
  }
  const isClass = !!record.methods;
  const header = RECORD_HEADER_SIZE + (record.stereotype ? STEREOTYPE_SIZE : 0);
  const rows: NFlowRecordRow[] = [];
  const lines = [header];
  const padding = isClass ? SECTION_PADDING : 0;
  let y = header;
  const place = (
    section: NFlowRecordSection,
    fields: readonly NFlowRecordField[],
  ) => {
    y += padding;
    for (const field of fields) {
      rows.push({ section, field, y, height: RECORD_ROW_SIZE });
      y += RECORD_ROW_SIZE;
    }
    y += padding;
  };
  place('fields', record.fields);
  if (record.methods) {
    lines.push(y);
    place('methods', record.methods);
  }
  // Without the DOM, the width of a text is close to the one of its letters.
  const letters = Math.max(
    ...rows.map(
      ({ field }) => formatRecordField(field).length * 7 + (isClass ? 24 : 62),
    ),
    String(title ?? '').length * 8.2 + 32,
  );
  const layout: NFlowRecordLayout = {
    width:
      width ?? Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, letters))),
    height: y,
    header,
    rows,
    lines,
  };
  layouts.set(record, { width, title, layout });
  return layout;
}

/**
 * Returns the end of an edge in a field: the middle of its row, at the side
 * that looks at `other`, or at `position`.
 */
export function getRecordAnchor(
  node: NFlowNode,
  rect: NFlowRect,
  fieldId: string | null | undefined,
  to: { readonly other: NFlowRect } | { readonly position: NFlowPosition },
): { readonly point: NFlowPoint; readonly position: NFlowPosition } | null {
  const layout = getRecordLayout(node);
  const row = layout?.rows.find(({ field }) => field.id === fieldId);
  // From far away or in a closed group, the node does not have its rows.
  if (!layout || !row || rect.height < row.y + row.height) {
    return null;
  }
  let position: NFlowPosition;
  if ('position' in to) {
    position = to.position === 'left' ? 'left' : 'right';
  } else {
    // If one is above the other, both ends go at the same side.
    position = to.other.x + to.other.width < rect.x ? 'left' : 'right';
  }
  return {
    position,
    point: {
      x: position === 'left' ? rect.x : rect.x + rect.width,
      y: rect.y + row.y + row.height / 2,
    },
  };
}

/** Returns the field or the method with an id. */
export function findRecordField(
  node: Pick<NFlowNode, 'record'> | undefined,
  id: string | null | undefined,
): NFlowRecordField | undefined {
  return [
    ...(node?.record?.fields ?? []),
    ...(node?.record?.methods ?? []),
  ].find((field) => field.id === id);
}

/**
 * Changes the fields or the methods of a node. It returns the same lists if
 * there is nothing to change.
 */
export function changeRecord(
  nodes: NFlowNode[],
  edges: NFlowEdge[],
  nodeId: string,
  change: NFlowRecordChange,
): { readonly nodes: NFlowNode[]; readonly edges: NFlowEdge[] } {
  const node = nodes.find(({ id }) => id === nodeId);
  const record = node?.record;
  if (!record) {
    return { nodes, edges };
  }
  const section: NFlowRecordSection =
    change.type === 'add'
      ? change.section
      : record.methods?.some(({ id }) => id === change.id)
        ? 'methods'
        : 'fields';
  const before = record[section] ?? [];
  const index =
    change.type === 'add' ? -1 : before.findIndex(({ id }) => id === change.id);
  const after = [...before];
  if (change.type === 'add') {
    if (findRecordField(node, change.field.id)) {
      return { nodes, edges };
    }
    const at = before.findIndex(({ id }) => id === change.after);
    after.splice(at < 0 ? after.length : at + 1, 0, change.field);
  } else if (index < 0) {
    return { nodes, edges };
  } else if (change.type === 'update') {
    const field = { ...before[index], ...change.changes };
    const keys = Object.keys(change.changes) as (keyof typeof change.changes)[];
    if (keys.every((key) => field[key] === before[index][key])) {
      return { nodes, edges };
    }
    after[index] = field;
  } else if (change.type === 'move') {
    const to = index + change.by;
    if (to < 0 || to >= before.length) {
      return { nodes, edges };
    }
    [after[index], after[to]] = [after[to], after[index]];
  } else {
    after.splice(index, 1);
  }
  const isGone = (edge: NFlowEdge) =>
    change.type === 'remove' &&
    ((edge.source === nodeId && edge.sourceHandle === change.id) ||
      (edge.target === nodeId && edge.targetHandle === change.id));
  return {
    nodes: nodes.map((item) =>
      item === node
        ? { ...node, record: { ...record, [section]: after } }
        : item,
    ),
    edges: edges.some(isGone) ? edges.filter((edge) => !isGone(edge)) : edges,
  };
}
