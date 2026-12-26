# @neuralangular/angular-flow

Angular-first node-based workflow and graph editor powered by **Angular Signals** and a **zero-dependency TypeScript engine** (`@neuralangular/angular-flow/core`).

## Highlights (`v0.9.0`)

- **Keyboard, Touch & Languages (`v0.9.0`)**: Connect (`C`), follow connections (`E`), enter node controls (`Enter`) and resize from the keyboard, pinch to zoom, `panOnScroll`, `autoPan`, and translatable texts with `provideNFlowMessages()` (`N_FLOW_MESSAGES_ES` included).
- **Executable Code Nodes (`v0.8.0`)**: Versioned JS/TS modules (`<n-flow-code-node>`, `createCodeModuleRegistry`) with typed I/O schemas, independent fixture tests (`runCodeModuleTests`), immutable version pinning across flows, and host-isolated runner limits (timeout, memory, network).
- **Triggers & Integrations (`v0.7.0`)**: Schedule, webhook, and event trigger nodes (`<n-flow-trigger-node>`), HTTP integration nodes (`<n-flow-http-node>`), dot-path & template field mapping with redacted sample previews, host-resolved named credentials, exponential backoff retries, and idempotent deduplication.
- [Editable shapes](#shape-nodes) with named ports, avatars, thumbnails and projected Angular actions.

- **Zero external runtime dependencies**: Native Pointer Events, Signals, and pure TypeScript geometry, Quadtree spatial indexing, A\* routing, DAG layout, execution traces, graph diffing, collaboration, reusable subflows, and native export.
- **SSR-Safe by default**: Every DOM/Canvas observer and browser listener is guarded behind `isPlatformBrowser` and `afterNextRender`.
- **Visual Editing & Reusable Subflows (`v0.6.0`)**: Insert a node directly on a wire (`insertNodeOnEdge`), delete while auto-reconnecting neighbors (`Shift+Delete` / `deleteNodesAndReconnect`), rearrange a branch while keeping `pinned: true` nodes fixed (`rearrangeBranch`), and save/extract any selection as a reusable `<n-flow-subflow-node>` with named inputs & outputs, multiple reuse instances, and 1-step transactional Undo.
- **Magnetic Handles & Typed Ports**: Configurable `connectionRadius`, semantic `portType` compatibility, live valid/invalid snap feedback, `isValidConnection` hooks, proximity auto-connect, and `<n-flow-quick-add>` Command Palette (`Ctrl+K` / Drop-to-Add).
- **6 Path Engines + Waypoints + Animations**: `bezier`, `simplebezier`, `smoothstep`, `step`, `straight`, and zero-dep A\* obstacle-avoiding `smart` routing, with editable waypoints, markers, HTML labels, CSS dash flow, and SVG `<animateMotion>` pulse animations.
- **Pro Editing & Collapsible Subflows**: Transactional Undo/Redo (`Ctrl+Z/Y`), Copy/Paste/Duplicate (`Ctrl+C/V/D`), alignment helper lines, `<n-flow-node-resizer>`, `<n-flow-node-toolbar>`, `<n-flow-group-node>` collapsible subflows with automatic edge re-anchoring, and zero-dep layered DAG `autoLayout()` (`LR`/`RL`/`TB`/`BT`).
- **High-Scale Engine (5,000+ Nodes)**: `NFlowQuadtree` (`O(log n)` culling, marquee & snapping), `[onlyRenderVisibleElements]` viewport virtualization, automatic zoom Level-of-Detail (`full` / `simplified` / `minimal`), hybrid HTML5 2D Canvas edge layer (`[canvasEdgeLayer]`), and live `performanceStats()`.
- **Execution & AI-Native (`v0.4.0`)**: Live node/edge execution telemetry overlays (`idle | queued | running | success | error | skipped`, latency, tokens, cost), data-driven edge pulses & clickable payload chips, `<n-flow-execution-bar>` **Time-Travel Execution Replay**, `<n-flow-payload-inspector>`, and **Visual Graph Diff** (`compareWithSnapshot` / `diffWorkflowGraphs`).
- **Collab, Export & WCAG 2.2 AA (`v0.5.0`)**: Transport-agnostic multiplayer adapters (`createBroadcastChannelAdapter`, `createInMemoryCollabBus`, `<n-flow-presence-layer>`), bidirectional Mermaid + standalone SVG + JSON Schema export, and full spatial keyboard navigation + ARIA live region.

## Installation

Install `@neuralangular/angular-flow` in your Angular application. Use the main
entry point for components and `@neuralangular/angular-flow/core` for graph
operations that run outside Angular.

```sh
npm install @neuralangular/angular-flow
```

## Quick Start

```ts
import { Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  NFlowExecutionBarComponent,
  NFlowMiniMapComponent,
  NFlowPayloadInspectorComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';

@Component({
  standalone: true,
  imports: [
    NFlowComponent,
    NFlowBackgroundComponent,
    NFlowControlsComponent,
    NFlowMiniMapComponent,
    NFlowExecutionBarComponent,
    NFlowPayloadInspectorComponent,
  ],
  template: `
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [defaultEdgeOptions]="{
        type: 'smart',
        animation: 'both',
        markerEnd: 'arrowclosed',
      }"
      [onlyRenderVisibleElements]="true"
      [lodEnabled]="true"
      [fitViewOnInit]="true"
    >
      <n-flow-background variant="dots" />
      <n-flow-controls position="bottom-left" />
      <n-flow-minimap position="bottom-right" />
      <n-flow-payload-inspector position="top-right" />
      <n-flow-execution-bar position="bottom-center" />
    </n-flow>
  `,
})
export class WorkflowEditorComponent {
  readonly nodes = signal<NFlowNode[]>([
    {
      id: '1',
      type: 'input',
      position: { x: 40, y: 120 },
      data: { label: 'Trigger' },
    },
    {
      id: '2',
      type: 'output',
      position: { x: 360, y: 120 },
      data: { label: 'Result' },
    },
  ]);

  readonly edges = signal<NFlowEdge[]>([
    { id: 'e1-2', source: '1', target: '2', label: 'payload' },
  ]);
}
```

Import the stylesheet in your app's `styles.css`:

```css
@import '@neuralangular/angular-flow/styles';
```

## Adding nodes and inspecting the API

Add `NFlowQuickAddComponent` to the imports of the editor above. Place
`<n-flow-quick-add [items]="catalog" />` inside `<n-flow>` and define the
catalog on the editor component.

```ts
readonly catalog = [
  { id: 'review', label: 'Review order', defaultData: { label: 'Review order' } },
];
```

Open the palette with Ctrl+K and press Enter to add the selected node.
The `nodeSpawned` output reports both the catalog item and the created node.
For collaborative editors, the canvas includes `NFlowPresenceLayerComponent`
to show cursor positions supplied by the collaboration adapter.

## Pointer, touch and keyboard

The wheel and a two-finger pinch zoom at the pointer. Set `[panOnScroll]="true"` to move the canvas with the wheel and zoom with Ctrl or Cmd. A drag that reaches the edge moves the canvas, unless `[autoPan]="false"`.

| Key                  | Action                                                                               |
| -------------------- | ------------------------------------------------------------------------------------ |
| Tab, Shift+Tab       | Move through the nodes. At the ends, the focus leaves the canvas.                    |
| Alt+arrows           | Go to the nearest node in that direction.                                            |
| Arrows               | Move the selected nodes. Shift moves them in small steps.                            |
| Enter, Escape        | Go into the controls of the node and back.                                           |
| C                    | Connect the selected node: arrows choose the target, Enter connects, Escape cancels. |
| E, Shift+E           | Move through the connections.                                                        |
| Delete, Shift+Delete | Delete the selection. Shift also connects its neighbors.                             |
| Ctrl/Cmd+C, X, V, D  | Copy, cut, paste, duplicate.                                                         |
| Ctrl/Cmd+Z, Y        | Undo, redo.                                                                          |

## Languages

The texts and the screen reader announcements are in English by default. Use `provideNFlowMessages()` to change them. A Spanish set is included, and numbers follow `LOCALE_ID`:

```ts
import {
  N_FLOW_MESSAGES_ES,
  provideNFlowMessages,
} from '@neuralangular/angular-flow';

export const appConfig: ApplicationConfig = {
  providers: [provideNFlowMessages(N_FLOW_MESSAGES_ES)],
};
```

## Reading and changing the store

Each `<n-flow>` has its own `NFlowStore`. Get it with `injectNFlow()` inside a
custom node or panel, or with `flowRef().store` from the host. Read its state
as signals, such as `nodes()`, `viewport()` or `snapToGrid()`, and change it
with its actions:

```ts
const flow = injectNFlow();

flow.setNodes([...flow.nodes(), node]);
flow.setViewport({ x: 0, y: 0, zoom: 1 });
flow.configure({ snapToGrid: true, snapGrid: [16, 16] });
```

`configure()` changes only the options it receives. Inside `<n-flow>` the
inputs set the options, so use `configure()` for a store without a component,
such as in a test.

Calling `set()` or `update()` on a store signal, such as
`flow.snapToGrid.set(true)`, still works but is deprecated. The next major
version makes the store signals read-only.

## MCP and versioned API metadata

The package exports `@neuralangular/angular-flow/ai/manifest.json`. It describes
the selectors, bindings, services and types of this version. Start
`neural-mcp --project . --domains flow` from the consumer project after
installing `@neuralangular/mcp`. Call `get_project_context` and look for
`installed in this project`. Then request `get_api` with these arguments.

```json
{ "names": ["NFlowQuickAddComponent", "NFlowPresenceLayerComponent"] }
```

When a package lacks a readable manifest, MCP identifies its bundled copy in
the response. For new public bindings, update the source JSDoc, run
`pnpm flow:manifest` at the workspace root and commit the generated file.

See the [architecture](https://github.com/joshuacba08/neural-angular/blob/develop/docs/flow/architecture.md),
[getting started guide](https://github.com/joshuacba08/neural-angular/blob/develop/docs/flow/getting-started.md)
and [roadmap](https://github.com/joshuacba08/neural-angular/blob/develop/docs/flow/roadmap.md).

## Shape nodes

Set `type: 'shape'` to use the built-in editor. Import `@neuralangular/angular-flow/styles` once, then bind nodes and edges to `<n-flow>` with two-way binding.

```ts
import type {
  NFlowNode,
  NFlowShapeNodeData,
} from '@neuralangular/angular-flow';

const reviewer: NFlowNode<NFlowShapeNodeData> = {
  id: 'review',
  type: 'shape',
  position: { x: 40, y: 70 },
  width: 220,
  height: 200,
  appearance: { shape: 'circle', color: '#ae8aff' },
  data: {
    title: 'Ana López',
    badge: 'Pending',
    media: {
      kind: 'avatar',
      src: '/ana.jpg',
      alt: 'Ana López',
      fallback: 'AL',
    },
  },
  shapePorts: [
    { type: 'target', id: 'in' },
    { type: 'source', id: 'approve', label: 'Approve' },
    { type: 'source', id: 'revise', label: 'Request changes' },
  ],
};
```

Select the node to change its shape (rectangle, circle, diamond or hexagon), choose a six-digit hex color or drag a corner. A circle uses the smaller dimension as its diameter. Ports are distributed in array order on the left for targets and right for sources. Omit `shapePorts` for one input named `in` and one output named `out`. Use `[]` to hide both. Reference the IDs with `sourceHandle` and `targetHandle` on edges.

Use `media.kind: 'thumbnail'` for document previews. Provide meaningful alt text and a short fallback. For custom actions, register an Angular component under `nodeTypes.shape`, import `NFlowShapeNodeComponent` and project your buttons inside `<n-flow-shape-node>`. The Angular playground's **Aprobación visual** shows both actions and local persistence.

Serialize `flow.toObject()` as JSON. Restore its nodes and edges and call `flow.setViewport(snapshot.viewport)`. Undo and redo are session history. SVG export includes outlines, accents, titles and connections. Media and interactive controls stay in Angular.
