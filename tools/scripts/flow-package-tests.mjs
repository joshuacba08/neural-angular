import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';
import { createEnvironmentInjector } from '@angular/core';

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
  'NFlowBackgroundComponent',
  'NFlowControlsComponent',
  'NFlowMiniMapComponent',
  'NFlowPanelComponent',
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

  store.containerSize.set({ width: 1200, height: 800 });
  store.defaultEdgeOptions.set({
    type: 'smoothstep',
    animation: 'both',
    markerEnd: 'arrowclosed',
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
  store.snapToGrid.set(true);
  store.snapGrid.set([16, 16]);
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

  injector.destroy();
}

console.log('Neural Flow v0.0.1 package tests passed (core math, magnetic snapping, paths, Angular DI store, SSR import).');
