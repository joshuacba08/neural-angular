# Neural Flow — Roadmap `v0.0.1` → `v1.0.0`

Este roadmap define la evolución progresiva de `@neuralangular/angular-flow` desde el MVP fundacional (**v0.0.1**) hasta una plataforma de edición y ejecución visual de nivel producción (**v1.0.0**) con ergonomía 100% Angular.

---

## Progreso General

```mermaid
flowchart LR
    V001["v0.0.1\nMVP Fundacional\n(Completado)"]
    V010["v0.1.0\nPro Editing\nEssentials"]
    V020["v0.2.0\nHierarchy &\nAuto-Layout"]
    V030["v0.3.0\nHigh-Scale\n5k+ Nodes"]
    V040["v0.4.0\nExecution &\nAI-Native"]
    V050["v0.5.0\nCollab, A11y &\nBlueprint UX"]
    V100["v1.0.0\nProduction\nEcosystem"]

    V001 --> V010 --> V020 --> V030 --> V040 --> V050 --> V100
```

---

## v0.0.1 — MVP Fundacional *(Completado)*

Base arquitectónica zero-dependency y editor funcional listo para pruebas reales:
- [x] Entry point puro `@neuralangular/angular-flow/core` (coordenadas, zoom hacia cursor, bounds, snap-to-grid, paths SVG, imantación, helpers de grafo).
- [x] `<n-flow>` con Signals, `[(nodes)]` / `[(edges)]`, Pan & Zoom fluido, Marquee box selection y atajos de teclado.
- [x] Nodos custom vía `nodeTypes` (`injectNFlowNode()`) y `ng-template[nFlowNodeTemplate]`.
- [x] `<n-flow-handle>` múltiple por nodo con medición automática por `ResizeObserver`, imantación magnética (`connectionRadius`) y validación (`isValidConnection`).
- [x] Paths SVG: `bezier`, `simplebezier`, `smoothstep`, `step`, `straight` + flechas `arrow`/`arrowclosed` + etiquetas HTML.
- [x] Animación de conectores: `dash`, `pulse` (`<animateMotion>`), `both` con soporte `prefers-reduced-motion`.
- [x] Plugins incluidos: `<n-flow-background>`, `<n-flow-controls>`, `<n-flow-minimap>`, `<n-flow-panel>`.
- [x] Demo interactivo en `apps/playground` con nodos custom construidos con `@neural/angular-ui`.
- [x] Suite de tests unitarios + SSR smoke + auditoría SSR.

---

## v0.1.0 — Advanced Editing, Auto-Layout & Typed Ports *(Completado)*

- [x] **Undo / Redo Command Stack**: Historial transaccional (`Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y`) con agrupación automática de drags/resizes y botones en `<n-flow-controls>`.
- [x] **Copy / Paste / Duplicate Subgraphs**: Copiar/pegar/duplicar subgrafos preservando edges internos (`Ctrl+C`, `Ctrl+V`, `Ctrl+D`, `cloneSubgraph`).
- [x] **Magnetic Helper & Alignment Guidelines**: Guías de alineación magnética nodo-a-nodo (`resolveHelperLines`) con snapping automático.
- [x] **Edge Reconnection**: Arrastrar los extremos de un edge existente para reconectarlo magnéticamente a otro puerto.
- [x] **`<n-flow-node-resizer>`**: 8 handles de redimensionamiento con `minWidth`/`maxWidth`, `keepAspectRatio` y `snapToGrid`.
- [x] **`<n-flow-node-toolbar>`**: Barra flotante contextual posicionada automáticamente alrededor de nodos seleccionados.
- [x] **Zero-Dep Layered DAG Auto-Layout**: Motor `layoutWorkflowGraph` integrado en `/core` (`LR`/`RL`/`TB`/`BT`) sin dependencias externas.
- [x] **Typed Ports & Execution Status**: `[portType]` con validación semántica automática + estado de ejecución nativo (`idle | queued | running | success | error`).

---

## v0.2.0 — Subflows, Smart A* Routing, Waypoints & Drop-to-Add *(Completado)*

- [x] **Subflows & Collapsible Groups**: Nodos padre/hijo (`parentId`, `extent: 'parent'`, `expandParent`), componente `<n-flow-group-node>`, `groupSelectedNodes` / `ungroupNode`, y colapso con re-enrutado automático de edges externos al grupo.
- [x] **Obstacle-Avoiding Smart Routing (`type: 'smart'`)**: Router ortogonal A* zero-dependency sobre rejilla Hanan (`getSmartPath`) en `/core` que esquiva automáticamente los nodos intermedios.
- [x] **Editable Edge Waypoints**: Doble clic o botón `+` para añadir, arrastrar y eliminar puntos intermedios en cualquier edge (`getWaypointPath`, `addEdgeWaypoint`, `moveEdgeWaypoint`, `removeEdgeWaypoint`).
- [x] **Proximity Auto-Connect**: Vista previa fantasma al acercar un nodo a otro compatible y conexión automática al soltar (`findProximityConnection`).
- [x] **Drop-to-Add Node Event (`(connectDropOnPane)`)**: Soltar un cable en el vacío dispara el evento con coordenadas exactas para abrir un menú contextual e insertar/conectar un nodo en un solo gesto.

---

## v0.3.0 — High-Scale Performance Engine (5,000+ Nodos)

- [ ] **Spatial Index (Quadtree / R-Tree) en `core/`**: Consultas de imantación magnética, marquee selection y viewport culling en $O(\log n)$.
- [ ] **Viewport Virtualization / Culling**: Renderizado selectivo (`onlyRenderVisibleElements`) con margen overscan configurable.
- [ ] **Level of Detail (LOD) automático**: Simplificación automática de nodos complejos a representaciones ligeras al alejar el zoom por debajo de un umbral configurable.
- [ ] **Hybrid Canvas/WebGL Edge Renderer opcional**: Modo de alto rendimiento para visualizar miles de edges simultáneamente a 60fps constantes.

---

## v0.4.0 — Workflow Execution & AI-Native

Características pensadas para agentes de IA, ETL y plataformas no-code/low-code:
- [ ] **Typed Ports & Schema Compatibility**: Puertos con tipo semántico (`trigger`, `string`, `json`, `vector`, `stream`, tipos custom), codificación por color automática y validación de compatibilidad de esquemas en tiempo real durante la imantación.
- [ ] **Live Execution & Telemetry Overlay**:
  - Estado nativo de corrida por nodo (`idle | queued | running | success | error | skipped`).
  - Animación de flujo dirigida por datos reales (pulso al emitirse un evento por un edge).
  - Inspector de payload/latencia/tokens directamente sobre nodos y conectores.
- [ ] **Time-Travel Execution Replay**: Barra de reproducción para revisar paso a paso cómo se ejecutó un workflow y qué datos circularon por cada conector.
- [ ] **Visual Graph Diff**: Comparación visual entre dos snapshots de workflow resaltando nodos y conexiones añadidos, eliminados y modificados.

---

## v0.5.0 — Collaboration, Blueprint UX & Accessibility

- [ ] **Drop-to-Add Node Menu**: Soltar un cable en el espacio vacío abre un menú contextual/command palette para insertar y conectar un nodo compatible en un solo gesto.
- [ ] **Multiplayer & CRDT Adapters**: Cursores remotos, selección por usuario y adaptadores agnósticos para Yjs / Liveblocks / WebSockets.
- [ ] **Accesibilidad completa WCAG 2.2 AA**: Navegación completa entre nodos, puertos y edges por teclado + anuncios ARIA live para lectores de pantalla.
- [ ] **Exportación nativa**: PNG de alta resolución, SVG standalone, JSON Schema y exportación bidireccional a diagramas Mermaid.

---

## v1.0.0 — Production Ecosystem Release

- [ ] API pública congelada bajo SemVer estricto y matriz de compatibilidad.
- [ ] Angular Schematics (`ng add @neuralangular/angular-flow` y generadores de nodos custom).
- [ ] Integración opcional con `@neuralangular/angular-ssr` para renderizado estático SSR de diagramas con hidratación incremental.
- [ ] Suite completa E2E en Playwright + benchmarks públicos de rendimiento (100 / 1,000 / 5,000 nodos).
- [ ] Documentación interactiva y galería de recetas en `apps/site`.
