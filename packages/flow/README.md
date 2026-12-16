# @neuralangular/angular-flow

Angular-first node-based workflow and graph editor powered by **Angular Signals** and a **zero-dependency TypeScript geometry engine** (`@neuralangular/angular-flow/core`).

## Highlights (v0.0.1)

- **Zero external runtime dependencies**: Native Pointer Events, Signals, and pure TypeScript path/viewport/magnetic math (no `d3-zoom`).
- **SSR-Safe by default**: Every DOM observer and event listener is guarded behind `isPlatformBrowser` and `afterNextRender`.
- **Magnetic Handle Snapping**: Drag connections between handles with configurable `connectionRadius`, live valid/invalid snap feedback, and `isValidConnection` hooks.
- **Rich SVG Connector Paths**: `bezier`, `smoothstep`, `step`, `straight`, and `simplebezier`, complete with `arrow`/`arrowclosed` markers, HTML edge labels, CSS dash flow, and SVG `<animateMotion>` energy pulse animation.
- **Native Custom Angular Nodes**: Build nodes with real Angular components (`nodeTypes` + `injectNFlowNode()`) or inline `ng-template[nFlowNodeTemplate]`.
- **Built-in Canvas Plugins**: `<n-flow-background>`, `<n-flow-controls>`, `<n-flow-minimap>`, and `<n-flow-panel>`.

## Quick Start

```ts
import { Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  NFlowMiniMapComponent,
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
  ],
  template: `
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [defaultEdgeOptions]="{ type: 'smoothstep', animation: 'both', markerEnd: 'arrowclosed' }"
      [fitViewOnInit]="true"
    >
      <n-flow-background variant="dots" />
      <n-flow-controls />
      <n-flow-minimap />
    </n-flow>
  `,
})
export class WorkflowEditorComponent {
  readonly nodes = signal<NFlowNode[]>([
    { id: '1', type: 'input', position: { x: 40, y: 120 }, data: { label: 'Trigger' } },
    { id: '2', type: 'output', position: { x: 360, y: 120 }, data: { label: 'Result' } },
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

See [docs/flow/architecture.md](../../docs/flow/architecture.md) and [docs/flow/roadmap.md](../../docs/flow/roadmap.md) for the full technical design and roadmap toward v1.0.0.
