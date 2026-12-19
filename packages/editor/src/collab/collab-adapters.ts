import type {
  NEditorCollabAdapter,
  NEditorCollabStatus,
  NEditorCollabUser,
  NEditorPeerPresence,
} from '../types.js';

interface BroadcastPacket {
  type: 'hello' | 'doc' | 'cursor' | 'bye';
  sender: NEditorCollabUser;
  markdown?: string;
  cursorLabel?: string;
  ts: number;
}

/**
 * Zero-backend multi-tab real-time collaboration adapter built on the standard
 * browser `BroadcastChannel` API. Open two tabs on the same `roomId` to edit
 * collaboratively with live presence indicators — SSR-safe (no-ops on server).
 */
export function createBroadcastChannelCollabAdapter(
  roomId: string,
  user: NEditorCollabUser,
): NEditorCollabAdapter {
  let channel: BroadcastChannel | null = null;
  const peers = new Map<string, NEditorPeerPresence>();
  let emitPeers: ((list: NEditorPeerPresence[]) => void) | null = null;
  let emitStatus: ((status: NEditorCollabStatus) => void) | null = null;

  const pushPeers = () => {
    emitPeers?.(Array.from(peers.values()));
  };

  return {
    roomId,
    user,
    connect({ onRemoteMarkdown, onPeersChange, onStatusChange }) {
      emitPeers = onPeersChange;
      emitStatus = onStatusChange;

      if (typeof globalThis.BroadcastChannel === 'undefined') {
        onStatusChange('offline');
        return;
      }

      onStatusChange('connecting');
      channel = new globalThis.BroadcastChannel(`neural-editor:${roomId}`);

      channel.onmessage = (event: MessageEvent<BroadcastPacket>) => {
        const msg = event.data;
        if (!msg || !msg.sender || msg.sender.id === user.id) return;

        if (msg.type === 'bye') {
          peers.delete(msg.sender.id);
          pushPeers();
          return;
        }

        peers.set(msg.sender.id, {
          ...msg.sender,
          status: 'active',
          cursorLabel: msg.cursorLabel ?? peers.get(msg.sender.id)?.cursorLabel ?? 'Editing',
          lastSeen: msg.ts,
        });
        pushPeers();

        if (msg.type === 'hello') {
          channel?.postMessage({
            type: 'cursor',
            sender: user,
            cursorLabel: 'Active in room',
            ts: Number(new Date()),
          } satisfies BroadcastPacket);
        } else if (msg.type === 'doc' && typeof msg.markdown === 'string') {
          onRemoteMarkdown(msg.markdown, msg.sender);
        }
      };

      channel.postMessage({
        type: 'hello',
        sender: user,
        cursorLabel: 'Joined room',
        ts: Number(new Date()),
      } satisfies BroadcastPacket);

      onStatusChange('synced');
    },

    broadcastMarkdown(markdown: string) {
      channel?.postMessage({
        type: 'doc',
        sender: user,
        markdown,
        cursorLabel: 'Typing…',
        ts: Number(new Date()),
      } satisfies BroadcastPacket);
    },

    broadcastCursor(cursorLabel: string) {
      channel?.postMessage({
        type: 'cursor',
        sender: user,
        cursorLabel,
        ts: Number(new Date()),
      } satisfies BroadcastPacket);
    },

    disconnect() {
      if (channel) {
        channel.postMessage({
          type: 'bye',
          sender: user,
          ts: Number(new Date()),
        } satisfies BroadcastPacket);
        channel.close();
        channel = null;
      }
      peers.clear();
      pushPeers();
      emitStatus?.('offline');
    },
  };
}

export interface YjsCollabBridgeOptions {
  roomId: string;
  user: NEditorCollabUser;
  /** Optional parent Y.Doc `transact(fn, origin)` wrapper so local writes carry origin tags. */
  transact?: (fn: () => void, origin: unknown) => void;
  /** Y.Text or compatible CRDT text instance from `yjs` (`ydoc.getText('markdown')`). */
  yText: {
    toString: () => string;
    delete: (index: number, length: number) => void;
    insert: (index: number, text: string) => void;
    observe: (fn: (event: unknown, transaction: { origin?: unknown }) => void) => void;
    unobserve: (fn: (event: unknown, transaction: { origin?: unknown }) => void) => void;
  };
  /** Optional Yjs Awareness instance (`provider.awareness`) for live multiplayer cursors. */
  awareness?: {
    setLocalStateField: (field: string, value: unknown) => void;
    getStates: () => Map<number, { user?: NEditorCollabUser; cursorLabel?: string }>;
    on: (event: string, fn: () => void) => void;
    off: (event: string, fn: () => void) => void;
  };
}

/**
 * Bridges any Yjs CRDT document (`y-websocket`, `@hocuspocus/provider`, `y-webrtc`,
 * or `y-indexeddb`) directly into `<n-editor [collabAdapter]="adapter" />` without
 * coupling `@neuralangular/angular-editor` to a specific WebSocket transport.
 */
export function createYjsCollabBridge(options: YjsCollabBridgeOptions): NEditorCollabAdapter {
  const localOrigin = Symbol('neural-editor-local');
  let observerFn: ((event: unknown, tx: { origin?: unknown }) => void) | null = null;
  let awarenessFn: (() => void) | null = null;
  let isApplyingLocal = false;

  return {
    roomId: options.roomId,
    user: options.user,
    connect({ onRemoteMarkdown, onPeersChange, onStatusChange }) {
      onStatusChange('connecting');

      observerFn = (_event, tx) => {
        if (isApplyingLocal || tx?.origin === localOrigin) return;
        onRemoteMarkdown(options.yText.toString(), options.user);
      };
      options.yText.observe(observerFn);

      if (options.awareness) {
        options.awareness.setLocalStateField('user', options.user);
        awarenessFn = () => {
          const list: NEditorPeerPresence[] = [];
          options.awareness!.getStates().forEach((state) => {
            if (state.user && state.user.id !== options.user.id) {
              list.push({
                ...state.user,
                status: 'active',
                cursorLabel: state.cursorLabel ?? 'Connected',
                lastSeen: Number(new Date()),
              });
            }
          });
          onPeersChange(list);
        };
        options.awareness.on('change', awarenessFn);
        awarenessFn();
      }

      onStatusChange('synced');
    },

    broadcastMarkdown(markdown: string) {
      const current = options.yText.toString();
      if (current === markdown) return;
      isApplyingLocal = true;
      try {
        const apply = () => {
          options.yText.delete(0, current.length);
          options.yText.insert(0, markdown);
        };
        if (options.transact) {
          options.transact(apply, localOrigin);
        } else {
          apply();
        }
      } finally {
        isApplyingLocal = false;
      }
    },

    broadcastCursor(cursorLabel: string) {
      options.awareness?.setLocalStateField('cursorLabel', cursorLabel);
    },

    disconnect() {
      if (observerFn) {
        options.yText.unobserve(observerFn);
        observerFn = null;
      }
      if (options.awareness && awarenessFn) {
        options.awareness.off('change', awarenessFn);
        awarenessFn = null;
      }
    },
  };
}
