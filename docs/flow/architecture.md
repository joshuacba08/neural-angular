# Neural Flow — Arquitectura Técnica (`@neuralangular/angular-flow`)

Este documento describe la arquitectura en dos capas de **Neural Flow**, diseñada específicamente para Angular 22+ con Signals y preparada para escalar desde la **v0.0.1** hasta una plataforma completa de edición y ejecución visual de workflows en **v1.0.0**.

---

## 1. Principios de Diseño

1. **Angular-first y Signals-native**: Sin `NgModule`, sin wrappers de librerías imperativas externas (`d3-zoom` / `d3-drag`) y sin depender de Zone.js.
2. **Separación estricta Core vs UI**: Toda la matemática de coordenadas, paths SVG, imantación magnética y operaciones de grafo vive en `@neuralangular/angular-flow/core` sin importar `@angular/core` ni el DOM.
3. **Independencia de paquetes**: `packages/flow` **no depende** de `@neuralangular/angular-ui` ni de `@neuralangular/angular-ssr`. Consume tokens CSS `--n-*` mediante fallbacks `--nf-*`, lo que permite usarlo en cualquier app Angular o integrado con Neural UI.
4. **SSR-Safe por defecto**: Todo uso de `ResizeObserver`, `wheel` listeners no pasivos o mediciones `getBoundingClientRect` está protegido por `isPlatformBrowser` y `afterNextRender`.

---

## 2. Diagrama de Capas

```mermaid
flowchart TB
    subgraph Core["@neuralangular/angular-flow/core (Pure TS · Zero-Dep)"]
        Types["types.ts\nModelos inmutables de nodos, edges y handles"]
        Viewport["viewport.ts\nscreenToFlow · zoomAtPoint · fitView · snapToGrid"]
        Paths["paths.ts\nBezier · SimpleBezier · SmoothStep · Step · Straight"]
        Magnetic["magnetic.ts\nRadio magnético · Compatibilidad · Validación"]
        Graph["graph.ts\naddEdge · applyChanges · incomers · outgoers"]
    end

    subgraph Angular["@neuralangular/angular-flow (Angular 22 · Standalone)"]
        Store["NFlowStore (per-instance)\nSignals · Computed Paths · Imperative API"]
        Flow["NFlowComponent (<n-flow>)\nPan · Zoom · Marquee · Teclado"]
        Node["NFlowNodeWrapperComponent\nDrag multi-nodo · ResizeObserver · nodeTypes/Templates"]
        Handle["NFlowHandleComponent (<n-flow-handle>)\nRegistro de puertos · Drag magnético"]
        Edges["NFlowEdgeLayerComponent\nSVG Paths · Markers · Dash & Pulse Animations · Labels"]
        Overlays["Plugins\nBackground · Controls · MiniMap · Panel"]
    end

    Core --> Store
    Store --> Flow
    Store --> Node
    Store --> Handle
    Store --> Edges
    Store --> Overlays
```

### Estado del store

`NFlowStore` sigue el patrón de [Gestión de Estado](../architecture/state.md):

- Se registra en `providers` de `<n-flow>`, así que cada lienzo tiene su propio store.
- El estado vive en signals privados (`nodesState`, `minZoomState`…). El store los cambia solo dentro de sus acciones: `setNodes`, `setViewport`, `configure`, `undo`, etc.
- `<n-flow>` copia sus inputs al store con un `effect` que llama a `configure()`, y sus eventos de puntero usan acciones internas (`setPanning`, `setSelectionBox`, `setContainerBounds`). Los hijos (`edge-layer`, `handle`…) tampoco escriben signals: llaman acciones.
- Los nombres públicos (`store.nodes`, `store.snapToGrid`…) son de tipo `NFlowStoreSignal<T>`. Hoy son el mismo signal escribible, con `set()` y `update()` marcados `@deprecated` para no romper a quien los use. En la próxima versión mayor, `exposeState()` devolverá `state.asReadonly()`.

---

## 3. Pipeline de Coordenadas y Renderizado GPU

Para mantener alineados al píxel los nodos HTML y los paths SVG incluso con coordenadas negativas y niveles arbitrarios de zoom:

- `<n-flow>` aplica un único `transform: translate3d(x, y, 0) scale(zoom)` con `transform-origin: 0 0` al contenedor `.nf-viewport`.
- Dentro de `.nf-viewport` coexisten:
  1. Un `<svg width="1" height="1" style="overflow: visible">` donde cada `<path>` usa coordenadas puras del grafo (flow space).
  2. La capa HTML `.nf-edge-labels` posicionada en `(labelX, labelY)` calculado matemáticamente por cada algoritmo de path.
  3. La capa HTML `.nf-nodes-layer` donde cada nodo se posiciona con `translate3d(node.x, node.y, 0)`.
- Los handles miden su posición relativa al nodo dividiendo el delta de `getBoundingClientRect()` entre `viewport().zoom`, logrando coordenadas exactas en espacio de flujo sin importar el zoom activo.

---

## 4. Motor de Imantación Magnética

```mermaid
sequenceDiagram
    participant U as Usuario
    participant H as NFlowHandleComponent
    participant S as NFlowStore
    participant M as findNearestMagneticHandle

    U->>H: pointerdown (captura puntero)
    H->>S: startConnection(nodeId, handleId, type, position)
    loop pointermove
        H->>S: updateConnection(screenToFlowPosition(client))
        S->>M: Evalúa handles dentro de connectionRadius
        alt Handle compatible cercano
            M-->>S: SnapTarget { point, valid, connection }
            Note over S: La Connection Line se imanta al centro exacto del puerto
        else Ningún handle en radio
            M-->>S: null (línea libre siguiendo cursor)
        end
    end
    U->>H: pointerup
    H->>S: completeConnection()
```

---

## 5. Animación de Conectores

Cada edge soporta 4 modos mediante `animation`:
- `'none'`: trazo sólido estático.
- `'dash'`: flujo de guiones animado con CSS `@keyframes` (`stroke-dashoffset`).
- `'pulse'`: partícula luminosa SVG recorriendo exactamente el atributo `d` del `<path>` con `<animateMotion>`.
- `'both'`: combina trazo punteado en movimiento + partícula luminosa.

Todas las animaciones respetan automáticamente `@media (prefers-reduced-motion: reduce)`.
