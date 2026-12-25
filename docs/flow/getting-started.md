# Guía de Inicio Rápido — Neural Flow (`v0.4.0`)

`@neuralangular/angular-flow` te permite construir editores visuales de workflows, pipelines de IA, máquinas de estado y diagramas interactivos directamente en Angular con Signals.

---

## 1. Importación de estilos

Añade los estilos base en el `styles.css` global de tu aplicación:

```css
@import '@neuralangular/angular-flow/styles';
```

Si ya usas `@neuralangular/angular-ui`, Neural Flow hereda automáticamente tus tokens `--n-*` (dark y light mode).

---

## 2. Tu primer canvas interactivo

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
  selector: 'app-my-workflow',
  standalone: true,
  imports: [
    NFlowComponent,
    NFlowBackgroundComponent,
    NFlowControlsComponent,
    NFlowMiniMapComponent,
  ],
  template: `
    <div style="height: 560px">
      <n-flow
        [(nodes)]="nodes"
        [(edges)]="edges"
        [defaultEdgeOptions]="{
          type: 'smoothstep',
          animation: 'both',
          markerEnd: 'arrowclosed'
        }"
        [connectionRadius]="40"
        [fitViewOnInit]="true"
      >
        <n-flow-background variant="dots" />
        <n-flow-controls />
        <n-flow-minimap />
      </n-flow>
    </div>
  `,
})
export class MyWorkflowComponent {
  readonly nodes = signal<NFlowNode[]>([
    { id: '1', type: 'input', position: { x: 40, y: 120 }, data: { label: 'Trigger' } },
    { id: '2', type: 'default', position: { x: 340, y: 120 }, data: { label: 'LLM Agent' } },
    { id: '3', type: 'output', position: { x: 640, y: 120 }, data: { label: 'Response' } },
  ]);

  readonly edges = signal<NFlowEdge[]>([
    { id: 'e1-2', source: '1', target: '2', label: 'prompt' },
    { id: 'e2-3', source: '2', target: '3', label: 'answer' },
  ]);
}
```

---

## 3. Nodos Custom en Angular

### Opción A: Componentes Angular (`nodeTypes`)

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NFlowHandleComponent, injectNFlowNode } from '@neuralangular/angular-flow';

interface AgentData {
  title: string;
  model: string;
}

@Component({
  selector: 'app-agent-node',
  standalone: true,
  imports: [NFlowHandleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="agent-card" [class.selected]="ctx.selected()">
      <n-flow-handle type="target" position="left" id="in" />
      <strong>{{ ctx.data().title }}</strong>
      <small>{{ ctx.data().model }}</small>
      <n-flow-handle type="source" position="right" id="out" />
    </div>
  `,
})
export class AgentNodeComponent {
  protected readonly ctx = injectNFlowNode<AgentData>();
}
```

Regístralo en `<n-flow [nodeTypes]="{ agent: AgentNodeComponent }">`.

### Opción B: Templates inline (`nFlowNodeTemplate`)

```html
<n-flow [(nodes)]="nodes" [(edges)]="edges">
  <ng-template nFlowNodeTemplate="agent" let-node let-selected="selected">
    <div class="my-node" [class.selected]="selected">
      <n-flow-handle type="target" position="left" />
      {{ node.data['title'] }}
      <n-flow-handle type="source" position="right" />
    </div>
  </ng-template>
</n-flow>
```

---

## 4. Validación magnética de conexiones

```ts
import { isSameConnection, type NFlowConnection } from '@neuralangular/angular-flow';

readonly validateConnection = (conn: NFlowConnection): boolean => {
  if (conn.source === conn.target) return false;
  return !this.edges().some((e) => isSameConnection(e, conn));
};
```

Pasa `[isValidConnection]="validateConnection"` a `<n-flow>`: al acercar un cable a un puerto dentro de `connectionRadius`, se imantará visualmente en **verde** (válido) o **rojo** (inválido).

---

## 5. Atajos de teclado integrados

- `Scroll` / `Pinch` (trackpad o dos dedos): Zoom centrado en el puntero. Con `[panOnScroll]="true"` la rueda mueve el canvas y `Ctrl/Cmd + Scroll` hace zoom.
- `Tab` / `Shift + Tab`: Recorrer los nodos. En los extremos, el foco sale del canvas.
- `Alt + Flechas`: Ir al nodo más cercano en esa dirección. `Flechas`: mover los nodos seleccionados.
- `Enter`: Entrar en los controles del nodo. `Escape` vuelve al canvas.
- `C`: Conectar el nodo seleccionado. Las flechas eligen el destino, `Enter` conecta y `Escape` cancela.
- `E` / `Shift + E`: Recorrer las conexiones.
- `Drag` en fondo: Pan del canvas.
- `Shift + Drag` en fondo: Selección múltiple por caja (Marquee).
- `Shift + Click` / `Ctrl + Click`: Añadir o quitar de la selección.
- `Delete` / `Backspace`: Eliminar nodos y edges seleccionados.
- `Ctrl/Cmd + Z` / `Ctrl/Cmd + Y`: Deshacer / Rehacer historial transaccional.
- `Ctrl/Cmd + C` / `X` / `V` / `D`: Copiar, cortar, pegar y duplicar subgrafos.
- `Ctrl/Cmd + A`: Seleccionar todo.
- `+` / `-` / `0`: Zoom In / Zoom Out / Fit View.
- `Escape`: Cancelar conexión activa o limpiar selección.

---

## 6. Idioma de los textos

Los textos y los avisos para lectores de pantalla están en inglés por defecto. El paquete incluye los textos en español:

```ts
import { N_FLOW_MESSAGES_ES, provideNFlowMessages } from '@neuralangular/angular-flow';

export const appConfig: ApplicationConfig = {
  providers: [provideNFlowMessages(N_FLOW_MESSAGES_ES)],
};
```

Para cambiar solo algunos textos, pasa un objeto con ellos. Los tiempos, tamaños y costos siguen el `LOCALE_ID` de Angular.

---

## 7. High-Scale (5,000+ nodos) y Execution Replay (`v0.3.0` – `v0.4.0`)

```html
<n-flow
  #flow
  [(nodes)]="nodes"
  [(edges)]="edges"
  [onlyRenderVisibleElements]="true"
  [lodEnabled]="true"
  [canvasEdgeLayer]="false"
  [showExecutionTelemetry]="true"
>
  <n-flow-background variant="dots" />
  <n-flow-controls position="bottom-left" />
  <n-flow-minimap position="bottom-right" />
  <n-flow-payload-inspector position="top-right" />
  <n-flow-execution-bar position="bottom-center" />
</n-flow>
```

Usa `flow.startExecutionTrace()` + `flow.recordExecutionEvent()` para telemetría en vivo y Time-Travel Replay, y `flow.compareWithSnapshot(baseline)` para **Visual Graph Diff** (incluyendo nodos eliminados fantasma).
