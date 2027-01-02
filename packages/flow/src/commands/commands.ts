import type {
  NFlowAlignment,
  NFlowDistribution,
  NFlowEdge,
  NFlowNode,
  NFlowPoint,
  NFlowReorder,
} from '@neuralangular/angular-flow/core';

import type { NFlowMessages } from '../i18n/flow-messages.js';
import type { NFlowStore } from '../store/flow.store.js';

/** Ids of the commands that every flow has. */
export type NFlowCommandId =
  | 'quick-add'
  | 'search'
  | 'connect'
  | 'next-edge'
  | 'previous-edge'
  | 'undo'
  | 'redo'
  | 'cut'
  | 'copy'
  | 'paste'
  | 'duplicate'
  | 'select-all'
  | 'group'
  | 'ungroup'
  | `align-${NFlowAlignment}`
  | `distribute-${NFlowDistribution}`
  | 'bring-to-front'
  | 'bring-forward'
  | 'send-backward'
  | 'send-to-back'
  | 'edit-label'
  | 'remove-waypoints'
  | 'auto-layout'
  | 'fit-view'
  | 'zoom-in'
  | 'zoom-out'
  | 'delete'
  | 'delete-and-reconnect';

/** Where the context menu was opened. */
export type NFlowCommandTarget = 'node' | 'edge' | 'pane';

/** What a command acts on. */
export interface NFlowCommandContext {
  /** Node with the menu, or the first selected one. */
  readonly node: NFlowNode | null;
  /** Edge with the menu, or the first selected one. */
  readonly edge: NFlowEdge | null;
  /** Point of the graph with the menu. It is `null` when a key runs the command. */
  readonly position: NFlowPoint | null;
}

/** An action of the flow that runs from a key, from the context menu or from your code. */
export interface NFlowCommand {
  readonly id: string;
  /** Text in the context menu. */
  readonly label: string;
  /**
   * Keys that run it, such as `'Mod+Shift+D'` or `'F'`. `Mod` is Ctrl, or Cmd
   * on a Mac. An empty list leaves it without keys.
   */
  readonly shortcut?: string | readonly string[];
  /** Kinds of context menu that show it. It is in none by default. */
  readonly menu?: readonly NFlowCommandTarget[];
  /** Commands of the same section are together in the menu. */
  readonly section?: string;
  /** Text of the submenu that has it. */
  readonly submenu?: string;
  /** Marks a command that removes something. */
  readonly danger?: boolean;
  /** Whether it can run now. The menu hides it when it cannot. */
  readonly enabled?: (
    store: NFlowStore,
    context: NFlowCommandContext,
  ) => boolean;
  readonly run: (store: NFlowStore, context: NFlowCommandContext) => unknown;
}

/**
 * A new command, or a change of one that the flow has. With the id of a
 * command, only the fields that you write change. `remove` takes it away.
 */
export type NFlowCommandChange = Partial<Omit<NFlowCommand, 'id'>> & {
  readonly id: NFlowCommandId | (string & {});
  readonly remove?: boolean;
};

/** Actions that the browser can do with its own clipboard events, without asking for permission. */
export const CLIPBOARD_ACTIONS = {
  copy: (store: NFlowStore) => store.copySelected(),
  cut: (store: NFlowStore) => store.cutSelected(),
  paste: (store: NFlowStore, { position }: NFlowCommandContext) =>
    store.paste({ position: position ?? undefined }),
};

/** Keys of a command, as a list. */
export function shortcutsOf(command: NFlowCommand): readonly string[] {
  const { shortcut } = command;
  return typeof shortcut === 'string' ? [shortcut] : (shortcut ?? []);
}

/** The commands that every flow has. */
export function createFlowCommands(t: NFlowMessages): NFlowCommand[] {
  const commands: (Omit<NFlowCommand, 'id' | 'label'> & {
    id: NFlowCommandId;
  })[] = [
    {
      id: 'quick-add',
      shortcut: ['Mod+K', '/'],
      section: 'insert',
      menu: ['pane'],
      // An application can show its own palette, but not in this menu.
      enabled: (s, { position }) =>
        s.interactive() && (!position || s.hasQuickAdd),
      run: (s, { position }) => {
        const { x, y, zoom } = s.viewport();
        s.openQuickAdd(
          position ?? undefined,
          position
            ? { x: position.x * zoom + x, y: position.y * zoom + y }
            : undefined,
        );
      },
    },
    {
      id: 'connect',
      shortcut: 'C',
      section: 'insert',
      menu: ['node'],
      enabled: (s) => s.interactive() && s.selectedNodes().length === 1,
      run: (s) => s.startKeyboardConnection(),
    },
    { id: 'next-edge', shortcut: 'E', run: (s) => s.focusNextEdge() },
    {
      id: 'previous-edge',
      shortcut: 'Shift+E',
      run: (s) => s.focusNextEdge(true),
    },
    {
      id: 'undo',
      shortcut: 'Mod+Z',
      section: 'history',
      menu: ['pane'],
      enabled: (s) => s.interactive() && s.canUndo(),
      run: (s) => s.undo(),
    },
    {
      id: 'redo',
      shortcut: ['Mod+Shift+Z', 'Mod+Y'],
      section: 'history',
      menu: ['pane'],
      enabled: (s) => s.interactive() && s.canRedo(),
      run: (s) => s.redo(),
    },
    {
      id: 'cut',
      shortcut: 'Mod+X',
      section: 'clipboard',
      menu: ['node'],
      enabled: (s) => s.interactive() && s.selectedNodes().length > 0,
      run: CLIPBOARD_ACTIONS.cut,
    },
    {
      id: 'copy',
      shortcut: 'Mod+C',
      section: 'clipboard',
      menu: ['node'],
      enabled: (s) => s.selectedNodes().length > 0,
      run: CLIPBOARD_ACTIONS.copy,
    },
    {
      id: 'paste',
      shortcut: 'Mod+V',
      section: 'clipboard',
      menu: ['pane'],
      enabled: (s) => s.interactive(),
      run: CLIPBOARD_ACTIONS.paste,
    },
    {
      id: 'duplicate',
      shortcut: 'Mod+D',
      section: 'clipboard',
      menu: ['node'],
      enabled: (s) => s.interactive() && s.selectedNodes().length > 0,
      run: (s) => s.duplicateSelected(),
    },
    {
      id: 'select-all',
      shortcut: 'Mod+A',
      section: 'clipboard',
      menu: ['pane'],
      run: (s) => s.selectAll(),
    },
    {
      id: 'group',
      shortcut: 'Mod+G',
      section: 'arrange',
      menu: ['node'],
      enabled: (s) =>
        s.interactive() &&
        s.selectedNodes().some((n) => s.canGroupNode(n)),
      run: (s) => s.groupSelectedNodes(),
    },
    {
      id: 'ungroup',
      shortcut: 'Mod+Shift+G',
      section: 'arrange',
      menu: ['node'],
      enabled: (s) => {
        const [group, ...rest] = s.selectedNodes();
        return (
          s.interactive() &&
          rest.length === 0 &&
          (group?.type === 'group' || !!group?.lanes) &&
          group.deletable !== false
        );
      },
      run: (s) => s.ungroupNode(s.selectedNodes()[0].id),
    },
    ...(
      ['left', 'center', 'right', 'top', 'middle', 'bottom'] as const
    ).map((alignment) => ({
      id: `align-${alignment}` as const,
      section: 'arrange',
      submenu: t.alignMenu,
      menu: ['node'] as const,
      enabled: (s: NFlowStore) => s.canArrange(2),
      run: (s: NFlowStore) => s.alignSelected(alignment),
    })),
    ...(['horizontal', 'vertical'] as const).map((direction) => ({
      id: `distribute-${direction}` as const,
      section: 'arrange',
      submenu: t.alignMenu,
      menu: ['node'] as const,
      enabled: (s: NFlowStore) => s.canArrange(3),
      run: (s: NFlowStore) => s.distributeSelected(direction),
    })),
    ...(
      [
        ['bring-to-front', 'front', 'Mod+Shift+]'],
        ['bring-forward', 'forward', 'Mod+]'],
        ['send-backward', 'backward', 'Mod+['],
        ['send-to-back', 'back', 'Mod+Shift+['],
      ] as const satisfies readonly [NFlowCommandId, NFlowReorder, string][]
    ).map(([id, direction, shortcut]) => ({
      id,
      shortcut,
      section: 'arrange',
      submenu: t.orderMenu,
      menu: ['node'] as const,
      enabled: (s: NFlowStore) =>
        s.interactive() && s.selectedNodes().length > 0,
      run: (s: NFlowStore) => s.reorderSelected(direction),
    })),
    {
      id: 'edit-label',
      shortcut: 'F2',
      section: 'insert',
      menu: ['edge'],
      enabled: (s, { edge }) =>
        s.interactive() && s.editableLabels() && !!edge,
      run: (s, { edge }) => {
        const part = s.activeEdgePart();
        const kind = part?.edgeId === edge?.id ? part?.kind : undefined;
        return (
          edge &&
          s.startEdgeLabelEdit(
            edge.id,
            kind === 'startLabel' || kind === 'endLabel' ? kind : 'label',
          )
        );
      },
    },
    {
      id: 'remove-waypoints',
      section: 'arrange',
      menu: ['edge'],
      enabled: (s, { edge }) => s.interactive() && !!edge?.waypoints?.length,
      run: (s, { edge }) => edge && s.clearEdgeWaypoints(edge.id),
    },
    {
      id: 'auto-layout',
      section: 'view',
      menu: ['pane'],
      enabled: (s) => s.interactive() && s.nodes().length > 0,
      run: (s) => void s.autoLayout(),
    },
    {
      id: 'fit-view',
      shortcut: '0',
      section: 'view',
      menu: ['pane'],
      run: (s) => s.fitView(),
    },
    {
      id: 'search',
      shortcut: 'Mod+F',
      section: 'view',
      menu: ['pane'],
      // Without the component, the browser does its own search.
      enabled: (s) => s.hasSearch(),
      run: (s) => s.openSearch(),
    },
    { id: 'zoom-in', shortcut: ['+', '='], run: (s) => s.zoomIn() },
    { id: 'zoom-out', shortcut: '-', run: (s) => s.zoomOut() },
    {
      id: 'delete',
      shortcut: ['Delete', 'Backspace'],
      section: 'delete',
      menu: ['node', 'edge'],
      danger: true,
      // With a key, the store tells why the selection stays.
      enabled: (s, { position }) =>
        s.interactive() && (!position || s.canDeleteSelected()),
      run: (s) => s.deleteSelected(),
    },
    {
      id: 'delete-and-reconnect',
      shortcut: ['Shift+Delete', 'Shift+Backspace'],
      section: 'delete',
      menu: ['node'],
      danger: true,
      enabled: (s, { position }) =>
        s.interactive() &&
        s.selectedNodes().length > 0 &&
        (!position || s.canDeleteSelected()),
      run: (s) => s.deleteSelectedAndReconnect(),
    },
  ];
  return commands.map((command) => ({
    ...command,
    label: t.commands[command.id],
  }));
}

/** Puts the changes of the application in a list of commands. */
export function applyCommandChanges(
  commands: readonly NFlowCommand[],
  changes: readonly NFlowCommandChange[],
): NFlowCommand[] {
  const byId = new Map(commands.map((command) => [command.id, command]));
  for (const { remove, ...change } of changes) {
    const next = { ...byId.get(change.id), ...change };
    if (remove) {
      byId.delete(change.id);
    } else if (next.run) {
      byId.set(change.id, {
        ...next,
        label: next.label ?? change.id,
        run: next.run,
      });
    }
  }
  return [...byId.values()];
}
