import type {
  NFlowDirection,
  NFlowExecutionStatus,
} from '@neuralangular/angular-flow/core';

/** Texts of the flow components and of what they tell screen readers. */
export interface NFlowMessages {
  // Canvas
  canvas: string;
  /** Keyboard help that screen readers read on the canvas. */
  canvasHelp: string;
  node: string;
  connections: string;
  /** Status of a node or an edge. */
  status: Record<NFlowExecutionStatus, string>;
  pinned: string;
  pinnedHint: string;
  added: string;
  modified: string;
  removed: string;
  changedFields: (fields: string) => string;
  deletedSinceBaseline: string;
  inspectNode: (node: string) => string;
  inspectEdge: (edge: string) => string;

  // Edges and handles
  edge: (from: string, to: string) => string;
  addWaypoint: string;
  moveWaypoint: string;
  reconnectSource: string;
  reconnectTarget: string;
  sourceHandle: (id: string | null) => string;
  targetHandle: (id: string | null) => string;
  inputPort: (name: string) => string;
  outputPort: (name: string) => string;
  port: (type: string) => string;

  // Controls and minimap
  controls: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  fitView: string;
  undo: string;
  redo: string;
  autoLayout: string;
  lockCanvas: string;
  unlockCanvas: string;
  minimap: string;

  // Quick add
  quickAdd: string;
  searchNodes: string;
  searchNodesPlaceholder: string;
  closeQuickAdd: string;
  noMatchingNodes: string;
  quickAddHint: string;

  // Payload inspector
  inspector: string;
  closeInspector: string;
  nodeTelemetry: string;
  edgePayload: string;
  latency: string;
  tokens: string;
  payload: string;
  cost: string;
  error: string;
  inputPayload: string;
  outputPayload: string;
  transferredPayload: string;
  copy: string;
  copied: string;
  copyFailed: string;
  noNodePayload: string;
  noEdgePayload: string;

  // Execution bar
  replay: string;
  replaying: string;
  previousStep: string;
  nextStep: string;
  playReplay: string;
  pauseReplay: string;
  executionStep: string;
  playbackSpeed: (speed: number) => string;
  clearExecution: string;
  totalLatency: string;
  totalTokens: string;
  estimatedCost: string;
  executionTrace: string;
  nodeStep: (node: string, status: string) => string;
  edgeStep: (edge: string) => string;

  // Built-in nodes
  resizeNode: (corner: 'nw' | 'ne' | 'se' | 'sw') => string;
  nodeActions: string;
  nodeAppearance: string;
  nodeColor: string;
  shapes: Record<'rectangle' | 'circle' | 'diamond' | 'hexagon', string>;
  group: string;
  expandGroup: string;
  collapseGroup: string;
  nodeCount: (count: number) => string;
  reusableSubflow: string;
  reuseCopy: string;
  reuseCopyHint: string;
  unpack: string;
  unpackHint: string;
  notConfigured: string;
  triggerOutput: string;
  deduplicationHint: string;
  requestInput: string;
  responseOutput: string;
  credentialHint: string;
  mappedFields: (count: number) => string;
  retries: (count: number) => string;
  idempotent: string;
  pinnedModuleHint: string;
  testsPassed: (passed: number, total: number) => string;
  networkAllowed: string;
  networkBlocked: string;

  // What the canvas tells screen readers
  selectedNode: (node: string) => string;
  movedFocus: (direction: NFlowDirection, node: string) => string;
  selectedEdge: (edge: string, index: number, total: number) => string;
  noEdges: string;
  movedBy: (what: string, x: number, y: number) => string;
  addedNode: (node: string) => string;
  insertedNode: (node: string) => string;
  deleted: (nodes: number, edges: number) => string;
  deletedAndReconnected: (nodes: number, edges: number) => string;
  copiedNodes: (count: number) => string;
  pastedNodes: (count: number) => string;
  undone: string;
  redone: string;
  connectFrom: (
    from: string,
    target: string,
    index: number,
    total: number,
  ) => string;
  noConnectionTargets: (node: string) => string;
  connected: (from: string, to: string) => string;
  connectionCancelled: string;
  canvasLocked: string;
  canvasUnlocked: string;
  pinnedNode: (node: string, pinned: boolean) => string;
  rearranged: string;
  extractedSubflow: (name: string, inputs: number, outputs: number) => string;
  addedSubflow: (name: string, copy: number) => string;
  unpackedSubflow: (name: string, nodes: number) => string;
  importedDiagram: (nodes: number, edges: number) => string;
  pinnedModule: (module: string) => string;
  testedModule: (module: string, passed: number, total: number) => string;
  reusedModule: (module: string) => string;
}

/** Default texts, in English. */
export const N_FLOW_MESSAGES_EN: NFlowMessages = {
  canvas: 'Interactive workflow canvas',
  canvasHelp:
    'Tab moves between nodes. Arrow keys move the selected node, and Alt plus an arrow key goes to the nearest one. C connects the node, E goes through its connections, Enter goes into its controls and Delete removes it.',
  node: 'node',
  connections: 'Workflow connections',
  status: {
    idle: 'idle',
    queued: 'queued',
    running: 'running',
    success: 'success',
    error: 'error',
    skipped: 'skipped',
  },
  pinned: 'Pinned',
  pinnedHint: 'Stays in place when the graph is laid out again',
  added: 'Added',
  modified: 'Modified',
  removed: 'Removed',
  changedFields: (fields) => `Changed: ${fields}`,
  deletedSinceBaseline: 'Deleted since baseline snapshot',
  inspectNode: (node) => `Inspect the execution of ${node}`,
  inspectEdge: (edge) => `Inspect the payload of ${edge}`,

  edge: (from, to) => `${from} to ${to}`,
  addWaypoint: 'Add a waypoint',
  moveWaypoint: 'Drag to move the waypoint. Double-click to remove it',
  reconnectSource: 'Drag to change where the connection starts',
  reconnectTarget: 'Drag to change where the connection ends',
  sourceHandle: (id) => (id ? `source handle ${id}` : 'source handle'),
  targetHandle: (id) => (id ? `target handle ${id}` : 'target handle'),
  inputPort: (name) => `Input ${name}`,
  outputPort: (name) => `Output ${name}`,
  port: (type) => `port: ${type}`,

  controls: 'Canvas controls',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom to 100%',
  fitView: 'Fit view',
  undo: 'Undo',
  redo: 'Redo',
  autoLayout: 'Auto-layout workflow',
  lockCanvas: 'Lock canvas',
  unlockCanvas: 'Unlock canvas',
  minimap: 'Workflow minimap',

  quickAdd: 'Insert workflow node',
  searchNodes: 'Search nodes to insert',
  searchNodesPlaceholder: 'Search nodes (Agent, Tool, Router...)',
  closeQuickAdd: 'Close quick add menu',
  noMatchingNodes: 'No matching nodes found.',
  quickAddHint: '↑↓ Navigate · Enter Insert · Esc Close',

  inspector: 'Payload Inspector',
  closeInspector: 'Close payload inspector',
  nodeTelemetry: 'Node telemetry',
  edgePayload: 'Edge payload',
  latency: 'Latency',
  tokens: 'Tokens',
  payload: 'Payload',
  cost: 'Cost',
  error: 'Error:',
  inputPayload: 'Input Payload',
  outputPayload: 'Output Payload',
  transferredPayload: 'Transferred Payload',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Not copied',
  noNodePayload: 'No payload recorded yet for this node at the current step.',
  noEdgePayload: 'No payload recorded yet for this edge at the current step.',

  replay: 'Execution Time-Travel Replay',
  replaying: 'Replay',
  previousStep: 'Previous step',
  nextStep: 'Next step',
  playReplay: 'Play replay',
  pauseReplay: 'Pause replay',
  executionStep: 'Execution step',
  playbackSpeed: (speed) => `Playback speed ${speed}×`,
  clearExecution: 'Clear execution overlay',
  totalLatency: 'Total latency',
  totalTokens: 'Total tokens',
  estimatedCost: 'Estimated cost',
  executionTrace: 'Execution trace',
  nodeStep: (node, status) => `Node ${node} → ${status}`,
  edgeStep: (edge) => `Edge ${edge} payload transfer`,

  resizeNode: (corner) =>
    `Resize from the ${{ nw: 'top left', ne: 'top right', se: 'bottom right', sw: 'bottom left' }[corner]} corner`,
  nodeActions: 'Node actions',
  nodeAppearance: 'Node appearance',
  nodeColor: 'Node color',
  shapes: {
    rectangle: 'rectangle',
    circle: 'circle',
    diamond: 'diamond',
    hexagon: 'hexagon',
  },
  group: 'Subflow Group',
  expandGroup: 'Expand group',
  collapseGroup: 'Collapse group',
  nodeCount: (count) => (count === 1 ? '1 node' : `${count} nodes`),
  reusableSubflow: 'Reusable subflow',
  reuseCopy: 'Reuse Copy',
  reuseCopyHint: 'Add another copy of this subflow',
  unpack: 'Unpack',
  unpackHint: 'Replace the subflow with its nodes',
  notConfigured: 'Not configured',
  triggerOutput: 'Trigger event output',
  deduplicationHint: 'Field that identifies repeated events',
  requestInput: 'Integration payload input',
  responseOutput: 'HTTP response output',
  credentialHint: 'Secret that the application provides',
  mappedFields: (count) =>
    count === 1 ? '1 mapped field' : `${count} mapped fields`,
  retries: (count) => `retry ×${count}`,
  idempotent: 'idempotent',
  pinnedModuleHint: 'The module stays at this version',
  testsPassed: (passed, total) => `${passed}/${total} tests`,
  networkAllowed: 'net: allowlist',
  networkBlocked: 'net: off',

  selectedNode: (node) => `Selected node ${node}`,
  movedFocus: (direction, node) => `Moved focus ${direction} to ${node}`,
  selectedEdge: (edge, index, total) =>
    `Selected connection ${edge}, ${index} of ${total}`,
  noEdges: 'There are no connections',
  movedBy: (what, x, y) => `Moved ${what} by ${x}, ${y}`,
  addedNode: (node) => `Added node ${node}`,
  insertedNode: (node) => `Inserted node ${node} on wire`,
  deleted: (nodes, edges) =>
    `Deleted ${nodes} ${nodes === 1 ? 'node' : 'nodes'} and ${edges} ${edges === 1 ? 'connection' : 'connections'}`,
  deletedAndReconnected: (nodes, edges) =>
    `Deleted ${nodes} node(s) and reconnected ${edges} neighbor link(s)`,
  copiedNodes: (count) =>
    `Copied ${count === 1 ? '1 node' : `${count} nodes`}`,
  pastedNodes: (count) =>
    `Pasted ${count === 1 ? '1 node' : `${count} nodes`}`,
  undone: 'Undone',
  redone: 'Redone',
  connectFrom: (from, target, index, total) =>
    `Connect ${from} to ${target}, ${index} of ${total}. Enter connects, Escape cancels`,
  noConnectionTargets: (node) => `Nothing to connect ${node} to`,
  connected: (from, to) => `Connected ${from} to ${to}`,
  connectionCancelled: 'Connection cancelled',
  canvasLocked: 'Canvas locked',
  canvasUnlocked: 'Canvas unlocked',
  pinnedNode: (node, pinned) => `${pinned ? 'Pinned' : 'Unpinned'} node ${node}`,
  rearranged: 'Rearranged branch while keeping pinned nodes fixed',
  extractedSubflow: (name, inputs, outputs) =>
    `Extracted reusable subflow ${name} with ${inputs} input(s) and ${outputs} output(s)`,
  addedSubflow: (name, copy) =>
    `Instantiated reusable subflow ${name} #${copy}`,
  unpackedSubflow: (name, nodes) => `Unpacked subflow ${name} into ${nodes} nodes`,
  importedDiagram: (nodes, edges) =>
    `Imported Mermaid diagram with ${nodes} nodes and ${edges} edges`,
  pinnedModule: (module) => `Pinned code module ${module}`,
  testedModule: (module, passed, total) =>
    `Code tests for ${module}: ${passed}/${total} passed`,
  reusedModule: (module) => `Reused code module ${module}`,
};
