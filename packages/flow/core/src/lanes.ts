import { resolveAbsolutePositions } from './hierarchy.js';
import type {
  NFlowDimensions,
  NFlowLane,
  NFlowLanes,
  NFlowNode,
  NFlowPhase,
  NFlowPoint,
  NFlowRect,
} from './types.js';
import { getNodeDimensions } from './viewport.js';

/** Height of the title of a node with lanes. */
export const LANES_TITLE_SIZE = 36;
/** Size of the strip with the name of a lane. */
export const LANE_HEADER_SIZE = 36;
/** Size of the strip with the name of a phase. */
export const PHASE_HEADER_SIZE = 30;
/** Smallest size of a lane or a phase. */
export const MIN_LANE_SIZE = 60;

const LANE_PADDING = 12;

/** A lane, or a phase, with its place in the node. */
export interface NFlowLanePlace<T extends NFlowPhase = NFlowPhase> {
  readonly item: T;
  /** Strip with the name. */
  readonly header: NFlowRect;
  /** Area for the nodes. */
  readonly rect: NFlowRect;
}

/** Places of the parts of a node with lanes, from its top left corner. */
export interface NFlowLanesLayout extends NFlowDimensions {
  /** Whether the lanes are rows. */
  readonly horizontal: boolean;
  /** Area of all the lanes, without the titles. */
  readonly content: NFlowRect;
  readonly lanes: readonly NFlowLanePlace<NFlowLane>[];
  readonly phases: readonly NFlowLanePlace[];
}

/**
 * A change of the lanes (`band: 'lane'`) or the phases (`band: 'phase'`) of a
 * node. `move` takes one before (`-1`) or after (`1`) the one next to it.
 */
export type NFlowLanesChange =
  | {
      type: 'add';
      band: 'lane' | 'phase';
      item: NFlowLane;
      /** Id of the one that goes before. By default, it goes at the end. */
      after?: string;
    }
  | {
      type: 'update';
      band: 'lane' | 'phase';
      id: string;
      changes: Partial<Omit<NFlowLane, 'id' | 'size'>>;
    }
  | { type: 'resize'; band: 'lane' | 'phase'; id: string; size: number }
  | { type: 'move'; band: 'lane' | 'phase'; id: string; by: -1 | 1 }
  | { type: 'remove'; band: 'lane' | 'phase'; id: string };

/** Whether a node is an area with other nodes on top: an open group, or one with lanes. */
export function isContainerNode(
  node: Pick<NFlowNode, 'type' | 'collapsed' | 'lanes'>,
): boolean {
  return !!node.lanes || (node.type === 'group' && !node.collapsed);
}

const layouts = new WeakMap<
  NFlowLanes,
  { width?: number; height?: number; layout: NFlowLanesLayout }
>();

/** Returns the places of the lanes and the phases of a node, or `null` if it has none. */
export function getLanesLayout(
  node: Pick<NFlowNode, 'lanes' | 'width' | 'height'>,
): NFlowLanesLayout | null {
  const { lanes: config, width, height } = node;
  if (!config) {
    return null;
  }
  const known = layouts.get(config);
  if (known && known.width === width && known.height === height) {
    return known.layout;
  }
  const horizontal = config.direction !== 'vertical';
  const phases = config.phases ?? [];
  const phaseHeader = phases.length > 0 ? PHASE_HEADER_SIZE : 0;
  const origin = {
    x: horizontal ? LANE_HEADER_SIZE : phaseHeader,
    y: LANES_TITLE_SIZE + (horizontal ? phaseHeader : LANE_HEADER_SIZE),
  };
  const sum = (items: readonly NFlowPhase[]) =>
    items.reduce((total, { size }) => total + size, 0);
  const across = sum(config.lanes);
  // Without phases, the length is the one of the node.
  const along =
    phases.length > 0
      ? sum(phases)
      : Math.max(
          MIN_LANE_SIZE,
          horizontal ? (width ?? 720) - origin.x : (height ?? 520) - origin.y,
        );
  const content: NFlowRect = {
    ...origin,
    width: horizontal ? along : across,
    height: horizontal ? across : along,
  };
  const place = <T extends NFlowPhase>(
    items: readonly T[],
    asRows: boolean,
    headerSize: number,
  ): NFlowLanePlace<T>[] => {
    let start = asRows ? content.y : content.x;
    return items.map((item) => {
      const at = start;
      start += item.size;
      return asRows
        ? {
            item,
            header: { x: content.x - headerSize, y: at, width: headerSize, height: item.size },
            rect: { ...content, y: at, height: item.size },
          }
        : {
            item,
            header: { x: at, y: content.y - headerSize, width: item.size, height: headerSize },
            rect: { ...content, x: at, width: item.size },
          };
    });
  };
  const layout: NFlowLanesLayout = {
    horizontal,
    width: content.x + content.width,
    height: content.y + content.height,
    content,
    lanes: place(config.lanes, horizontal, LANE_HEADER_SIZE),
    phases: place(phases, !horizontal, PHASE_HEADER_SIZE),
  };
  layouts.set(config, { width, height, layout });
  return layout;
}

/**
 * Returns the lanes and the phases of a new node with the proportions of `node`
 * and another size.
 */
export function scaleLanes(
  node: Pick<NFlowNode, 'lanes' | 'width' | 'height'>,
  size: NFlowDimensions,
): NFlowLanes | undefined {
  const layout = getLanesLayout(node);
  if (!node.lanes || !layout) {
    return undefined;
  }
  const { content, horizontal } = layout;
  const scaleX = (size.width - content.x) / content.width;
  const scaleY = (size.height - content.y) / content.height;
  const scale = <T extends NFlowPhase>(items: readonly T[], by: number): T[] =>
    items.map((item) => ({
      ...item,
      size: Math.max(MIN_LANE_SIZE, Math.round(item.size * by)),
    }));
  return {
    ...node.lanes,
    lanes: scale(node.lanes.lanes, horizontal ? scaleY : scaleX),
    ...(node.lanes.phases
      ? { phases: scale(node.lanes.phases, horizontal ? scaleX : scaleY) }
      : {}),
  };
}

function findPlace<T extends NFlowPhase>(
  places: readonly NFlowLanePlace<T>[],
  { x, y }: NFlowPoint,
  asRows: boolean,
): NFlowLanePlace<T> | null {
  const at = asRows ? y : x;
  return (
    places.find(({ rect }) => {
      const start = asRows ? rect.y : rect.x;
      return at >= start && at < start + (asRows ? rect.height : rect.width);
    }) ?? null
  );
}

/** Returns the lane and the phase at a point, which counts from the corner of the node. */
export function getLaneAt(
  node: Pick<NFlowNode, 'lanes' | 'width' | 'height'>,
  point: NFlowPoint,
): { lane: NFlowLane | null; phase: NFlowPhase | null } {
  const layout = getLanesLayout(node);
  return {
    lane: (layout && findPlace(layout.lanes, point, layout.horizontal)?.item) ?? null,
    phase: (layout && findPlace(layout.phases, point, !layout.horizontal)?.item) ?? null,
  };
}

/** Returns the lane and the phase of a node, which are the ones under its center. */
export function getNodeLane(
  node: NFlowNode,
  parent: NFlowNode,
  measured?: ReadonlyMap<string, NFlowDimensions>,
): { lane: NFlowLane | null; phase: NFlowPhase | null } {
  return getLaneAt(parent, centerOf(node, node.position, measured));
}

function centerOf(
  node: NFlowNode,
  { x, y }: NFlowPoint,
  measured?: ReadonlyMap<string, NFlowDimensions>,
): NFlowPoint {
  const { width, height } = getNodeDimensions(node, measured);
  return { x: x + width / 2, y: y + height / 2 };
}

/** Returns the smallest size of a lane or a phase in which its nodes fit. */
export function getMinLaneSize(
  nodes: readonly NFlowNode[],
  nodeId: string,
  band: 'lane' | 'phase',
  id: string,
  measured?: ReadonlyMap<string, NFlowDimensions>,
): number {
  const node = nodes.find((n) => n.id === nodeId);
  const layout = node && getLanesLayout(node);
  if (!layout) {
    return MIN_LANE_SIZE;
  }
  const places = band === 'lane' ? layout.lanes : layout.phases;
  const asRows = (band === 'lane') === layout.horizontal;
  const place = places.find(({ item }) => item.id === id);
  let size = MIN_LANE_SIZE;
  for (const child of nodes) {
    if (
      place &&
      child.parentId === nodeId &&
      findPlace(places, centerOf(child, child.position, measured), asRows) === place
    ) {
      const dims = getNodeDimensions(child, measured);
      size = Math.max(
        size,
        LANE_PADDING +
          (asRows
            ? child.position.y + dims.height - place.rect.y
            : child.position.x + dims.width - place.rect.x),
      );
    }
  }
  return Math.ceil(size);
}

/**
 * Changes the lanes or the phases of a node and moves the nodes inside with
 * their lane. When a lane that has nodes goes away, the one next to it takes
 * its place, so no node moves or is lost. Returns the same array when nothing
 * changes.
 */
export function changeLanes(
  nodes: readonly NFlowNode[],
  nodeId: string,
  change: NFlowLanesChange,
  measured?: ReadonlyMap<string, NFlowDimensions>,
): NFlowNode[] {
  const same = nodes as NFlowNode[];
  const node = nodes.find((n) => n.id === nodeId);
  const before = node && getLanesLayout(node);
  if (!node?.lanes || !before) {
    return same;
  }
  const isLane = change.band === 'lane';
  const places = isLane ? before.lanes : before.phases;
  const asRows = isLane === before.horizontal;
  const items: NFlowLane[] = places.map(({ item }) => item);
  const length = before.horizontal ? before.content.width : before.content.height;
  let { width, height } = node;
  let movesContent = true;

  if (change.type === 'add') {
    if (items.some(({ id }) => id === change.item.id)) {
      return same;
    }
    // The first phase takes the place that there is.
    const item =
      !isLane && items.length === 0 ? { ...change.item, size: length } : change.item;
    const after = items.findIndex(({ id }) => id === change.after);
    items.splice(after < 0 ? items.length : after + 1, 0, item);
  } else {
    const index = items.findIndex(({ id }) => id === change.id);
    if (index < 0) {
      return same;
    }
    const item = items[index];
    if (change.type === 'update') {
      items[index] = { ...item, ...change.changes };
    } else if (change.type === 'resize') {
      const size = Math.max(
        Math.round(change.size),
        getMinLaneSize(nodes, nodeId, change.band, change.id, measured),
      );
      if (size === item.size) {
        return same;
      }
      items[index] = { ...item, size };
    } else if (change.type === 'move') {
      const to = index + change.by;
      if (to < 0 || to >= items.length) {
        return same;
      }
      items.splice(index, 1);
      items.splice(to, 0, item);
    } else {
      if (isLane && items.length === 1) {
        return same;
      }
      const isEmpty = !nodes.some(
        (child) =>
          child.parentId === nodeId &&
          findPlace(places, centerOf(child, child.position, measured), asRows) ===
            places[index],
      );
      items.splice(index, 1);
      if (items.length === 0) {
        // Without phases, the node keeps its length.
        if (before.horizontal) {
          width = before.width;
        } else {
          height = before.height;
        }
      } else if (!isEmpty) {
        const next = Math.max(0, index - 1);
        items[next] = { ...items[next], size: items[next].size + item.size };
        movesContent = false;
      }
    }
  }

  const changed: NFlowNode = {
    ...node,
    width,
    height,
    lanes: { ...node.lanes, [isLane ? 'lanes' : 'phases']: items },
  };
  const after = getLanesLayout(changed)!;
  if (!movesContent) {
    return nodes.map((n) => (n === node ? changed : n));
  }
  /** How far a lane has gone. What is in none goes with the corner of the area. */
  const shiftOf = (
    from: readonly NFlowLanePlace[],
    to: readonly NFlowLanePlace[],
    center: NFlowPoint,
    rows: boolean,
  ): number => {
    const axis = rows ? 'y' : 'x';
    const old = findPlace(from, center, rows);
    const now = old && to.find(({ item }) => item.id === old.item.id);
    return old && now
      ? now.rect[axis] - old.rect[axis]
      : after.content[axis] - before.content[axis];
  };
  return nodes.map((child) => {
    if (child === node) {
      return changed;
    }
    if (child.parentId !== nodeId) {
      return child;
    }
    const center = centerOf(child, child.position, measured);
    const byLane = shiftOf(before.lanes, after.lanes, center, before.horizontal);
    const byPhase = shiftOf(before.phases, after.phases, center, !before.horizontal);
    const [x, y] = before.horizontal ? [byPhase, byLane] : [byLane, byPhase];
    return x === 0 && y === 0
      ? child
      : {
          ...child,
          position: { x: child.position.x + x, y: child.position.y + y },
        };
  });
}

/** Returns the node with lanes that is under a point of the canvas, or `null`. */
export function findLanesAt(
  point: NFlowPoint,
  nodes: readonly NFlowNode[],
  positions: ReadonlyMap<string, NFlowPoint>,
  ignoredIds?: ReadonlySet<string>,
): NFlowNode | null {
  let found: NFlowNode | null = null;
  for (const node of nodes) {
    const layout = node.lanes && !ignoredIds?.has(node.id) ? getLanesLayout(node) : null;
    if (!layout) {
      continue;
    }
    const { x, y } = positions.get(node.id) ?? node.position;
    if (
      point.x >= x &&
      point.x <= x + layout.width &&
      point.y >= y &&
      point.y <= y + layout.height
    ) {
      found = node;
    }
  }
  return found;
}

/**
 * Puts nodes inside the lanes that they are over, and takes them out of the
 * ones that they have left. They do not move on the canvas. Nodes of a group,
 * and the ones with `extent: 'parent'`, stay in it. Returns the same array when
 * nothing changes.
 */
export function settleInLanes(
  nodes: readonly NFlowNode[],
  ids: Iterable<string>,
  measured?: ReadonlyMap<string, NFlowDimensions>,
  hiddenIds?: ReadonlySet<string>,
): NFlowNode[] {
  const same = nodes as NFlowNode[];
  const targets = nodes.filter((n) => n.lanes && !hiddenIds?.has(n.id));
  const wanted = new Set(ids);
  if (targets.length === 0) {
    return same;
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const positions = resolveAbsolutePositions(nodes);
  const parents = new Map<string, NFlowNode | null>();
  for (const id of wanted) {
    const node = byId.get(id);
    const parent = node?.parentId ? byId.get(node.parentId) : undefined;
    if (
      !node ||
      node.lanes ||
      (parent && (!parent.lanes || node.extent === 'parent' || wanted.has(parent.id)))
    ) {
      continue;
    }
    const center = centerOf(node, positions.get(id)!, measured);
    const next = findLanesAt(center, targets, positions);
    if ((next?.id ?? null) !== (parent?.id ?? null) && !isInside(next, id, byId)) {
      parents.set(id, next);
    }
  }
  if (parents.size === 0) {
    return same;
  }
  return nodes.map((node) => {
    const parent = parents.get(node.id);
    if (parent === undefined) {
      return node;
    }
    const { x, y } = positions.get(node.id)!;
    const from = parent ? positions.get(parent.id)! : { x: 0, y: 0 };
    return {
      ...node,
      parentId: parent?.id,
      position: { x: x - from.x, y: y - from.y },
    };
  });
}

function isInside(
  node: NFlowNode | null,
  ancestorId: string,
  byId: ReadonlyMap<string, NFlowNode>,
): boolean {
  const seen = new Set<string>();
  for (let n = node; n && !seen.has(n.id); n = byId.get(n.parentId ?? '') ?? null) {
    if (n.id === ancestorId) return true;
    seen.add(n.id);
  }
  return false;
}
