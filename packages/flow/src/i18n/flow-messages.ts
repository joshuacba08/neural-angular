import type {
  NFlowAlignment,
  NFlowBuiltInShape,
  NFlowDirection,
  NFlowDistribution,
  NFlowEdgeType,
  NFlowExecutionStatus,
  NFlowMarkerType,
  NFlowReorder,
} from '@neuralangular/angular-flow/core';

import type { NFlowCommandId } from '../commands/commands.js';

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
  moveSegment: string;
  editEdgeLabel: string;
  edgeLabelFields: Record<'label' | 'startLabel' | 'endLabel', string>;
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
  /** Names of the layouts, by their id. */
  layoutNames: Readonly<Record<string, string>>;
  layoutMenu: string;
  arrangeGroup: (group: string) => string;
  cancelLayout: string;
  arranged: (count: number) => string;
  layoutCancelled: string;
  layoutFailed: string;
  /** Button and menu of `<n-flow-export>`. */
  exportMenu: string;
  exportActions: Record<'png' | 'jpeg' | 'svg' | 'json' | 'print', string>;
  exporting: string;
  exported: (file: string) => string;
  exportFailed: string;
  printFlow: string;
  paper: string;
  papers: Record<'a4' | 'a3' | 'letter' | 'legal', string>;
  orientation: string;
  orientations: Record<'auto' | 'portrait' | 'landscape', string>;
  mostSheets: string;
  fewerSheets: string;
  moreSheets: string;
  printSummary: (columns: number, rows: number, percent: number) => string;
  /** Text at the foot of each sheet. */
  sheetLabel: (
    title: string,
    page: number,
    pages: number,
    row: number,
    column: number,
  ) => string;
  print: string;
  cancel: string;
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

  // Commands and context menu
  /** Names of the commands, which the context menu shows. */
  commands: Record<NFlowCommandId, string>;
  contextMenu: string;
  /** Added to `canvasHelp` when there is a context menu. */
  contextMenuHelp: string;
  alignMenu: string;
  orderMenu: string;
  layerMenu: string;

  // Lanes
  lanes: string;
  lane: string;
  phase: string;
  laneName: string;
  phaseName: string;
  laneColor: string;
  closeColors: string;
  addLane: string;
  addPhase: string;
  deleteLane: string;
  deletePhase: string;
  newLane: (count: number) => string;
  newPhase: (count: number) => string;
  rename: string;
  moveBefore: string;
  moveAfter: string;
  sizeOf: (name: string) => string;
  laneAdded: (name: string) => string;
  laneRemoved: (name: string) => string;
  laneMoved: (name: string, index: number, total: number) => string;

  // Tables and classes
  fields: string;
  methods: string;
  fieldText: string;
  recordName: string;
  editField: string;
  addField: string;
  addMethod: string;
  deleteField: string;
  primaryKey: string;
  foreignKey: string;
  optionalField: string;
  staticMember: string;
  abstractMember: string;
  newField: (count: number) => string;
  newMethod: (count: number) => string;

  // Layers
  layers: string;
  /** Name of the place of the nodes that are in no layer. */
  baseLayer: string;
  addLayer: string;
  newLayer: (count: number) => string;
  layerName: string;
  showLayer: (layer: string) => string;
  lockLayer: (layer: string) => string;
  bringLayerForward: string;
  sendLayerBackward: string;
  deleteLayer: string;
  moveSelectionHere: string;
  newNodesIn: (layer: string) => string;
  /** Goes after the number of nodes of a layer. */
  elements: string;
  layerAdded: (layer: string) => string;
  layerRemoved: (layer: string) => string;
  layerMoved: (layer: string, index: number, total: number) => string;
  movedToLayer: (layer: string) => string;

  // Search and outline
  searchDiagram: string;
  previousMatch: string;
  nextMatch: string;
  closeSearch: string;
  noMatches: string;
  match: (name: string, index: number, total: number) => string;
  outline: string;
  emptyDiagram: string;
  connectionTo: (node: string) => string;
  connectionFrom: (node: string) => string;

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
  shapes: Record<NFlowBuiltInShape, string>;

  // Palette
  palette: string;
  searchPalette: string;
  shapesCategory: string;
  nodesCategory: string;
  paletteHint: string;
  drawOnCanvas: string;
  drawHint: string;
  drawNode: (node: string) => string;

  // Properties
  properties: string;
  nothingSelected: string;
  /** Hint in a text that is not the same in all the selected elements. */
  mixedValues: string;
  nodeName: string;
  shape: string;
  fill: string;
  line: string;
  lineColor: string;
  lineWidth: string;
  lineStyle: string;
  hexColor: string;
  themeColor: string;
  colors: Record<
    'blue' | 'teal' | 'green' | 'yellow' | 'orange' | 'red' | 'purple' | 'gray',
    string
  >;
  pixels: (count: number) => string;
  dashes: Record<'solid' | 'dashed' | 'dotted' | 'dashdot', string>;
  placeAndSize: string;
  horizontalPosition: string;
  verticalPosition: string;
  width: string;
  widthLetter: string;
  height: string;
  heightLetter: string;
  route: string;
  edgeTypes: Record<NFlowEdgeType, string>;
  startOfLine: string;
  endOfLine: string;
  markers: Record<NFlowMarkerType | 'none', string>;
  edgeCount: (count: number) => string;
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
  /** Names of what the arrow keys move in a connection. */
  edgeParts: Record<'point' | 'horizontal' | 'vertical' | 'gap', string> & {
    text: (text: string) => string;
  };
  edgePart: (part: string, index: number, total: number) => string;
  edgePartRemoved: string;
  edgePartFixed: string;
  edgeText: (text: string) => string;
  edgeTextRemoved: string;
  movedBy: (what: string, x: number, y: number) => string;
  addedNode: (node: string) => string;
  insertedNode: (node: string) => string;
  deleted: (nodes: number, edges: number) => string;
  deletedAndReconnected: (nodes: number, edges: number) => string;
  cannotDelete: string;
  dragCancelled: string;
  aligned: (count: number, alignment: NFlowAlignment) => string;
  distributed: (count: number, direction: NFlowDistribution) => string;
  reordered: (count: number, direction: NFlowReorder) => string;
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
  connectionIssues: Record<'limit' | 'cycle' | 'invalid', string>;
  connectionWaiting: (from: string, to: string) => string;
  connectionRejected: (from: string, to: string) => string;
  canvasLocked: string;
  canvasUnlocked: string;
  pinnedNode: (node: string, pinned: boolean) => string;
  rearranged: string;
  extractedSubflow: (name: string, inputs: number, outputs: number) => string;
  addedSubflow: (name: string, copy: number) => string;
  unpackedSubflow: (name: string, nodes: number) => string;
  importedDiagram: (nodes: number, edges: number) => string;
  openedFlow: (nodes: number, edges: number) => string;
  pinnedModule: (module: string) => string;
  testedModule: (module: string, passed: number, total: number) => string;
  reusedModule: (module: string) => string;
}

/** Default texts, in English. */
export const N_FLOW_MESSAGES_EN: NFlowMessages = {
  canvas: 'Interactive workflow canvas',
  canvasHelp:
    'Tab moves between nodes. Arrow keys move the selected node, and Alt plus an arrow key goes to the nearest one. C connects the node, E goes through its connections, and then Tab goes through the points, lines and texts of the connection, which the arrow keys also move. F2 writes the text of a connection. Enter goes into its controls and Delete removes it.',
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
  moveSegment: 'Drag to move this part of the line',
  editEdgeLabel: 'Drag to move the text along the line. Double-click to edit it',
  edgeLabelFields: {
    label: 'Text of the connection',
    startLabel: 'Text at the start of the connection',
    endLabel: 'Text at the end of the connection',
  },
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
  layoutNames: {
    layered: 'By levels',
    tree: 'Tree',
    'mind-map': 'Mind map',
    radial: 'Radial',
    force: 'By connections',
    grid: 'Grid',
    timeline: 'Timeline',
  },
  layoutMenu: 'Layout',
  arrangeGroup: (group) => `Arrange inside ${group}`,
  cancelLayout: 'Cancel the layout',
  arranged: (count) => `Arranged ${count} ${count === 1 ? 'node' : 'nodes'}`,
  layoutCancelled: 'Layout cancelled',
  layoutFailed: 'The layout failed. Nothing has moved',
  exportMenu: 'Save or print',
  exportActions: {
    png: 'PNG image',
    jpeg: 'JPEG image',
    svg: 'SVG drawing',
    json: 'Flow file (JSON)',
    print: 'Print…',
  },
  exporting: 'Drawing the flow',
  exported: (file) => `Saved ${file}`,
  exportFailed: 'It was not possible to draw the flow',
  printFlow: 'Print the flow',
  paper: 'Paper',
  papers: { a4: 'A4', a3: 'A3', letter: 'Letter', legal: 'Legal' },
  orientation: 'Orientation',
  orientations: { auto: 'Automatic', portrait: 'Portrait', landscape: 'Landscape' },
  mostSheets: 'Sheets, at most',
  fewerSheets: 'Fewer sheets',
  moreSheets: 'More sheets',
  printSummary: (columns, rows, percent) =>
    columns * rows === 1
      ? `1 sheet, at ${percent}%`
      : `${columns * rows} sheets, ${columns} across and ${rows} down, at ${percent}%`,
  sheetLabel: (title, page, pages, row, column) =>
    `${title ? `${title} · ` : ''}${page} of ${pages} · row ${row}, column ${column}`,
  print: 'Print',
  cancel: 'Cancel',
  lockCanvas: 'Lock canvas',
  unlockCanvas: 'Unlock canvas',
  minimap: 'Workflow minimap',

  quickAdd: 'Insert workflow node',
  searchNodes: 'Search nodes to insert',
  searchNodesPlaceholder: 'Search nodes (Agent, Tool, Router...)',
  closeQuickAdd: 'Close quick add menu',
  noMatchingNodes: 'No matching nodes found.',
  quickAddHint: '↑↓ Navigate · Enter Insert · Esc Close',

  commands: {
    'quick-add': 'Add node',
    search: 'Find in the diagram',
    connect: 'Connect',
    'next-edge': 'Next connection',
    'previous-edge': 'Previous connection',
    undo: 'Undo',
    redo: 'Redo',
    cut: 'Cut',
    copy: 'Copy',
    paste: 'Paste',
    duplicate: 'Duplicate',
    'select-all': 'Select all',
    group: 'Group',
    ungroup: 'Ungroup',
    'align-left': 'Left',
    'align-center': 'Center',
    'align-right': 'Right',
    'align-top': 'Top',
    'align-middle': 'Middle',
    'align-bottom': 'Bottom',
    'distribute-horizontal': 'Distribute horizontally',
    'distribute-vertical': 'Distribute vertically',
    'bring-to-front': 'Bring to front',
    'bring-forward': 'Bring forward',
    'send-backward': 'Send backward',
    'send-to-back': 'Send to back',
    'edit-label': 'Edit text',
    'remove-waypoints': 'Remove waypoints',
    'auto-layout': 'Auto-layout',
    'fit-view': 'Fit view',
    'zoom-in': 'Zoom in',
    'zoom-out': 'Zoom out',
    delete: 'Delete',
    'delete-and-reconnect': 'Delete and reconnect',
  },
  contextMenu: 'Actions',
  contextMenuHelp: 'Shift plus F10 opens the menu of actions.',
  alignMenu: 'Align',
  orderMenu: 'Order',
  layerMenu: 'Layer',

  lanes: 'Lanes',
  lane: 'Lane',
  phase: 'Phase',
  laneName: 'Name of the lane',
  phaseName: 'Name of the phase',
  laneColor: 'Lane color',
  closeColors: 'Close the colors',
  addLane: 'Add a lane after this one',
  addPhase: 'Add a phase after this one',
  deleteLane: 'Delete the lane',
  deletePhase: 'Delete the phase',
  newLane: (count) => `Lane ${count}`,
  newPhase: (count) => `Phase ${count}`,
  rename: 'Rename',
  moveBefore: 'Move before',
  moveAfter: 'Move after',
  sizeOf: (name) => `Size of ${name}`,
  laneAdded: (name) => `Added ${name}`,
  laneRemoved: (name) => `Deleted ${name}`,
  laneMoved: (name, index, total) => `Moved ${name} to ${index} of ${total}`,

  fields: 'Fields',
  methods: 'Methods',
  fieldText: 'Name and type',
  recordName: 'Name',
  editField: 'Change the name or the type',
  addField: 'Add a field',
  addMethod: 'Add a method',
  deleteField: 'Delete',
  primaryKey: 'Primary key',
  foreignKey: 'Foreign key',
  optionalField: 'Can be empty',
  staticMember: 'Static',
  abstractMember: 'Abstract',
  newField: (count) => `field${count}`,
  newMethod: (count) => `method${count}`,

  layers: 'Layers',
  baseLayer: 'No layer',
  addLayer: 'Add a layer',
  newLayer: (count) => `Layer ${count}`,
  layerName: 'Name of the layer',
  showLayer: (layer) => `Show ${layer}`,
  lockLayer: (layer) => `Lock ${layer}`,
  bringLayerForward: 'Bring the layer forward',
  sendLayerBackward: 'Send the layer backward',
  deleteLayer: 'Delete the layer and keep its nodes',
  moveSelectionHere: 'Move the selection to this layer',
  newNodesIn: (layer) => `New nodes go to: ${layer}`,
  elements: 'nodes',
  layerAdded: (layer) => `Added layer ${layer}`,
  layerRemoved: (layer) => `Deleted layer ${layer}. Its nodes stay`,
  layerMoved: (layer, index, total) =>
    `Moved layer ${layer} to ${index} of ${total}`,
  movedToLayer: (layer) => `Moved the selection to ${layer}`,

  searchDiagram: 'Find in the diagram',
  previousMatch: 'Previous result',
  nextMatch: 'Next result',
  closeSearch: 'Close the search',
  noMatches: 'No results',
  match: (name, index, total) => `${name}, ${index} of ${total}`,
  outline: 'Diagram outline',
  emptyDiagram: 'The diagram is empty',
  connectionTo: (node) => `Connection to ${node}`,
  connectionFrom: (node) => `Connection from ${node}`,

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
    rounded: 'rounded rectangle',
    pill: 'start or end',
    circle: 'circle',
    ellipse: 'ellipse',
    diamond: 'diamond',
    hexagon: 'hexagon',
    octagon: 'octagon',
    triangle: 'triangle',
    parallelogram: 'parallelogram',
    trapezoid: 'trapezoid',
    subroutine: 'subprocess',
    cylinder: 'database',
    document: 'document',
    note: 'note',
    cloud: 'cloud',
  },

  palette: 'Shapes',
  searchPalette: 'Search shapes',
  shapesCategory: 'Shapes',
  nodesCategory: 'Nodes',
  paletteHint: 'Drag a shape to the canvas, or click it to add it',
  drawOnCanvas: 'Draw on the canvas',
  drawHint: 'Choose a shape and draw it on the canvas',
  drawNode: (node) => `Draw ${node} on the canvas. Enter adds it, Escape cancels`,

  properties: 'Properties',
  nothingSelected: 'Select a node or a connection to change it',
  mixedValues: 'Several values',
  nodeName: 'Name',
  shape: 'Shape',
  fill: 'Fill',
  line: 'Line',
  lineColor: 'Line color',
  lineWidth: 'Line width',
  lineStyle: 'Line style',
  hexColor: 'hexadecimal',
  themeColor: 'Color of the theme',
  colors: {
    blue: 'Blue',
    teal: 'Teal',
    green: 'Green',
    yellow: 'Yellow',
    orange: 'Orange',
    red: 'Red',
    purple: 'Purple',
    gray: 'Gray',
  },
  pixels: (count) => (count === 1 ? '1 pixel' : `${count} pixels`),
  dashes: {
    solid: 'Solid',
    dashed: 'Dashed',
    dotted: 'Dotted',
    dashdot: 'Dashes and dots',
  },
  placeAndSize: 'Place and size',
  horizontalPosition: 'Horizontal position',
  verticalPosition: 'Vertical position',
  width: 'Width',
  widthLetter: 'W',
  height: 'Height',
  heightLetter: 'H',
  route: 'Route',
  edgeTypes: {
    bezier: 'Curve',
    simplebezier: 'Simple curve',
    smoothstep: 'Right angles with round corners',
    step: 'Right angles',
    straight: 'Straight',
    smart: 'Around the nodes',
    tree: 'Tree',
  },
  startOfLine: 'Start of the line',
  endOfLine: 'End of the line',
  markers: {
    none: 'Nothing',
    arrow: 'Open arrow',
    arrowclosed: 'Arrow',
    triangle: 'Triangle',
    diamond: 'Diamond',
    diamondopen: 'Open diamond',
    circle: 'Circle',
    circleopen: 'Open circle',
    square: 'Square',
    bar: 'Bar',
    crowfoot: 'Crow’s foot',
    one: 'Only one',
    zeroorone: 'None or one',
    oneormany: 'One or many',
    zeroormany: 'None or many',
  },
  edgeCount: (count) => (count === 1 ? '1 connection' : `${count} connections`),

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
  edgeParts: {
    point: 'Waypoint',
    horizontal: 'Horizontal line',
    vertical: 'Vertical line',
    gap: 'New waypoint',
    text: (text) => `Text ${text}`,
  },
  edgePart: (part, index, total) =>
    `${part}, ${index} of ${total}. Arrow keys move it`,
  edgePartRemoved: 'Waypoint removed',
  edgePartFixed: 'There is no waypoint here to remove',
  edgeText: (text) => `The connection says ${text}`,
  edgeTextRemoved: 'Text removed',
  movedBy: (what, x, y) => `Moved ${what} by ${x}, ${y}`,
  addedNode: (node) => `Added node ${node}`,
  insertedNode: (node) => `Inserted node ${node} on wire`,
  deleted: (nodes, edges) =>
    `Deleted ${nodes} ${nodes === 1 ? 'node' : 'nodes'} and ${edges} ${edges === 1 ? 'connection' : 'connections'}`,
  deletedAndReconnected: (nodes, edges) =>
    `Deleted ${nodes} node(s) and reconnected ${edges} neighbor link(s)`,
  cannotDelete: 'The selection cannot be deleted',
  dragCancelled: 'Drag cancelled',
  aligned: (count, alignment) =>
    `Aligned ${count} nodes to the ${alignment}`,
  distributed: (count, direction) =>
    `Distributed ${count} nodes ${direction === 'horizontal' ? 'horizontally' : 'vertically'}`,
  reordered: (count, direction) =>
    `Moved ${count === 1 ? '1 node' : `${count} nodes`} ${{ front: 'to the front', forward: 'forward', backward: 'backward', back: 'to the back' }[direction]}`,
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
  connectionIssues: {
    limit: 'This handle does not take more connections',
    cycle: 'This connection would make a cycle',
    invalid: 'These handles cannot be connected',
  },
  connectionWaiting: (from, to) => `Checking the connection of ${from} to ${to}`,
  connectionRejected: (from, to) => `${from} was not connected to ${to}`,
  canvasLocked: 'Canvas locked',
  canvasUnlocked: 'Canvas unlocked',
  pinnedNode: (node, pinned) => `${pinned ? 'Pinned' : 'Unpinned'} node ${node}`,
  rearranged: 'Rearranged branch while keeping pinned nodes fixed',
  extractedSubflow: (name, inputs, outputs) =>
    `Extracted reusable subflow ${name} with ${inputs} input(s) and ${outputs} output(s)`,
  addedSubflow: (name, copy) =>
    `Instantiated reusable subflow ${name} #${copy}`,
  unpackedSubflow: (name, nodes) => `Unpacked subflow ${name} into ${nodes} nodes`,
  openedFlow: (nodes, edges) =>
    `Opened a flow with ${nodes} ${nodes === 1 ? 'node' : 'nodes'} and ${edges} ${edges === 1 ? 'connection' : 'connections'}`,
  importedDiagram: (nodes, edges) =>
    `Imported Mermaid diagram with ${nodes} nodes and ${edges} edges`,
  pinnedModule: (module) => `Pinned code module ${module}`,
  testedModule: (module, passed, total) =>
    `Code tests for ${module}: ${passed}/${total} passed`,
  reusedModule: (module) => `Reused code module ${module}`,
};
