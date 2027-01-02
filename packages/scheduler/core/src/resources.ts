import type { NSchedulerEvent, NSchedulerResource } from './types.js';

/** A resource as the scheduler shows it: a row of a timeline, or a column. */
export interface NSchedulerResourceRow<TData = unknown> {
  /** Its id, or `null` for the events without a resource. */
  id: string | null;
  /** The resource, or `null` for the events without one. */
  resource: NSchedulerResource<TData> | null;
  /** How many groups it is in. */
  depth: number;
  /** Id of its outermost group, or its own id. */
  root: string | null;
  /** Whether it has other resources. */
  group: boolean;
  /** Whether its resources are hidden. */
  collapsed: boolean;
  /** Whether people can put events in it. */
  assignable: boolean;
  /** Its id and the ones of the resources in it that people can see. */
  members: readonly string[];
}

/** What decides the resources that people see. */
export interface NSchedulerResourceOptions {
  /** Ids to show, or `null` for all. The groups around them are shown too. */
  visible: readonly string[] | null;
  /** Ids of the groups that hide their resources. */
  collapsed: readonly string[];
}

/**
 * Orders the resources with each group before its content. A group that does
 * not exist, or that is inside itself, does not hide a resource.
 */
export function resourceRows<TData>(
  resources: readonly NSchedulerResource<TData>[],
  { visible, collapsed }: NSchedulerResourceOptions,
): NSchedulerResourceRow<TData>[] {
  const byId = new Map(resources.map((resource) => [resource.id, resource]));
  const children = new Map<string, NSchedulerResource<TData>[]>();
  const roots: NSchedulerResource<TData>[] = [];
  for (const resource of byId.values()) {
    const { parentId } = resource;
    if (parentId === undefined || !byId.has(parentId)) roots.push(resource);
    else children.set(parentId, [...(children.get(parentId) ?? []), resource]);
  }
  const shown = visible && new Set(visible);
  const closed = new Set(collapsed);
  const seen = new Set<string>();

  const visit = (
    resource: NSchedulerResource<TData>,
    depth: number,
    root: string,
  ): NSchedulerResourceRow<TData>[] => {
    const { id } = resource;
    seen.add(id);
    const inside: NSchedulerResourceRow<TData>[] = [];
    for (const child of children.get(id) ?? []) {
      if (!seen.has(child.id)) inside.push(...visit(child, depth + 1, root));
    }
    const own = !shown || shown.has(id);
    if (!own && inside.length === 0) return [];
    const group = children.has(id);
    const isCollapsed = group && closed.has(id);
    const members = new Set(own ? [id] : []);
    for (const row of inside)
      row.members.forEach((member) => members.add(member));
    return [
      {
        id,
        resource,
        depth,
        root,
        group,
        collapsed: isCollapsed,
        assignable: own && (resource.assignable ?? !group),
        members: [...members],
      },
      ...(isCollapsed ? [] : inside),
    ];
  };

  const rows = roots.flatMap((resource) => visit(resource, 0, resource.id));
  for (const resource of byId.values()) {
    if (!seen.has(resource.id)) rows.push(...visit(resource, 0, resource.id));
  }
  return rows;
}

/** Whether two events have the same resources, in any order. */
export function sameResources(a: NSchedulerEvent, b: NSchedulerEvent): boolean {
  const [one, other] = [a.resourceIds ?? [], b.resourceIds ?? []];
  return one.length === other.length && one.every((id) => other.includes(id));
}

/**
 * Returns the event in another resource. It keeps its other resources. Use
 * `null` for no resource.
 */
export function reassignEvent<TData>(
  event: NSchedulerEvent<TData>,
  from: string | null,
  to: string | null,
): NSchedulerEvent<TData> {
  if (from === to) return event;
  const ids = event.resourceIds ?? [];
  const index = from === null ? -1 : ids.indexOf(from);
  const others = ids.filter((id) => id !== from && id !== to);
  const resourceIds =
    to === null
      ? others
      : index === -1
        ? [...others, to]
        : [...others.slice(0, index), to, ...others.slice(index)];
  return { ...event, resourceIds };
}
