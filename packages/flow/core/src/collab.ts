import type {
  NFlowCollabAdapter,
  NFlowCollabOp,
  NFlowEdge,
  NFlowNode,
  NFlowRemotePeer,
} from './types.js';

export interface NFlowCollabGraphState {
  nodes: NFlowNode[];
  edges: NFlowEdge[];
  peers: Map<string, NFlowRemotePeer>;
}

/**
 * Deterministic LWW reducer that applies a remote multiplayer collaboration operation
 * onto the current graph & peer presence state.
 */
export function applyCollabOperation(
  state: NFlowCollabGraphState,
  op: NFlowCollabOp,
  localPeerId?: string,
): NFlowCollabGraphState {
  if ('peerId' in op && localPeerId && op.peerId === localPeerId) {
    return state;
  }

  switch (op.type) {
    case 'peer-presence': {
      if (localPeerId && op.peer.peerId === localPeerId) {
        return state;
      }
      const nextPeers = new Map(state.peers);
      nextPeers.set(op.peer.peerId, { ...op.peer, lastSeen: op.timestamp });
      return { ...state, peers: nextPeers };
    }
    case 'peer-leave': {
      if (!state.peers.has(op.peerId)) {
        return state;
      }
      const nextPeers = new Map(state.peers);
      nextPeers.delete(op.peerId);
      return { ...state, peers: nextPeers };
    }
    case 'node-move': {
      const nextNodes = state.nodes.map((n) =>
        n.id === op.nodeId
          ? {
              ...n,
              position: { ...op.position },
              ...(op.parentId === undefined
                ? {}
                : { parentId: op.parentId ?? undefined }),
            }
          : n,
      );
      return { ...state, nodes: nextNodes };
    }
    case 'node-add': {
      if (state.nodes.some((n) => n.id === op.node.id)) {
        return state;
      }
      return { ...state, nodes: [...state.nodes, { ...op.node }] };
    }
    case 'node-remove': {
      return {
        ...state,
        nodes: state.nodes.filter((n) => n.id !== op.nodeId),
        edges: state.edges.filter(
          (e) => e.source !== op.nodeId && e.target !== op.nodeId,
        ),
      };
    }
    case 'node-data': {
      const nextNodes = state.nodes.map((n) =>
        n.id === op.nodeId ? { ...n, data: { ...n.data, ...op.patch } } : n,
      );
      return { ...state, nodes: nextNodes };
    }
    case 'edge-add': {
      if (state.edges.some((e) => e.id === op.edge.id)) {
        return state;
      }
      return { ...state, edges: [...state.edges, { ...op.edge }] };
    }
    case 'edge-remove': {
      return {
        ...state,
        edges: state.edges.filter((e) => e.id !== op.edgeId),
      };
    }
    case 'snapshot-sync': {
      return {
        ...state,
        nodes: op.nodes.map((n) => ({
          ...n,
          position: { ...n.position },
          data: { ...n.data },
        })),
        edges: op.edges.map((e) => ({ ...e })),
      };
    }
  }
}

export interface NFlowInMemoryCollabBus {
  createAdapter(peerId: string): NFlowCollabAdapter;
  broadcast(op: NFlowCollabOp): void;
  readonly listenerCount: number;
}

/**
 * Deterministic, zero-dependency in-memory pub/sub collaboration bus.
 * Ideal for local multi-peer simulation, demos, Storybook, and unit tests.
 */
export function createInMemoryCollabBus(): NFlowInMemoryCollabBus {
  const listeners = new Set<(op: NFlowCollabOp) => void>();

  return {
    get listenerCount(): number {
      return listeners.size;
    },
    broadcast(op: NFlowCollabOp): void {
      for (const listener of listeners) {
        listener(op);
      }
    },
    createAdapter(): NFlowCollabAdapter {
      let boundHandler: ((op: NFlowCollabOp) => void) | null = null;
      return {
        connect(onOperation) {
          boundHandler = onOperation;
          listeners.add(onOperation);
        },
        send(op) {
          for (const listener of listeners) {
            if (listener !== boundHandler) {
              listener(op);
            }
          }
        },
        disconnect() {
          if (boundHandler) {
            listeners.delete(boundHandler);
            boundHandler = null;
          }
        },
      };
    },
  };
}

/**
 * Zero-dependency browser BroadcastChannel adapter for instant multi-tab
 * multiplayer collaboration (SSR-safe no-op when BroadcastChannel is unavailable).
 */
export function createBroadcastChannelAdapter(
  roomId: string,
): NFlowCollabAdapter {
  let channel: BroadcastChannel | null = null;

  return {
    connect(onOperation) {
      if (typeof BroadcastChannel === 'undefined') {
        return;
      }
      channel = new BroadcastChannel(`neural-flow:${roomId}`);
      channel.onmessage = (event: MessageEvent<NFlowCollabOp>) => {
        if (event.data && typeof event.data.type === 'string') {
          onOperation(event.data);
        }
      };
    },
    send(op) {
      channel?.postMessage(op);
    },
    disconnect() {
      channel?.close();
      channel = null;
    },
  };
}
