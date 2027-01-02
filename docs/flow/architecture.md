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

### Diseños automáticos

Un diseño (`NFlowLayout`) es una función pura: recibe nodos con tamaño y conexiones y devuelve una esquina por nodo, o una promesa. Están en `layouts/`, una entrada aparte que solo importa tipos y funciones de `core`, así que sirve en un worker y no pesa a quien no la usa. El diseño por niveles está en `core` porque es el de `autoLayout()` por defecto.

`NFlowStore.autoLayout()` hace lo que es común a todos: junta las conexiones de lo que hay dentro de cada grupo, coloca el dibujo alrededor de los nodos fijos, ajusta el grupo a su contenido y lo guarda como un solo paso. Un diseño síncrono se aplica sin esperar. Uno que devuelve una promesa se cancela con `cancelLayout()`, Escape, deshacer, un arrastre u otro diseño.

`createWorkerLayout()` abre un worker por ejecución y lo cierra al terminar o al cancelar. Solo le manda ids, posiciones, tamaños y el campo de `timeKey`, porque `data` puede tener funciones.

### Imágenes e impresión

`export/` es otra entrada aparte, y solo usa la API pública. `drawForExport()` del store dibuja todo un momento (sin selección, sin virtualizar y con las conexiones en SVG) y entrega el elemento del lienzo:

1. `copyCanvas()` clona el contenido fuera de la vista, dentro de `<n-flow>` para que conserve sus estilos, y pasa a los atributos lo que la gente ha escrito. El lienzo vuelve enseguida a su estado. Los nodos visibles que no se exportan siguen montados, porque perderían lo escrito.
2. `StyleWriter` escribe el estilo calculado de cada elemento comparado con el del navegador, y junta los iguales en una clase. Trabaja en partes cortas.
3. `Resources` convierte en `data:` las imágenes y las fuentes que se usan. Un SVG usado como imagen no puede cargar nada.
4. El resultado es un `<foreignObject>` en un SVG. PNG y JPEG salen de dibujarlo en un canvas.

Safari no estira el HTML de un SVG, así que la escala va en el CSS del contenido y no en el `viewBox`. Además descoloca las sombras si hay un `transform`, y por eso ahí se usa `zoom`. Firefox no dibuja ahí las casillas del sistema, y por eso se sustituyen por formas.

`getPrintLayout()` (en `core`) reparte el dibujo en hojas. La impresión pone el mismo SVG en cada hoja de un `iframe`, desplazado y recortado, así que el papel tiene texto y trazos, no píxeles.

### Formato guardado

`toObject()` escribe `version` (`N_FLOW_FORMAT_VERSION`), y `parseFlow()` comprueba cada campo. Al añadir un campo a `NFlowNode` o `NFlowEdge`, añadilo también a las tablas de `saved-flow.ts`. La versión solo sube si un Flow anterior no podría leer el archivo.

### Estado del store

`NFlowStore` sigue el patrón de [Gestión de Estado](../architecture/state.md):

- Se registra en `providers` de `<n-flow>`, así que cada lienzo tiene su propio store.
- El estado vive en signals privados (`nodesState`, `minZoomState`…). El store los cambia solo dentro de sus acciones: `setNodes`, `setViewport`, `configure`, `undo`, etc.
- `<n-flow>` copia sus inputs al store con un `effect` que llama a `configure()`, y sus eventos de puntero usan acciones internas (`setPanning`, `setSelectionBox`, `setContainerBounds`). Los hijos (`edge-layer`, `handle`…) tampoco escriben signals: llaman acciones.
- Los nombres públicos (`store.nodes`, `store.snapToGrid`…) son `Signal<T>` de solo lectura (`state.asReadonly()`). Desde fuera, el estado solo cambia con las acciones del store.

### Comandos

Las teclas, el menú contextual y `runCommand()` ejecutan los mismos comandos (`src/commands/commands.ts`). `store.commands()` une los del flujo con los cambios de `[commands]`, y cada comando decide con `enabled` si puede ejecutarse. Para añadir una acción, crea un comando en lugar de una tecla en `<n-flow>`.

Copiar, cortar y pegar usan los eventos `copy`, `cut` y `paste` del navegador, que no piden permiso. Se escuchan en el documento porque Firefox los envía a `body`. Desde el menú o el código se usa `navigator.clipboard`.

Un arrastre empieza con `startGesture()` y termina con `endGesture()`. `cancelGesture()` devuelve el grafo y el historial a como estaban.

---

## 3. Pipeline de Coordenadas y Renderizado GPU

Para mantener alineados al píxel los nodos HTML y los paths SVG incluso con coordenadas negativas y niveles arbitrarios de zoom:

- `<n-flow>` aplica un único `transform: translate3d(x, y, 0) scale(zoom)` con `transform-origin: 0 0` al contenedor `.nf-viewport`.
- Dentro de `.nf-viewport` coexisten:
  1. Un `<svg width="1" height="1" style="overflow: visible">` donde cada `<path>` usa coordenadas puras del grafo (flow space).
  2. La capa HTML `.nf-edge-labels` posicionada en `(labelX, labelY)` calculado matemáticamente por cada algoritmo de path.
  3. La capa HTML `.nf-nodes-layer` donde cada nodo se posiciona con `translate3d(node.x, node.y, 0)`.
- Los handles miden su posición relativa al nodo dividiendo el delta de `getBoundingClientRect()` entre `viewport().zoom`, logrando coordenadas exactas en espacio de flujo sin importar el zoom activo.

### Rutas de las conexiones

`NFlowEdgeRouter` (`store/edge-router.ts`) calcula el trazado de cada conexión y guarda el resultado. Lo repite solo si cambian la conexión, sus dos nodos o sus puertos. Una ruta `smart` depende además de los nodos que están dentro de su `area`, y una `tree`, del tronco que comparte con las que salen del mismo puerto. Las que no cambian conservan el mismo objeto, así que la plantilla tampoco las vuelve a pintar.

- Las rutas de ángulo recto con puntos intermedios salen de `getOrthogonalRoute()`. Al mover un tramo, `moveRouteSegment()` guarda un punto en medio de cada tramo interior, y la ruta sigue a los nodos.
- `getShapeGeometry()` dibuja cada forma una sola vez para el editor, el minimapa y la exportación. Los símbolos propios entran por `[shapes]`, sin un registro global, y `transformPath()` convierte cualquier trazado SVG en líneas y curvas absolutas que se pueden estirar. Los puertos salen de cortar ese contorno.
- El carril de un nodo es el que está bajo su centro. No se guarda en el nodo, así que no puede contradecir su posición. `changeLanes()` mueve los nodos con su carril, y `settleInLanes()` cambia su `parentId` al terminar un arrastre, dentro del mismo paso de deshacer.
- El tamaño de un nodo con carriles sale de `getLanesLayout()`, no de una medida del navegador. Por eso también sirve en el servidor y en la exportación.
- `getRecordLayout()` hace lo mismo con las tablas y las clases: da el tamaño del nodo y el lugar de cada fila. `getRecordAnchor()` pone ahí el extremo de una conexión, en el lado que mira al otro nodo. El identificador del puerto es el del campo, así que la conexión sigue a su campo cuando se mueve, y `changeRecord()` la borra con él. El componente está en la entrada `notations/`, y los datos (`record`) en `core`.
- Las capas ocultan nodos en `effectiveHiddenNodeIds` y conexiones antes de `NFlowEdgeRouter`. `isSelectable()` e `isMovable()` reúnen los permisos de cada elemento y el bloqueo de su capa. Los grupos y los carriles van al fondo, luego las conexiones y después los demás nodos, por capas.
- `insertItem()` es la única entrada de nodos desde un catálogo: la usan el clic, el arrastre, el teclado y el dibujo de la paleta.
- `getMarkerShape()` y `getDashArray()` definen los extremos y los trazos una sola vez para el SVG, el canvas y la exportación.
- `getConnectionIssue()` reúne los límites, los ciclos e `isValidConnection`. Todos los caminos que crean o cambian una conexión pasan por ahí y luego por `approveConnection`. Mientras se espera la respuesta, la conexión está en `pendingConnections()`, cuenta para el límite del puerto y se descarta si desaparece uno de sus nodos.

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
