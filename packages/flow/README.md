# @neuralangular/angular-flow

Angular-first node-based workflow and graph editor powered by **Angular Signals** and a **zero-dependency TypeScript engine** (`@neuralangular/angular-flow/core`).

## Highlights (`v0.16.0`)

- **Tables, Classes and BPMN (`v0.16.0`)**: [Entity-relationship and UML class diagrams](#tables-classes-and-bpmn) with connections from field to field, which people edit on the canvas, and 22 BPMN symbols.

- **Export, Print and Save (`v0.15.0`)**: [PNG, JPEG and SVG](#images-paper-and-files) with your own nodes, printing on several sheets with a preview, and JSON with a version and validation.
- **Automatic Layouts (`v0.14.0`)**: [Tree, mind map, radial, force, grid and timeline](#automatic-layouts), for the whole graph or inside a group. People choose one in the controls, and it can run in a worker.
- **Organization (`v0.13.0`)**: [Lanes with phases](#lanes-layers-search-and-outline), layers to hide, lock and order, a search with `Ctrl`/`Cmd` + `F`, and the diagram as an accessible list.
- **Shapes & Palette (`v0.12.0`)**: [Sixteen shapes](#shape-nodes), your own SVG symbols, a [palette](#palette-and-properties) to drag from or draw with, and a panel with the properties of the selection.
- **Connections (`v0.11.0`)**: [Move the parts of a line](#connections), write its texts on the canvas, ten ends and five strokes, a shared trunk for organization charts (`tree`), limits for each port, cycles, and approval that can wait for a server.
- **Editing & Commands (`v0.10.0`)**: [Context menu](#context-menu-and-commands), commands with keys that you can change, align, distribute and stack order, copy and paste between canvases and windows, and nodes that cannot be deleted (`deletable: false`).
- **Keyboard, Touch & Languages (`v0.9.0`)**: Connect (`C`), follow connections (`E`), enter node controls (`Enter`) and resize from the keyboard, pinch to zoom, `panOnScroll`, `autoPan`, and translatable texts with `provideNFlowMessages()` (`N_FLOW_MESSAGES_ES` included).
- **Executable Code Nodes (`v0.8.0`)**: Versioned JS/TS modules (`<n-flow-code-node>`, `createCodeModuleRegistry`) with typed I/O schemas, independent fixture tests (`runCodeModuleTests`), immutable version pinning across flows, and host-isolated runner limits (timeout, memory, network).
- **Triggers & Integrations (`v0.7.0`)**: Schedule, webhook, and event trigger nodes (`<n-flow-trigger-node>`), HTTP integration nodes (`<n-flow-http-node>`), dot-path & template field mapping with redacted sample previews, host-resolved named credentials, exponential backoff retries, and idempotent deduplication.
- [Editable shapes](#shape-nodes) with named ports, avatars, thumbnails and projected Angular actions.

- **Zero external runtime dependencies**: Native Pointer Events, Signals, and pure TypeScript geometry, Quadtree spatial indexing, A\* routing, DAG layout, execution traces, graph diffing, collaboration, reusable subflows, and native export.
- **SSR-Safe by default**: Every DOM/Canvas observer and browser listener is guarded behind `isPlatformBrowser` and `afterNextRender`.
- **Visual Editing & Reusable Subflows (`v0.6.0`)**: Insert a node directly on a wire (`insertNodeOnEdge`), delete while auto-reconnecting neighbors (`Shift+Delete` / `deleteNodesAndReconnect`), rearrange a branch while keeping `pinned: true` nodes fixed (`rearrangeBranch`), and save/extract any selection as a reusable `<n-flow-subflow-node>` with named inputs & outputs, multiple reuse instances, and 1-step transactional Undo.
- **Magnetic Handles & Typed Ports**: Configurable `connectionRadius`, semantic `portType` compatibility, live valid/invalid snap feedback, `isValidConnection` hooks, proximity auto-connect, and `<n-flow-quick-add>` Command Palette (`Ctrl+K` / Drop-to-Add).
- **7 Path Engines + Waypoints + Animations**: `bezier`, `simplebezier`, `smoothstep`, `step`, `straight`, `tree`, and zero-dep A\* obstacle-avoiding `smart` routing, with editable waypoints, markers, HTML labels, CSS dash flow, and SVG `<animateMotion>` pulse animations.
- **Pro Editing & Collapsible Subflows**: Transactional Undo/Redo (`Ctrl+Z/Y`), Copy/Paste/Duplicate (`Ctrl+C/V/D`), alignment helper lines, `<n-flow-node-resizer>`, `<n-flow-node-toolbar>`, `<n-flow-group-node>` collapsible subflows with automatic edge re-anchoring, and zero-dep layered DAG `autoLayout()` (`LR`/`RL`/`TB`/`BT`).
- **High-Scale Engine (5,000+ Nodes)**: `NFlowQuadtree` (`O(log n)` culling, marquee & snapping), `[onlyRenderVisibleElements]` viewport virtualization, automatic zoom Level-of-Detail (`full` / `simplified` / `minimal`), hybrid HTML5 2D Canvas edge layer (`[canvasEdgeLayer]`), and live `performanceStats()`.
- **Execution & AI-Native (`v0.4.0`)**: Live node/edge execution telemetry overlays (`idle | queued | running | success | error | skipped`, latency, tokens, cost), data-driven edge pulses & clickable payload chips, `<n-flow-execution-bar>` **Time-Travel Execution Replay**, `<n-flow-payload-inspector>`, and **Visual Graph Diff** (`compareWithSnapshot` / `diffWorkflowGraphs`).
- **Collab, Export & WCAG 2.2 AA (`v0.5.0`)**: Transport-agnostic multiplayer adapters (`createBroadcastChannelAdapter`, `createInMemoryCollabBus`, `<n-flow-presence-layer>`), bidirectional Mermaid + standalone SVG + JSON Schema export, and full spatial keyboard navigation + ARIA live region.

## Installation

Install `@neuralangular/angular-flow` in your Angular application. Use the main
entry point for components, `@neuralangular/angular-flow/core` for graph
operations that run outside Angular, `@neuralangular/angular-flow/layouts`
for the automatic layouts, `@neuralangular/angular-flow/export` for images
and printing, and `@neuralangular/angular-flow/notations` for tables, classes
and the symbols of BPMN.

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
| Ctrl/Cmd+], [        | Bring forward, send backward. With Shift, to the front or to the back.               |
| Shift+F10, menu key  | Open the context menu.                                                               |
| Escape               | While you drag or resize, put everything back.                                       |

## Context menu and commands

Add `NFlowContextMenuComponent` to the imports and put `<n-flow-context-menu />`
inside `<n-flow>`. It opens with the right button, a long press, Shift+F10 or
the menu key. Use `[commands]` to add actions to the menu and the keyboard, or
to change the ones that the flow has:

```ts
readonly commands: NFlowCommandChange[] = [
  {
    id: 'approve',
    label: 'Approve',
    shortcut: 'Mod+Enter', // Mod is Ctrl, or Cmd on a Mac
    menu: ['node'],
    run: (store, { node }) => store.setNodeStatus(node!.id, 'success'),
  },
  { id: 'duplicate', shortcut: 'Mod+J' },
  { id: 'auto-layout', remove: true },
];
```

`runCommand(id)` runs any of them from your own toolbar. `alignSelected()`,
`distributeSelected()` and `reorderSelected()` arrange the selected nodes.

Copied nodes go to the clipboard of the system as JSON, so they can be pasted in
another canvas or window. `paste()` returns a promise, and the browser can ask
the user for permission when your code calls it. The keys do not need it.

## Connections

Select a connection to drag its parts and points, or use `Tab` and the arrows.
A double click or `F2` opens a field for its text.

```ts
readonly edges = signal<NFlowEdge[]>([
  {
    id: 'customer-order',
    source: 'customer',
    target: 'order',
    type: 'smoothstep', // 'tree' shares the trunk in an organization chart
    label: 'places',
    startLabel: '1',
    endLabel: '0..n',
    markerEnd: 'crowfoot',
    strokeDash: 'dashed',
  },
]);
```

Decide what can be connected with `maxConnections` on a handle, and with these
inputs of the flow. `approveConnection` can return a promise, and an error
counts as a no:

```html
<n-flow
  [(nodes)]="nodes"
  [(edges)]="edges"
  [allowCycles]="false"
  [approveConnection]="askServer"
/>
```

## Palette and properties

People drag a shape to the canvas, click it, or draw it with the pencil. The
panel changes the selected nodes or connections.

```html
<n-flow [(nodes)]="nodes" [(edges)]="edges">
  <n-flow-palette [items]="items" />
  <n-flow-properties [fields]="fields" />
</n-flow>
```

`items` is the same list that `<n-flow-quick-add>` takes. `fields` returns the
fields of `node.data` that people can change. Both components also work outside
the canvas with `[flow]="flow"`, where `#flow` is the `<n-flow>`.

## Lanes, layers, search and outline

A node of type `lanes` has rows or columns, and phases across them. The nodes
that people drop on a lane stay in it and move with it:

```ts
const order: NFlowNode = {
  id: 'order',
  type: 'lanes',
  position: { x: 0, y: 0 },
  data: { title: 'An order' },
  lanes: {
    lanes: [
      { id: 'sales', label: 'Sales', size: 120 },
      { id: 'stock', label: 'Stock', size: 120 },
    ],
    phases: [{ id: 'review', label: 'Review', size: 240 }],
  },
};
```

`[(layers)]` is the list of layers, from the back to the front, and each node
says its own in `layer`. The three panels are optional:

```html
<n-flow [(nodes)]="nodes" [(edges)]="edges" [(layers)]="layers">
  <n-flow-layers />
  <n-flow-search />
  <n-flow-outline />
</n-flow>
```

A locked layer only stops people in the editor. Check the permissions in your
server too.

## Automatic layouts

Give `[layouts]` to the flow, and the layout button of the controls has a menu
with them. They are in the context menu too:

```ts
import { N_FLOW_LAYOUTS, treeLayout } from '@neuralangular/angular-flow/layouts';

readonly layouts = N_FLOW_LAYOUTS; // <n-flow [layouts]="layouts">

await flow.autoLayout({ layout: treeLayout, nodeSep: 40 });
await flow.autoLayout({ layout: treeLayout, groupId: 'team' }); // inside a group
```

`autoLayout()` returns a promise with `false` if people cancel it. Pinned and
locked nodes stay in their place. Your own layout is a function of type
`NFlowLayout`, and it can return a promise.

For a big graph, run the layout in a worker:

```ts
// layout.worker.ts
import { runLayoutWorker } from '@neuralangular/angular-flow/layouts';
runLayoutWorker();

// The component
const forces = createWorkerLayout(
  'force',
  () => new Worker(new URL('./layout.worker', import.meta.url), { type: 'module' }),
);
```

## Images, paper and files

`<n-flow-export>` saves the flow as an image or a file, and prints it. It goes
inside the controls:

```ts
import { NFlowExportComponent } from '@neuralangular/angular-flow/export';

// <n-flow-controls>
//   <n-flow-export fileName="stock" [printOptions]="{ sheets: 4 }" />
// </n-flow-controls>
```

From your code:

```ts
import { exportFlowImage, printFlow } from '@neuralangular/angular-flow/export';

const { blob } = await exportFlowImage(flow, { format: 'jpeg', theme: 'light' });
await printFlow(flow, { paper: 'a3', sheets: { columns: 2, rows: 2 } });
```

The image has the nodes as they look, also the ones out of view. Give
`data-nf-noexport` to what should not be in it. `flow.exportSvg()` is a simple
drawing from the data, which also works on a server.

`flow.toObject()` gives the whole flow with a `version`, and `flow.load(saved)`
opens it in one step to undo. It returns the `issues` that it finds, and changes
nothing if there are any. `load(saved, { repair: true })` leaves out what is
wrong. `parseFlow()` of the core does the same without a canvas.

## Tables, classes and BPMN

```ts
import {
  N_FLOW_BPMN_SHAPES,
  N_FLOW_RECORD_TYPES,
  N_FLOW_RELATIONS,
} from '@neuralangular/angular-flow/notations';

// <n-flow [(nodes)]="nodes" [(edges)]="edges" [nodeTypes]="types" [shapes]="shapes" />
types = N_FLOW_RECORD_TYPES;
shapes = N_FLOW_BPMN_SHAPES;

nodes = signal<NFlowNode[]>([
  {
    id: 'order',
    type: 'entity', // or 'class', which also has `methods`
    position: { x: 300, y: 0 },
    data: { title: 'order' },
    record: {
      fields: [
        { id: 'id', name: 'id', type: 'uuid', key: 'primary' },
        { id: 'customer', name: 'customer_id', type: 'uuid', key: 'foreign' },
      ],
    },
  },
]);
```

The handles of a connection are the ids of the fields, and
`...N_FLOW_RELATIONS['one-to-many']` gives it its ends. People change the
fields with the bar of the selected table, with two presses or with the
keyboard, and your code does it with `flow.store.changeRecord()`.

The symbols of BPMN are shapes for `type: 'shape'` and for the palette. They
are drawings: Flow does not check the rules of BPMN or read its XML.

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

The store signals are read-only, so they do not have `set()` or `update()`.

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

Select the node to change its shape, choose a six-digit hex color or drag a corner. `appearance` also has `fill`, `strokeWidth` and `strokeDash`, and `N_FLOW_SHAPES` is the list of the sixteen shapes. A circle uses the smaller dimension as its diameter. Ports are distributed in array order on the left for targets and right for sources, unless a port has a `position`. Omit `shapePorts` for one input named `in` and one output named `out`. Use `[]` to hide both. Reference the IDs with `sourceHandle` and `targetHandle` on edges.

Add your own symbols with the `d` of a closed SVG path, or a function that draws it for a size:

```ts
readonly symbols: NFlowShapeDefinition[] = [
  { name: 'valve', label: 'Valve', path: 'M0 15L50 50L100 15V85L50 50L0 85Z' },
];
// <n-flow [shapes]="symbols" ...>, and appearance: { shape: 'valve' } in the node
```

Use `media.kind: 'thumbnail'` for document previews. Provide meaningful alt text and a short fallback. For custom actions, register an Angular component under `nodeTypes.shape`, import `NFlowShapeNodeComponent` and project your buttons inside `<n-flow-shape-node>`. The Angular playground's **Aprobación visual** shows both actions and local persistence.

Serialize `flow.toObject()` as JSON, and open it with `flow.load(saved)`. Undo and redo are session history. `exportSvg()` includes outlines, accents, titles and connections. For media and your own content, [export an image](#images-paper-and-files).
