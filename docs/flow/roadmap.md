# Neural Flow — Roadmap `v0.0.1` → `v1.0.0`

Este roadmap define la evolución progresiva de `@neuralangular/angular-flow` desde el MVP fundacional (**v0.0.1**) hasta una plataforma de edición y ejecución visual de nivel producción (**v1.0.0**) con ergonomía 100% Angular.

---

## Progreso General

```mermaid
flowchart TD
    V001["v0.0.1\nMVP Fundacional\n(Completado)"]
    V010["v0.1.0\nPro Editing\nEssentials"]
    V020["v0.2.0\nHierarchy &\nAuto-Layout"]
    V030["v0.3.0\nHigh-Scale\n5k+ Nodes"]
    V040["v0.4.0\nExecution &\nAI-Native"]
    V050["v0.5.0\nCollab, A11y &\nBlueprint UX"]
    V100["v1.0.0\nProduction\nEcosystem"]

    V001 --> V010 --> V020 --> V030 --> V040 --> V050
    V050 --> V060["0.6 Subflujos"] --> V065["0.6.5 Formas y contenido"]
    V065 --> V070["0.7 Integraciones"] --> V080["0.8 Código"]
    V080 --> V090["0.9 Teclado, táctil e idiomas"] --> V0100["0.10 Edición"] --> V0110["0.11 Conexiones"]
    V0110 --> V0120["0.12 Formas y paleta"] --> V0130["0.13 Organización"] --> V0140["0.14 Diseños automáticos"]
    V0140 --> V0150["0.15 Salida y guardado"] --> V0160["0.16 Modelos de datos"] --> V0170["0.17 Ramas"]
    V0170 --> V0180["0.18 Prompts"] --> V0190["0.19 Agentes"] --> V0200["0.20 Depuración"] --> V0210["0.21 Revisión"] --> V100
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

## v0.3.0 — High-Scale Performance Engine (5,000+ Nodos) *(Completado)*

- [x] **Índice espacial Quadtree en `/core`**: `NFlowQuadtree`, `buildNodeSpatialIndex` y `buildHandleSpatialIndex` ($O(\log n + k)$ para viewport culling, selección marquee e imantación magnética).
- [x] **Viewport Virtualization / Culling**: `[onlyRenderVisibleElements]="true"` con `[viewportOverscan]` configurable y pinning automático de nodos seleccionados/arrastrados y grupos padre.
- [x] **Level of Detail (LOD) automático**: `[lodEnabled]="true"` alternando automáticamente entre `full`, `simplified` y `minimal` según `viewport().zoom`.
- [x] **Hybrid HTML5 Canvas Edge Renderer**: `[canvasEdgeLayer]="true"` (`NFlowCanvasEdgeLayerComponent`) escalado por `devicePixelRatio` + señal reactiva `performanceStats()` y Stress Lab de 5,000 nodos en `apps/playground`.

---

## v0.4.0 — Workflow Execution & AI-Native *(Completado)*

Características pensadas para agentes de IA, ETL y plataformas no-code/low-code:
- [x] **Typed Ports & Schema Compatibility**: Puertos con tipo semántico (`trigger`, `string`, `json`, `vector`, `stream`, tipos custom) y validación de compatibilidad en tiempo real durante la imantación.
- [x] **Live Execution & Telemetry Overlay**:
  - Estado nativo de corrida por nodo (`idle | queued | running | success | error | skipped`) con pills flotantes de latencia y tokens.
  - Animación de flujo dirigida por datos reales (pulso + dash automático cuando circula un payload por un edge).
  - **`<n-flow-payload-inspector>`**: Inspector de JSON input/output, bytes, latencia, tokens, costo y errores al hacer clic en cualquier nodo o chip de payload `{}` en un edge.
- [x] **Time-Travel Execution Replay (`<n-flow-execution-bar>`)**: Reconstrucción determinista paso a paso (`reconstructExecutionStateAt`) con barra Play/Pause, Step Back/Forward, scrubber y métricas agregadas (`summarizeExecutionState`).
- [x] **Visual Graph Diff (`diffWorkflowGraphs`)**: Comparación visual entre dos snapshots resaltando nodos y conexiones añadidos (`+ Added`), eliminados (`- Removed`) y modificados (`~ Modified`).

---

## v0.5.0 — Collaboration, Blueprint UX, Export & Accessibility *(Completado)*

- [x] **Built-in Quick-Add Command Palette (`<n-flow-quick-add>`)**: Búsqueda difusa, navegación por teclado (`↑↓`/`Enter`/`Esc`), atajo `Ctrl+K`/`/` y apertura automática al soltar un cable en el vacío (Drop-to-Add).
- [x] **Multiplayer & Collab Adapters (`<n-flow-presence-layer>`)**: Contrato `NFlowCollabAdapter` agnóstico al transporte, reducer determinista `applyCollabOperation`, `createBroadcastChannelAdapter` (multi-pestaña instantáneo), `createInMemoryCollabBus`, cursores remotos y badges de selección remota por nodo.
- [x] **Accesibilidad completa WCAG 2.2 AA**: Navegación espacial por teclado (`Tab`/`Shift+Tab`, `Alt + Flechas`, `Flechas` para mover nodos con historial Undo) y región ARIA live integrada (`role="status" aria-live="polite"`).
- [x] **Exportación nativa zero-dep**: `exportFlowToMermaid` + `importMermaidToFlow` (bidireccional con subgrafos y auto-layout), `exportFlowToSvg` standalone (SSR & browser) y `exportFlowToJsonSchema`.

---

La edición avanzada, el auto-layout, la colaboración, la exportación y las herramientas de depuración previstas forman parte de la librería gratuita con licencia MIT. La aplicación anfitriona aporta el entorno de ejecución, las credenciales y los proveedores de modelos. Los servicios externos pueden tener costos propios.

## v0.6.0 — Edición visual y subflujos reutilizables *(Completado)*

Insertar un nodo sobre una conexión (`insertNodeOnEdge`), reconectar vecinos al eliminar (`deleteNodesAndReconnect` / `Shift+Delete`) y redistribuir una rama sin mover los nodos fijados (`pinned` + `rearrangeBranch`). Convertir una selección en un subflujo reutilizable (`<n-flow-subflow-node>`) con entradas y salidas nombradas.

- [x] **Criterio de entrega:** Extraer una aprobación (`Approval Gate`), reutilizarla dos veces y deshacer la extracción en un paso (verificado en tests y ambos Playgrounds).

## v0.6.5 — Formas, avatares e imágenes en nodos *(Completado)*

Usá `type: "shape"` para editar la apariencia en el lienzo. El ejemplo **Neural Flow → Aprobación visual** del playground Angular combina la paleta con acciones proyectadas mediante `NFlowShapeNodeComponent`. La vista web del [ejemplo 7](/playground?track=neural-flow&step=6) simula la paleta y guarda el diseño mientras está abierta.

- [x] Elegir rectángulo, círculo, rombo o hexágono y cambiar forma y color desde la barra del nodo.
- [x] Combinar avatares, miniaturas, estados y acciones en plantillas Angular. Incluir texto alternativo y una vista de respaldo si falla una imagen.
- [x] Ajustar los puertos al contorno al cambiar la forma o el tamaño. Conservar los identificadores de las conexiones, los datos y el historial de deshacer y rehacer.
- [x] Representar la forma y el color en el minimapa y en la exportación SVG.
- [x] **Prueba en el playground.** Crear una aprobación con el avatar del responsable, una miniatura del documento y una decisión con dos salidas. Pasar de rectángulo a rombo, redimensionar, deshacer y rehacer. Guardar y volver a abrir el flujo para verificar que mantiene la apariencia, los datos y ambas ramas.

## v0.7.0 — Disparadores e integraciones *(Completado)*

Iniciar por horario, webhook o evento (`<n-flow-trigger-node>`). Mapear campos entre APIs HTTP (`evaluateFieldMappings`), previsualizar datos de ejemplo redactados (`previewHttpIntegrationRequest`) y referenciar credenciales por nombre (`credentialRef`). El entorno de ejecución resuelve secretos, reintentos y deduplicación (`executeIntegrationStep`, `createInMemoryDeduplicationStore`, `runTriggerIntegrationFlow`).

- [x] **Criterio de entrega:** Recibir dos veces el mismo pedido y crear un único registro en el CRM (verificado en tests y ambos Playgrounds).

## v0.8.0 — Nodos de código ejecutable *(Completado)*

Asociar a cada nodo un módulo JavaScript o TypeScript versionado (`<n-flow-code-node>`, `createCodeModuleRegistry`) con entradas, salidas y pruebas tipadas (`validateCodePayloadAgainstSchema`, `runCodeModuleTests`). Ejecutarlo con datos de prueba o dentro del flujo mediante un ejecutor aislado provisto por la aplicación (`NFlowCodeRunner` / `createGuardedCodeRunner`) que limita tiempo, memoria y acceso a red.

- [x] **Criterio de entrega:** Probar un cálculo de precios con pedidos de ejemplo, fijar la versión del módulo (`pinCodeModuleVersion`) y reutilizarlo en otro flujo (verificado en tests y ambos Playgrounds).

## v0.9.0 — Teclado, táctil e idiomas *(Completado)*

Conectar nodos (`C`), recorrer conexiones (`E`), entrar en los controles de un nodo (`Enter`) y redimensionarlo con el teclado. Ampliar con dos dedos, mover el lienzo con la rueda (`panOnScroll`) o al llegar al borde (`autoPan`), y mover una conexión a otro nodo. Traducir los textos y anuncios con `provideNFlowMessages()`.

- [x] **Criterio de entrega:** Conectar y redimensionar nodos solo con el teclado, y usar el editor con textos en español (verificado en las pruebas de navegador).

> En npm, las versiones 0.10 a 0.16 salen juntas como 0.16.0.

## v0.10.0 — Edición y comandos *(Completado)*

Menú contextual (`<n-flow-context-menu>`), comandos con atajos configurables (`[commands]`), alinear, distribuir y ordenar, portapapeles del sistema, conexiones en el área de selección y permiso de borrado (`deletable`). Corrige la copia, el borrado y la desagrupación de grupos anidados, las curvas con puntos intermedios y la exportación a SVG.

- [x] **Criterio de entrega:** Ordenar un diagrama y copiarlo a otro lienzo solo con el teclado (verificado en las pruebas de navegador).

## v0.11.0 — Conexiones *(Completado)*

Mover tramos y puntos con el ratón, el dedo o el teclado. Diez extremos y cinco trazos, etiquetas en los extremos, posición de la etiqueta y edición en su sitio. Tronco común para organigramas (`type: 'tree'`), límites por puerto (`maxConnections`), ciclos (`[allowCycles]`) y aprobación asíncrona (`[approveConnection]`). Un cambio solo recalcula las rutas afectadas.

- [x] **Criterio de entrega:** Limitar un puerto y mover un tramo con las flechas (verificado en las pruebas de navegador).

## v0.12.0 — Formas y paleta *(Completado)*

Dieciséis formas y símbolos propios en SVG (`[shapes]`), relleno y trazos, y puertos en cualquier lado. Paleta (`<n-flow-palette>`) con arrastre, clic, teclado y dibujo en el lienzo. Panel (`<n-flow-properties>`) para los datos, el aspecto, la posición y el tamaño de la selección. Un grafo de 5000 nodos con `[onlyRenderVisibleElements]` abre en unos 0,3 s, cuando antes tardaba 6.

- [x] **Criterio de entrega:** Arrastrar una forma desde la paleta y cambiar su color en el panel (verificado en las pruebas de navegador).

## v0.13.0 — Organización *(Completado)*

Carriles y fases que conservan sus nodos (`type: 'lanes'`), capas para mostrar, ocultar, bloquear y ordenar (`<n-flow-layers>`), búsqueda con Ctrl o Cmd + F (`<n-flow-search>`) y el diagrama como lista accesible (`<n-flow-outline>`).

- [x] **Criterio de entrega:** Llevar un nodo a otro carril, bloquear una capa y encontrar un nodo solo con el teclado (verificado en las pruebas de navegador).

## v0.14.0 — Diseños automáticos *(Completado)*

Árbol, mapa mental, radial, fuerzas, rejilla y línea de tiempo en `@neuralangular/angular-flow/layouts`, también dentro de un grupo, cancelables y ejecutables en un worker. Se eligen en los controles y en el menú (`[layouts]`), y una conexión puede salir del lado más cercano (`floating`).

- [x] **Criterio de entrega:** Convertir un esquema de texto en un mapa mental (ejemplo `mind-map` del sitio).

## v0.15.0 — Salida y guardado *(Completado)*

Imágenes PNG, JPEG y SVG fieles a los nodos e impresión en varias hojas con vista previa, en `@neuralangular/angular-flow/export`. El JSON guardado lleva versión, y `load()` dice qué está mal en un archivo o abre lo que está bien.

- [x] **Criterio de entrega:** Imprimir un proceso grande en cuatro hojas (ejemplo `print` del sitio, verificado con un PDF de Chromium).

## v0.16.0 — Modelos de datos *(Completado)*

Tablas y clases UML con un puerto por campo (`record`, `changeRecord()`), que se editan en el lienzo, relaciones con sus extremos (`N_FLOW_RELATIONS`) y 22 símbolos BPMN como dibujos, en `@neuralangular/angular-flow/notations`.

- [x] **Criterio de entrega:** Conectar una clave foránea con el campo al que apunta, también con el teclado (verificado en las pruebas de navegador).

## v0.17.0 — Bifurcaciones, paralelismo y recuperación *(Planificado)*

Encaminar resultados tipados con if/else y switch. Abrir ramas paralelas y reunir todos los resultados o tomar el primer éxito. Limitar iteraciones y definir rutas de recuperación.

- [ ] **Criterio de entrega:** Consultar stock y pago en paralelo, reintentar solo la consulta fallida y despachar cuando ambas aprueben.

## v0.18.0 — Versiones y evaluación de prompts *(Planificado)*

Vincular variables tipadas a plantillas y comparar modelos y prompts con el mismo conjunto de datos. Medir calidad, latencia, tokens y costo por rama. La aplicación elige el proveedor.

- [ ] **Criterio de entrega:** Comparar dos clasificadores y detectar que el prompt más barato omite tickets urgentes.

## v0.19.0 — Agentes, herramientas y aprobación humana *(Planificado)*

Definir roles, herramientas permitidas, memoria y delegación entre agentes. Descubrir herramientas vía MCP, limitar pasos y gasto, y pausar las acciones externas para revisión.

- [ ] **Criterio de entrega:** Un agente propone un reembolso, muestra los argumentos de la herramienta y continúa tras la aprobación humana.

## v0.20.0 — Depuración y ejecuciones reproducibles *(Planificado)*

Agregar puntos de interrupción, inspeccionar entradas con datos sensibles ocultos y repetir una rama desde un punto de control con respuestas grabadas. Comparar código, prompts y resultados entre ejecuciones.

- [ ] **Criterio de entrega:** Reproducir un pedido fallido sin volver a cobrar ni invocar la API real.

## v0.21.0 — Revisión en equipo e historial de versiones *(Planificado)*

Comentar nodos y ejecuciones, comparar cambios de código y conexiones, y resolver conflictos. Guardar una versión del flujo con módulos, prompts y conectores fijados.

- [ ] **Criterio de entrega:** Restaurar una versión anterior y verificarla con eventos grabados antes de promoverla.

## v1.0.0 — Production Ecosystem Release

- [ ] Formato de grafo estable con pruebas de migración y una receta completa que combine código, bifurcaciones, un agente y aprobación humana.

- [ ] API pública congelada bajo SemVer estricto y matriz de compatibilidad.
- [ ] Angular Schematics (`ng add @neuralangular/angular-flow` y generadores de nodos custom).
- [ ] Integración opcional con `@neuralangular/angular-ssr` para renderizado estático SSR de diagramas con hidratación incremental.
- [ ] Suite completa E2E en Playwright + benchmarks públicos de rendimiento (100 / 1,000 / 5,000 nodos).
- [ ] Documentación interactiva y galería de recetas en `apps/site`.
