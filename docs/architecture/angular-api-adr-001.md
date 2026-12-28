# ADR-001 · Contratos de API y cliente Angular

**Decisión adoptada para I1** · 27 de diciembre de 2026 · [HU-API-001](../scrum/EP-API.md#hu-api-001) · [Prueba reproducible](../../fixtures/api-architecture/check.mjs) · [Implementación de 002](#implementacion-002) · [Implementación de 003](#implementacion-003) · [Implementación de 004](#implementacion-004) · [Aplicación en 005](#implementacion-005) · [Implementación de 006](#implementacion-006) · [Implementación de 007](#implementacion-007) · [Implementación de 008](#implementacion-008) · [Implementación de 009](#implementacion-009) · [Implementación de 010](#implementacion-010) · [Implementación de 011](#implementacion-011) · [Implementación de 012](#implementacion-012) · [Implementación de 013](#implementacion-013) · [Decisión de 014](#implementacion-014) · [Evaluación de publicación](angular-api-release-evaluation.md)

**Decisión en una frase.** El contrato será TypeScript independiente de Angular, con validación síncrona mediante Standard Schema V1. La aplicación elegirá el validador. El ejemplo usará Zod Mini. El cliente de lectura delegará en `httpResource` y el servidor reutilizará el adaptador de Neural SSR.

Esta decisión fija el diseño de la primera entrega. La prueba inicial usó el experimento privado `@probe/product`. [HU-API-002](../scrum/EP-API.md#hu-api-002) implementa la [entrada universal](../../packages/api/README.md) como paquete privado y [HU-API-003](../scrum/EP-API.md#hu-api-003) añade la entrada `/server`. [HU-API-004](../scrum/EP-API.md#hu-api-004) añade `/angular` y [HU-API-008](../scrum/EP-API.md#hu-api-008), `/testing`.

## 1. Problema y criterio de decisión

El [servidor actual](../../examples/angular-ssr/src/server.ts) registra rutas Express y una ruta Neural. El [manejador SSR](../../packages/ssr/server/api-route.ts) ya valida métodos y cuerpos, limita la lectura, permite configurar cuotas y devuelve errores estructurados. Sin embargo, ni la URL ni la estructura del JSON de éxito viajan con el tipo del manejador hasta el componente. Un cambio de `price: number` a texto puede seguir compilando en un cliente que declara su propio tipo.

Probamos si una misma definición puede consumirse desde Node y desde una plantilla Angular estricta, detectar datos incorrectos, mantener la cancelación y dejar Express fuera del navegador. Medimos el coste frente al mismo componente sin validación. Al decidir, priorizamos compatibilidad incremental, aislamiento de dependencias y diagnósticos reproducibles.

## 2. Paquete y dependencias

Usar un paquete `@neuralangular/angular-api` con entradas independientes y exportaciones explícitas. La ruta principal es universal para que en 002 se pueda importar un contrato desde Node sin inicializar Angular.

| Entrada prevista | Desde | Puede importar | Queda fuera |
| --- | --- | --- | --- |
| Raíz · `defineEndpoint`, tipos, construcción de URL y análisis de valores | 002 | TypeScript, API Web estándar y tipos de `@standard-schema/spec` | Angular, Node, Express, SSR, Zod concreto, variables de entorno |
| `/server` · `defineHandler`, `mountApi` | 003 | Raíz, `@neuralangular/angular-ssr/server` y tipos del adaptador | Cliente Angular, UI, arranque de Angular |
| `/angular` · `apiResource` y cliente HTTP | 004 | Raíz, Angular Core y Common HTTP, RxJS donde proceda | `/server`, Express, credenciales y registro ejecutable |
| `/testing` · aserciones y dobles | 008 | Raíz y utilidades explícitas de prueba | Importación transitiva por código de producción |

- Producir ESM y declaraciones TypeScript con mapas de exportación. Usar `@standard-schema/spec` como dependencia de tipos resoluble por el consumidor de los `.d.ts`. Evitar exportar tipos que apunten a rutas internas de pnpm. La prueba necesitó declarar explícitamente `express.Express` para evitar el diagnóstico TS2883.
- Las dependencias de marcos específicos se declaran como pares opcionales del paquete, con requisitos documentados por entrada. La aplicación instala el validador que usa. La raíz no reexporta entradas secundarias. El paquete SSR y UI siguen sin depender de la API. Una integración SSR posterior debe vivir en un adaptador que consuma ambos.
- El contrato compartido es código apto para distribución pública. No importar clientes de base de datos, configuración de entorno, manejadores ni datos de prueba desde él. El registro ejecutable se queda en servidor. Un catálogo serializable posterior solo incluirá datos permitidos.
- El registro inicial es manual. `mountApi` agrupará contratos por plantilla, despachará por método y se colocará antes de `express.json()` y del fallback Angular. La implementación de políticas HTTP pertenece a [Neural SSR](../../packages/ssr/server/node.ts). Express se usa en esta historia como referencia independiente para comparar posteriormente.

**Alternativas.** Una raíz que también reexporte Angular reduce un import, pero obliga al consumidor de Node a resolver más dependencias y a confiar en la eliminación de código. Tres paquetes npm independientes aíslan todavía más los pares a cambio de tres ciclos de publicación y compatibilidad. Ampliar directamente el paquete SSR acoplaría el cliente CSR a la instalación de SSR. Revisar la separación en 008 si la instalación de la raíz exige pares que no usa.

**Cómo revertir.** Antes de publicar, mover el cliente o el servidor a un paquete separado conservando las definiciones de operaciones. Después de publicar, mantener entradas de transición, documentar obsolescencias y seguir la [política de compatibilidad](ssr-versioning-policy.md). El servidor puede volver a montar la ruta Express manteniendo método, URL y JSON.

## 3. Contrato que recibe HU-API-002

El ejemplo de [diseño en Scrum](../scrum/EP-API.md#contrato) representa la experiencia prevista. [La prueba de producto](../../fixtures/api-architecture/probe/contracts.ts) usa un objeto literal, suficiente para probar los tipos sin adelantar la implementación de `defineEndpoint`.

| Parte | Decisión comprobable |
| --- | --- |
| Identidad | ID estable `products.get`, método `GET`, ruta `/api/products/:id`. El ID sirve para diagnóstico y catálogo. La URL procede de `path`. La identidad de despacho es método más plantilla |
| Plantilla mínima | Ruta relativa al origen iniciada por una sola barra. Segmentos estáticos o `:nombre` completos y únicos. Rechazar esquema, autoridad, barra inversa, query o fragmento incrustados, segmentos vacíos, `.`, `..`, comodines y parámetros opcionales en la plantilla |
| Parámetros | Las claves requeridas de la entrada del esquema coinciden exactamente con los nombres de la plantilla. Para la demo, `id` es texto no vacío. Pasar valores sin codificar. Codificar una vez por segmento. Ejemplos de 002 para `a/b`, `a b` y `%2F` son `a%2Fb`, `a%20b` y `%252F`. Rechazar segmentos de navegación incluso si llegan como valor |
| Consulta | Definirla fuera de la plantilla. Texto o lista de textos. Omitir `undefined`, conservar cadena vacía, repetir la clave por cada elemento en orden y omitir listas vacías. Ordenar claves para producir URLs estables. Rechazar claves no declaradas y repeticiones de escalares. Especificar en 002 la cardinalidad mediante metadatos explícitos cuando el esquema opaco no permita inferirla en ejecución |
| Cuerpo | Prohibido en GET y HEAD, incluido el caso de tipos negativos. En la escritura de 006 se declara un esquema JSON explícito y se aplican los límites del servidor antes de validar |
| Éxito | `200` con objeto estricto `{ id: string, name: string, price: number }`. Precio finito y no negativo. La fuente de ejemplo devuelve `{"id":"42","name":"Notebook","price":12.5}`. No convertir texto numérico implícitamente |
| Error | Estado HTTP y cuerpo `{ error: { code, message }, requestId }` compatibles con [la respuesta actual](../../packages/ssr/server/api-route.ts). El identificador lo asigna el servidor. El cliente conserva estado y código por separado |

### Tipos, transformaciones y campos adicionales

Adoptar [Standard Schema V1](https://standardschema.dev/) mediante `import type`. La interfaz expone entrada, salida y un método de validación que puede ser síncrono o asíncrono. Acotamos I1 a esquemas síncronos porque `httpResource.parse` y el analizador actual del servidor esperan resultados inmediatos. Si un validador devuelve una promesa, emitir un error de configuración `async_schema_unsupported`. No interpretar una promesa como dato válido. Las comprobaciones de negocio asíncronas pertenecen al manejador.

| Frontera | Tipo que se utiliza | Ejemplo |
| --- | --- | --- |
| Llamador → URL o cuerpo | `StandardSchemaV1.InferInput<S>` | Una cantidad enviada como texto `"4"` |
| Entrada desconocida → manejador | `InferOutput<S>` después de validar | Una transformación explícita entrega el número `4`. En la demo `id` permanece texto |
| Manejador → JSON | Forma pública de respuesta, serializable y sin transformaciones de salida en I1 | El manejador prepara un DTO público. El servidor valida antes de enviarlo |
| JSON recibido → componente | `unknown` hasta validar. Después `InferOutput<S>` | Un `200` con `price: "12.50"` no se convierte en éxito |

La transformación de entrada se aplica en el servidor. El cliente serializa el valor de entrada original. En respuestas exigimos que validar conserve la forma y los valores JSON, porque servidor y cliente validan el mismo documento. Rechazar tipos de entrada y salida incompatibles en la definición y probar que los validadores no normalicen silenciosamente campos al validar una respuesta. La equivalencia de tipos por sí sola no garantiza ese comportamiento.

**Campos extra.** El contrato de producto usa `strictObject` para rechazar claves desconocidas en parámetros y respuesta. Un dato interno como `internal` produce un fallo de salida y no se envía. Exigir el mismo comportamiento en esquemas del MVP y probarlo con datos adicionales en cada frontera. Standard Schema no indica por sí solo si el proveedor rechaza, conserva o elimina campos. La prueba demuestra el comportamiento del esquema concreto. Evitar prometer esa garantía para validadores arbitrarios. Para una fuente con campos privados, proyectar primero el DTO público en el manejador.

**Alternativas y reversión.** Tipos TypeScript sin validación reducen bytes pero aceptan JSON incompatible. Usar únicamente Zod simplifica el acceso a esquemas y aumenta el acoplamiento. Un validador propio permite controlar el peso y añade mantenimiento de inferencia, errores y composición. La interfaz estructural permite sustituir Zod Mini por otro proveedor que supere los mismos casos. Si se necesitan validadores asíncronos, introducir una ruta de lectura asíncrona separada antes de ampliar este contrato.

### Errores observables

| Caso | Resultado previsto | Evidencia en 001 |
| --- | --- | --- |
| Parámetro con forma incorrecta | `400 invalid_params` antes de consultar al proveedor | El esquema rechaza un ID vacío. Una URL sin segmento puede no coincidir con Express. La integración HTTP completa pertenece a 003 |
| Producto inexistente | `404 product_not_found`, mensaje público `Product not found.` | Petición real y estado de error en Angular |
| Método distinto de GET | `405 method_not_allowed`, cabecera `Allow: GET` | POST real |
| Datos del proveedor incompatibles o con campos internos | `500 internal_error`, mensaje `Something went wrong.` y requestId, sin carga ni traza | Se comprueba el cuerpo completo para dos casos |
| Un servicio ajeno devuelve `200` inválido | Error local de contrato, diferenciado de error HTTP y de red | La prueba rechaza el dato y muestra error. El tipo de error público se completa en 004 |
| Se reemplaza una lectura pendiente | Cancelar el trabajo anterior y descartar resultados obsoletos | El servidor observa la desconexión durante `slow → 42` |

## 4. Cliente Angular y compatibilidad

Elegimos [`httpResource`](https://angular.dev/guide/http/http-resource) para lecturas reactivas. Usa el `HttpClient` configurado por la aplicación y dispone de `parse`. En la prueba, el interceptor añade una cabecera a las cinco lecturas y el servidor recibe la cancelación al cambiar el Signal. Proporcionar el cliente una vez desde la aplicación, respetar el inyector actual y no crear un cliente independiente dentro del recurso.

| Alternativa | Ventaja | Coste y decisión |
| --- | --- | --- |
| `httpResource` con constructor de URL y `parse` | Reactividad, valor, carga, error, recarga y cancelación de la lectura anterior | Elegida para GET. El análisis es síncrono y el recurso reacciona a cambios, por lo que no sirve para escrituras automáticas |
| `HttpClient` con `switchMap` y estado propio o recurso RxJS | Permite análisis asíncrono y control preciso del transporte | Exige gestionar destrucción, errores, señales y concurrencia. Alternativa si la integración SSR futura o las versiones admitidas lo requieren |
| `HttpClient` por acción explícita | Mantiene interceptores y evita escrituras por reevaluación de Signals | Elegido para las mutaciones de 006. Sin reintentos implícitos |

**Compatibilidad inicial.** Objetivo del cliente nuevo, Angular 22. La [referencia oficial](https://angular.dev/api/common/http/httpResource) sitúa la estabilidad de la API en 22.0. La prueba usa 22.3.3. No se certifica Angular 21 para este cliente ni se modifican los pares del [paquete SSR actual](../../packages/ssr/package.json). La raíz de contratos no depende de Angular. Para 008 probar el mínimo y el último parche admitidos con sus versiones compatibles de Node y TypeScript antes de anunciar la matriz.

**Reversión.** Encapsular el recurso tras `apiResource` y exponer el mínimo observable por el consumidor. Si se cambia el transporte, conservar pruebas de interceptores, cancelación, destrucción, recarga y errores antes de sustituir la implementación. La ejecución local en SSR se evaluará en 010 y no está probada aquí.

## 5. Evidencia reproducible

El [experimento aislado](../../fixtures/api-architecture) contiene una biblioteca privada y un consumidor. No modifica las dependencias del monorepo. [Su archivo de bloqueo](../../fixtures/api-architecture/pnpm-lock.yaml) fija las dos dependencias de esquemas. La entrada en [`.nxignore`](../../.nxignore) evita que Nx registre la aplicación temporal como producto del repositorio.

### Ejecución desde la raíz

Se necesitan las dependencias del workspace ya instaladas, npm, pnpm, `tar` y el Chromium correspondiente a Playwright. Si falta ese navegador, usar `pnpm exec playwright install chromium`. El ejecutor usa el Angular CLI y TypeScript del workspace. La opción `--ignoreConfig` del experimento corresponde a TS 6.

```bash
pnpm --dir fixtures/api-architecture install --ignore-workspace --frozen-lockfile --ignore-scripts
node fixtures/api-architecture/check.mjs --modules
```

Sin `--modules` se imprime solo el resumen de compilación y medidas. Con las dependencias presentes en el almacén local se puede añadir `--offline` al primer comando. El experimento crea su propio subdirectorio temporal en `fixtures/api-architecture/tmp`, limita los procesos hijos a 60 segundos por comando y cierra Express y Chromium en `finally`. Se puede repetir sin reiniciar la web de documentación.

### Qué comprueba

1. [El ejecutor](../../fixtures/api-architecture/check.mjs) compila ESM y declaraciones estrictas y crea un tarball con `npm pack`. Extrae el paquete en el `node_modules` temporal del consumidor. Node y Angular resuelven los subpaths mediante `exports`, sin alias de TypeScript ni importaciones relativas al código fuente.
2. [Las pruebas de tipos](../../fixtures/api-architecture/consumer/types.ts) consumen las declaraciones generadas. Seis diagnósticos esperados cubren cambio de clave, parámetro ausente, precio incorrecto, degradación a `any` y dos direcciones de una transformación texto → número. Si una anotación queda sin error, TypeScript falla. No hay un segundo DTO del producto.
3. [Express](../../fixtures/api-architecture/probe/server.ts) usa el contrato y [datos compartidos](../../fixtures/api-architecture/product.json). [Las pruebas HTTP y de navegador](../../fixtures/api-architecture/consumer/reference.mjs) validan éxito, ausencia, rechazo de método, precio incorrecto, campo privado y desconexión. Otra respuesta `200` deliberadamente incorrecta permite comprobar el cliente aunque el servidor normal ya filtre ese caso.
4. [El componente Angular](../../fixtures/api-architecture/consumer/main.ts) se compila con plantillas estrictas y AOT. Chromium comprueba la secuencia lectura lenta → producto → ausencia → recuperación → contrato inválido. La lectura lenta debe cancelarse en el servidor y las cinco peticiones deben llevar la cabecera del interceptor.
5. Se generan tres aplicaciones optimizadas con el mismo componente. El [control](../../fixtures/api-architecture/consumer/baseline.ts) conserva los tipos y omite la validación en ejecución. Las otras dos cambian únicamente la importación de Zod en el contrato. Se suman los bytes de JavaScript y el gzip de nivel 9 por archivo. El recuento de módulos usa entradas con `bytesInOutput > 0` de `browser-stats.json`.

### Resultados del 27 de diciembre de 2026

Entorno Windows x64, Node 26.3.0, pnpm 11.6.0 en el workspace y 11.7.0 en la prueba aislada, TypeScript 6.0.3, Angular Core/Common 22.3.3, CLI y builder 22.2.8, Express 4.22.2, Standard Schema 1.1.0, Zod 4.6.7, Playwright 1.61.1 y Chromium 149.0.7827.55. Base de trabajo `1f51410` con cambios locales.

| Variante | JS en bytes | Gzip en bytes | Módulos con código | Incremento JS | Incremento gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tipos sin validación | 141 254 | 45 755 | 67 | 0 | 0 |
| Contrato con Zod Mini | 156 435 | 50 737 | 77 | 15 181 | 4 982 |
| Contrato con Zod clásico | 232 095 | 71 948 | 85 | 90 841 | 26 193 |

El componente con Mini añade unos 4,9 KiB gzip al control. La diferencia incluye contrato, constructor de URL y validación. El primer esquema introduce código compartido que otras operaciones pueden reutilizar. No multiplicar esta cifra por el número de endpoints. Si la aplicación ya usa otro validador, medir el coste marginal antes de incluir un segundo. Los bytes pueden variar con versiones, compresión y el resto del programa.

**Módulos en el navegador.** El control incluye Angular Core, Common HTTP, Platform Browser, RxJS, tslib y la aplicación. Con Mini se incorpora `@probe/product/dist/contracts.js` y código de Zod Core y Mini. La variante clásica incorpora además código de la API clásica, conversión de esquemas y localización. El ejecutor rechaza la presencia del módulo servidor del paquete, Express, `node:crypto`, Angular SSR, `@standard-schema/spec` en tiempo de ejecución o el marcador de servidor de Neural. El listado completo se regenera con `--modules`.

### Regresiones preexistentes ejecutadas

| Comando | Resultado |
| --- | --- |
| `pnpm nx run @neural/angular-ssr:test` | Pasó la batería de SSR y del adaptador de API |
| `pnpm nx run @neural/angular-ssr:api-check` | Pasó la comprobación de exportaciones públicas actuales |
| `pnpm nx run @neural/angular-adapters:test` | Pasaron adaptadores y `neural-verify`, también al repetir sin caché de Nx |
| `pnpm nx run @neural/angular-ssr:external-check` | El consumidor externo compiló con el tarball local de SSR 0.3.0 y prerenderizó una ruta |

**Límites de la evidencia.** En el experimento, el tarball comparte las dependencias del directorio de prueba y del workspace. La instalación desde cero de la futura API se exige en 008. Solo se ejecuta en Chromium la variante Mini. El control y la clásica se compilan para comparar coste. La prueba de cambio de nombre simula el esquema renombrado. La coincidencia automática entre plantilla y claves se implementará en 002. La prueba de Express es una referencia de lectura, sin cuotas ni autenticación. No demuestra equivalencia de todas las políticas ni ejecución SSR local. El consumidor externo de la tabla ejercita el paquete SSR ya existente.

<a id="traspaso"></a>

## 6. Traspaso a HU-API-002

**Orden de trabajo.** Empezar por los casos de tipos y URLs. Implementar la entrada universal mínima para que pasen. Dejar al agente de 003 un contrato de ejemplo que pueda importar en Node y al de 004 el mismo contrato para la plantilla Angular.

| Archivos previstos | Entrega en 002 |
| --- | --- |
| `packages/api/package.json`, `project.json`, `tsconfig.json` y `tsconfig.lib.json` dentro del paquete | Paquete privado en desarrollo, salida ESM, tipos, exportación raíz y objetivos de compilación, tipos y pruebas. Documentar los comandos una vez creados |
| `packages/api/src/index.ts` y `src/lib/{endpoint,schema,url}.ts` dentro del paquete | Definición tipada, validación síncrona y codificación determinista de rutas y consultas. Sin símbolos ficticios para historias futuras |
| `packages/api/tests/` | Pruebas estrictas de tipos, errores de configuración, valores desconocidos, funciones puras y contrato consumible desde Node. Reutilizar los datos de la demostración A |
| `packages/api/README.md`, [tablero](../scrum/EP-API.md#tablero) y este ADR si cambia la decisión | API comprobada, evidencia y decisiones revisadas con motivo |
| `pnpm-lock.yaml`, `tsconfig.base.json`, configuración raíz si es necesaria | Coordinar integraciones del workspace. Mantener las dependencias del experimento aisladas |

**Criterio para abrir 003 y 004.** Las pruebas de 002 deben fallar ante una ruta con parámetros incoherentes y un precio mal tipado. Deben pasar la URL de producto, las consultas opcionales y repetidas, las pruebas de codificación, y la importación desde Node sin inicializar Angular. Mantener la referencia Express para que 005 pueda comparar requisitos equivalentes. Registrar cualquier cambio de formato que afecte a ambos consumidores antes de dividir el trabajo.

<a id="implementacion-002"></a>

## 7. Aplicación de la decisión en HU-API-002

El [paquete privado](../../packages/api/package.json) expone la raíz ESM y sus declaraciones sin alias del workspace. Las condiciones de tipos se comprueban en [el consumidor de declaraciones](../../packages/api/tests/types.ts). Los controles en ejecución están en [las pruebas de contrato](../../packages/api/tests/contract.test.mjs). El [README](../../packages/api/README.md) documenta la superficie completa y dos ejemplos que compila la prueba externa.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| `query: { schema, fields }` | Un esquema de objeto Standard Schema no revela la cardinalidad en ejecución. `fields` incluye todas las claves de entrada, también las opcionales. TypeScript comprueba `one` para texto y `many` para listas. Así una única aparición de una lista sigue llegando como lista |
| `buildUrl(endpoint, input)` y `parseRequest(endpoint, raw)` separados | El emisor valida la estructura de la URL y preserva los datos originales. El receptor recibe parámetros ya decodificados, pares de consulta y JSON ya leído. Solo él aplica las transformaciones de entrada. Una lista vacía equivale a ausencia. El esquema decide si es válida |
| Plantillas portables | Raíz `/` o segmentos estáticos ASCII no reservados y parámetros completos con identificador ASCII. Los nombres coinciden con el esquema de entrada. Se rechazan nombres repetidos, segmentos de navegación y plantillas con origen, escapes incorporados o sufijos de enrutador. Los valores dinámicos sí admiten Unicode y caracteres reservados |
| `parseResponse(endpoint, unknown)` | Compara la representación canónica anterior y posterior al validador. Preserva el orden de las listas y admite distinto orden de claves. Detecta cambios en el propio objeto, pérdida de campos y normalización silenciosa. Cuesta dos recorridos y la ordenación de las claves. No utilizar para streams ni respuestas Web |
| `ContractError.code` | La raíz emite códigos locales sin estado HTTP, datos de entrada ni detalles privados del proveedor. El adaptador decide el estado. Una validación asíncrona indica configuración incompatible |
| Dependencias | `@standard-schema/spec` es una dependencia resoluble de los tipos. Zod Mini solo se usa en desarrollo. La raíz compilada únicamente importa módulos locales. Se mantiene el nombre Nx `@neural/angular-api` y el nombre de paquete `@neuralangular/angular-api` |

### Traspaso a servidor y cliente

- **003 · Servidor.** Reutilizar [el contrato de producto](../../packages/api/tests/product.ts) y los [datos de A](../../fixtures/api-architecture/product.json). Pasar `url.searchParams` directamente y evitar convertirlo con `Object.fromEntries`, que perdería repeticiones. El adaptador anterior se ocupa de métodos, lectura acotada y políticas. Evitar ejecutar dos veces el validador de cuerpo. Aplicar `parseResponse` antes de serializar un éxito. Mapear errores de entrada a 400 y los de salida a un 500 genérico con identificador de petición. Conservar el tratamiento de errores de dominio.
- **004 · Angular.** Construir la URL con `buildUrl`, inferir la entrada de `EndpointUrlInput<typeof product>` y usar `parse: value => parseResponse(product, value)` con `httpResource`. Distinguir el fallo local de contrato de un error de transporte. La prueba de 002 ya ejercita Angular con este patrón. Falta la abstracción de cliente de 004.
- **Integración compartida.** Coordinar las futuras entradas secundarias en `packages/api/package.json`. Conservar la raíz sin reexportaciones de cliente ni servidor. Los resultados del paquete compilado y sus límites se registran en [el cierre de la historia](../scrum/EP-API.md#cierre-002).

<a id="implementacion-003"></a>

## 8. Aplicación de la decisión en HU-API-003

La entrada [`/server`](../../packages/api/src/server) delega en `defineNeuralApiRoute` y `toNeuralNodeHandler` sin modificar el paquete SSR. El [README](../../packages/api/README.md#server) documenta la superficie y las respuestas. Los casos se comprueban con [HTTP real y Fetch](../../packages/api/tests/server.test.mjs) y con [tipos de Express](../../packages/api/tests/server-types.ts).

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Registro con una expresión regular sin grupos | Express decodifica los parámetros de una plantilla de texto y responde a `%zz` con su propia página de error, que incluye la traza fuera de producción. Con la expresión regular, el contrato decodifica cada segmento y devuelve `400 invalid_params` |
| Coincidencia exacta de la URL | Se distinguen mayúsculas y la barra final no coincide. Una ruta Express por defecto acepta ambas variantes. Tenerlo en cuenta al migrar en 008 |
| Agrupación por URL, sin considerar el nombre del parámetro | `GET /products/:id` y `DELETE /products/:sku` comparten registro y cabecera `Allow`. Dos contratos con el mismo método y la misma URL impiden el montaje completo con un error que nombra ambos |
| Prioridad del segmento estático | `/products/latest` gana a `/products/:id` en cualquier orden de la lista y determina los métodos permitidos de esa URL |
| Cuerpo validado solo por el contrato | SSR lee y limita el JSON. Un cuerpo ausente produce `invalid_body` si el esquema lo rechaza, en lugar del `missing_body` de una ruta SSR con `body.parse` |
| Solo la lectura de la petición produce un 400 | Un `ContractError` lanzado por el manejador, por ejemplo al validar a un proveedor, es un 500 genérico |
| Dependencia SSR como par opcional | La raíz no la importa. El desarrollo usa `workspace:*` |

### Pendiente para las historias siguientes

- **005.** El ejemplo importa SSR con el alias `@neural/angular-ssr/server`, que apunta al código fuente. El paquete API resuelve `@neuralangular/angular-ssr/server`. Son dos copias de `NeuralApiError` y SSR lo reconoce con `instanceof`, por lo que un 404 del manejador se convertiría en 500. Resuelto en [005](#implementacion-005).
- **006.** El éxito siempre responde 200 con JSON. Falta declarar otros códigos y respuestas sin cuerpo. Resuelto en [006](#implementacion-006).
- **007.** `mountApi` detecta colisiones de método y URL. Los IDs repetidos no se rechazan todavía. Resuelto en [007](#implementacion-007).

<a id="implementacion-004"></a>

## 9. Aplicación de la decisión en HU-API-004

La entrada [`/angular`](../../packages/api/src/angular) envuelve `httpResource` y no contiene decoradores, por lo que se compila con `tsc` como el resto del paquete. El [README](../../packages/api/README.md#angular-client) documenta el uso. Los casos se comprueban con [las utilidades HTTP de Angular](../../packages/api/tests/angular.test.mjs), con [tipos](../../packages/api/tests/angular-types.ts) y con [un componente AOT en Chromium](../../fixtures/api-architecture/consumer/api-main.ts).

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| `apiResource` devuelve una referencia de solo lectura | Se ocultan `set` y `update` para que todo valor proceda de una respuesta validada. También permite cambiar el transporte, como prevé la reversión de la sección 4 |
| Solo contratos GET | El recurso repite la petición cuando cambia un Signal. Los demás métodos no compilan y, sin tipos, lanzan `invalid_endpoint`. Las escrituras explícitas pertenecen a 006 |
| La URL se entrega ya codificada | Pasar la consulta como `HttpParams` cambiaría la codificación acordada en 002 |
| Una entrada inválida produce un error local | `buildUrl` falla dentro del recurso. El estado pasa a error y no se envía ninguna petición |
| `toApiError` separado del recurso | Clasifica en `contract`, `http`, `network` y `unexpected`. Servirá también para los errores de `HttpClient` en 006. Los textos del cuerpo solo se aceptan si son cadenas |
| Un 200 que no es JSON es un error de contrato | Ocurre cuando el HTML de la aplicación responde a una URL de API. Angular lo entrega como `HttpErrorResponse` con estado 200 |
| Sin cabeceras, origen ni tiempo límite en las opciones | Se configuran con interceptores. Ampliar si 005 o 006 demuestran la necesidad |
| Angular 22 como par opcional | La raíz y `/server` no lo importan |

<a id="implementacion-005"></a>

## 10. Aplicación de la decisión en HU-API-005

El [ejemplo Angular SSR](../../examples/angular-ssr/src/server.ts) usa el paquete desde su código fuente. La [comparación con Express](angular-api-express-comparison.md) mide la ventaja y el coste.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Una sola copia de SSR mediante `paths` | En el [`tsconfig` del ejemplo](../../examples/angular-ssr/tsconfig.json), `@neural/angular-ssr/server` y `@neuralangular/angular-ssr/server` apuntan al mismo archivo. Resuelve el pendiente de la sección 8. Con dos copias, el 404 del producto llega como 500 |
| Rutas nuevas junto a las anteriores | `mountApi` se llama después del chat y antes de los archivos estáticos. No se modificó ninguna ruta existente |
| La referencia Express comparte su esquema | Declarar los tipos dos veces habría favorecido al contrato. Con el esquema compartido, los cambios de respuesta empatan |
| Páginas renderizadas en el navegador | Permiten observar la carga y la cancelación. La lectura local durante SSR pertenece a 010 |
| Zod como dependencia de la raíz | El ejemplo no tiene `package.json` propio. Se fijó 4.6.7, la versión que ya usaba el paquete API |

No hizo falta ampliar las opciones de `apiResource` ni cambiar el paquete.

<a id="implementacion-006"></a>

## 11. Aplicación de la decisión en HU-API-006

Las escrituras usan el mismo contrato. El [README](../../packages/api/README.md#writes-success-status-and-business-errors) documenta la declaración y el [formulario del ejemplo](../../examples/angular-ssr/src/app/new-product.page.ts) muestra el uso.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| `status` y `errors` son campos opcionales del contrato | Los contratos anteriores siguen siendo válidos y responden 200 |
| Una respuesta sin cuerpo exige `status: 204` y omitir `response` | Si bastara con omitir el esquema, un olvido compilaría |
| `errors` solo admite estados 4xx | Declara lo que el usuario puede resolver. Los errores de formato, origen, tamaño y cuota ya los produce SSR |
| El manejador recibe `error(code, message)` y lo lanza | El código se comprueba al compilar y el estado sale del contrato. Evita importar `NeuralApiError` y el riesgo de las dos copias |
| `apiMutation` devuelve una función que produce una promesa | Un observable no envía nada sin suscripción y envía dos veces con dos. Con la función, cada llamada es un envío |
| Rechazo en contextos reactivos y durante SSR | Angular puede repetir una plantilla, un `computed` o un `effect`. Una escritura durante SSR se repetiría al hidratar. El error aparece antes de enviar |
| Sin cancelación ni reintentos | Cancelar no deshace la escritura. Un interceptor de la aplicación que reintente sí afecta a las escrituras |
| El cuerpo no se valida en el cliente | Hay una sola respuesta para un cuerpo incorrecto, la del servidor. El formulario puede ejecutar el esquema del contrato para señalar cada campo |
| `toApiError(error, endpoint)` añade `domain` | Solo si el código está declarado y el estado coincide. Sin el segundo argumento, el resultado no cambia |

### Pendiente para las historias siguientes

- **007.** El catálogo debe incluir `status` y los códigos de `errors`. Resuelto en [007](#implementacion-007).
- **008.** Repetir la escritura en el consumidor externo de la demostración B. Explicar en la guía que un fallo de red o un 5xx no demuestra que no se haya escrito. Resuelto en [008](#implementacion-008).
- **Sin historia asignada.** No hay claves de idempotencia. Quien repite un envío sin respuesta puede duplicar el registro.

<a id="implementacion-007"></a>

## 12. Aplicación de la decisión en HU-API-007

El comando `neural-api` genera el registro y el catálogo. El [README](../../packages/api/README.md#generated-registry) documenta el uso y el [ejemplo SSR](../../examples/angular-ssr/project.json) muestra la integración con Nx.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Archivos `*.api.ts` dentro de `src/server` | El sufijo distingue las rutas de otros módulos y el directorio limita la búsqueda al servidor. Un `defineHandler` fuera de esos archivos no se registra ni produce un aviso |
| Leer los tipos con TypeScript, sin ejecutar los archivos | `defineEndpoint` conserva los valores literales, incluso cuando el contrato procede de un paquete que solo distribuye declaraciones. Descubrir operaciones no abre conexiones ni lee credenciales. Una anotación que ensanche el tipo impide leerlo y produce un error |
| Un comando, no un complemento de compilación | Angular CLI no ofrece un paso previo a `build`. El comando sirve en un script `prebuild` y como objetivo de Nx. `--watch` acompaña a `ng serve` |
| Archivos generados dentro del código fuente y confirmados en Git | El editor los resuelve sin compilar y la revisión muestra los cambios de la API. `--check` detecta un archivo desactualizado |
| Catálogo con `version: 1`, ID, método, ruta, estado y errores | Es apto para publicarse. No incluye rutas de archivos, esquemas ni código |
| Orden por ID y por archivo, sin depender del sistema de archivos | Las mismas entradas generan los mismos bytes en cualquier equipo |
| Reglas de conflicto compartidas con `mountApi` | El registro manual también rechaza ahora IDs repetidos y plantillas ambiguas. `/a/:id` y `/a/b` siguen siendo compatibles porque gana la estática. `/a/:id` y `/:id/b` no tienen una ganadora |
| TypeScript como par opcional, `>=6.0 <6.1` | Es el intervalo de Angular 22.3. Las entradas que importa la aplicación no lo usan |

### Pendiente para las historias siguientes

- **008.** Probar el comando en un proyecto de Angular CLI instalado desde cero. Documentar la migración de una lista manual. Resuelto en [008](#implementacion-008).
- **012 y 013.** `api.catalog.json` no contiene esquemas. OpenAPI necesitará otra fuente para describirlos. Resuelto en [012](#implementacion-012) y [013](#implementacion-013).

<a id="implementacion-008"></a>

## 13. Aplicación de la decisión en HU-API-008

El paquete se instala en aplicaciones nuevas y la [guía](../api/migrate-from-express.md) describe la migración que [la comprobación](../../tools/scripts/api-external-consumer-check.mjs) ejecuta paso a paso.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Un solo paquete con cuatro entradas | La aplicación CSR instala y usa el paquete sin Neural SSR ni Express. No hace falta separarlo, que era la duda de la sección 2 |
| La ruta Express se queda debajo de `mountApi` | Volver atrás consiste en retirar la ruta del registro. No hay que recuperar código ni cambiar el cliente |
| Todos los métodos de una URL se migran juntos | `mountApi` responde 405 a los métodos no declarados, aunque Express tenga una ruta para ellos debajo |
| `/testing` contiene `mockResponse` y `mockError` | Cubre los datos simulados sin depender de un ejecutor de pruebas. Un manejador ya se puede probar con `route.fetch` |
| `mockResponse` explica qué campo falla | `ContractError` lo oculta para no filtrar datos. En una prueba esa información hace falta |
| Los manejadores se prueban fuera de `ng test` | La protección de servidor rechaza un entorno con DOM. No se añade una excepción para no debilitarla |
| La versión mínima usa Neural SSR 0.3.0 de npm | Es la que instalará una aplicación mientras no haya otra versión publicada |

### Pendiente para las historias siguientes

- **011.** Medir si el navegador repite la lectura después de hidratar.
- **014.** La instalación parte de un archivo local. La guía cambiará al publicar el paquete. Está en los [pasos previos a publicar](angular-api-release-evaluation.md#pasos-previos).

<a id="implementacion-009"></a>

## 14. Aplicación de la decisión en HU-API-009

El contrato indica que una operación está protegida y [`defineProtectedHandler`](../../packages/api/README.md#protected-operations) contiene la política. Neural SSR no cambia.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| `protected: true` está en el contrato y la regla, en el servidor | El navegador recibe el contrato. El catálogo publica la marca, que 011 y 012 pueden consultar |
| Una función distinta para las operaciones protegidas | TypeScript no infería la identidad cuando la obligación dependía de una condición dentro de `defineHandler`. Con dos funciones, la inferencia funciona y los errores nombran lo que falta |
| `authenticate` y `authorize` son obligatorias | Aceptar a cualquier usuario con sesión es una decisión que queda escrita |
| Falta de política: error al compilar y al arrancar | Se detecta antes de recibir peticiones. No hay una operación protegida montada sin política |
| Solo `true` autoriza y la identidad debe ser un objeto | Un valor olvidado o equivocado en JavaScript deniega |
| `authenticate` no recibe parámetros, consulta validada ni cuerpo | La identidad procede de la petición o de la sesión del servidor |
| Autenticar antes de validar y autorizar después | Un anónimo no averigua qué datos acepta el contrato. La autorización puede usar los parámetros ya validados |
| Cuota y lectura del cuerpo antes de autenticar | Es el orden de Neural SSR y protege el almacén de sesiones. La cuota no conoce la identidad |
| `session` en `mountApi` | El manejador recibe un `Request` web, que no conserva `req.user`. El valor se guarda por petición |

### Pendiente para las historias siguientes

- **010.** La lectura local debe pasar por `route.fetch` con la sesión del renderizado, o conservar HTTP. Llamar al manejador directamente omitiría la política.
- **011.** No transferir ni reutilizar entre usuarios una operación con `protected: true`. La ausencia de la marca no demuestra que los datos sean públicos.
- **012.** Comprobar con el catálogo que cada operación protegida responde 401 sin identidad. Resuelto en [012](#implementacion-012).

<a id="implementacion-010"></a>

## 15. Aplicación de la decisión en HU-API-010

[`createLocalApi`](../../packages/api/README.md#reads-while-a-page-renders) ofrece las lecturas desde el servidor y `provideLocalApi` las usa al renderizar. `apiResource` y el código del navegador no cambian.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Sustituir `HttpBackend` en el servidor | Queda debajo de todos los interceptores, incluidos los de Angular. No hay un segundo cliente |
| Ejecutar `route.fetch` completo | Identidad, cuota, validación, tiempo máximo y comprobación del resultado son el mismo código que por HTTP |
| Las rutas llegan en el contexto de la petición | La primera versión las importaba en la configuración de Angular. La compilación real creó dos copias del módulo, con estados distintos. Las pruebas del paquete no lo detectaban |
| Activación explícita y `exclude` por ID | El paquete no puede saber de qué middleware depende una operación. Un ID desconocido falla al arrancar |
| La referencia es la petición del navegador | La ruta recibe las cookies de la página, que no salen del proceso. Por HTTP, `HttpClient` no las reenvía durante el renderizado |
| Una lectura protegida hace privada la página | El HTML pasa a contener datos de un usuario. Se retiran también las cabeceras de caché compartida |
| Sin segundo intento por HTTP | La decisión se toma antes de ejecutar. Repetir duplicaría efectos y cuota |

### Pendiente para las historias siguientes

- **011.** Angular no transfiere respuestas `private, no-store`, que es lo que envían todas las rutas. El navegador repite la lectura. Hace falta que una operación declare que sus datos son públicos.
- **014.** Explicar el middleware que no se ejecuta en la guía pública. Resuelto en la [guía](../api/migrate-from-express.md).

<a id="implementacion-011"></a>

## 16. Aplicación de la decisión en HU-API-011

Un contrato con [`public: true`](../../packages/api/README.md#public-reads-and-hydration) entrega su respuesta al navegador dentro de la página.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Transfer Cache de Angular, sin usar `TransferState` directamente | `httpResource` ya lo lee antes de pintar, y Angular decide cuándo deja de valer. No hay un segundo almacén |
| La marca va en el contrato | El cliente decide antes de enviar. La primera versión confiaba en `Cache-Control`, pero Angular 22.0.0 copia a la página también las respuestas `no-store` |
| Sin la marca, `transferCache: false` | Vale para todas las versiones admitidas y aunque la aplicación pida a Angular incluir respuestas privadas |
| Tres casos: pública, abierta y protegida | Una operación abierta puede variar por usuario. Marcar como pública es una decisión escrita |
| El manejador público no recibe cabeceras ni IP | La clave de Angular es método y URL. Si la respuesta solo puede depender de la URL, la clave está completa. Las variantes de idioma o moneda van en la URL |
| `public, max-age=0, must-revalidate` por defecto | Las cachés comprueban la copia antes de usarla y una recarga trae el dato actual. `cacheControl` lo cambia |

### Pendiente para las historias siguientes

- **012.** El catálogo incluye `public`. La comprobación de caché puede usarlo en lugar de repetir `"cache": "public"` en la configuración. Resuelto en [012](#implementacion-012).
- **014.** Explicar en la guía pública la diferencia entre abierta y pública. Resuelto en la [guía](../api/migrate-from-express.md).

<a id="implementacion-012"></a>

## 17. Aplicación de la decisión en HU-API-012

[`neural-verify`](../../packages/adapters/README.md#check-a-typed-api) lee `api.catalog.json` y clasifica cada operación.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Una escritura solo se envía si la configuración tiene una muestra | El catálogo no distingue una escritura inocua de un cobro. Descubrirla no autoriza a ejecutarla |
| Cuatro estados: comprobada, parcial, omitida y fallida | Un 401 correcto o un estado correcto sin validar los datos no equivalen a una operación comprobada |
| Los esquemas llegan de los módulos de contrato, mediante Standard Schema | El catálogo no los contiene. El paquete de adaptadores sigue sin depender del de la API |
| Un esquema que cambia los datos cuenta como fallo | El cliente también los rechaza. Así se detecta un campo que el servidor envía y el contrato no declara |
| `public` del catálogo prevalece sobre `"cache"` de la muestra | La decisión está escrita una sola vez, en el contrato |
| La falta de cobertura es un aviso | Se puede adoptar por partes. `--strict` la convierte en fallo |
| Node mínimo 22.15 en el paquete de adaptadores | Importar contratos sin extensión en sus rutas usa `registerHooks`. Angular 22.3 ya pide 22.22.3 |

### Pendiente para las historias siguientes

- **013.** Los esquemas siguen fuera del catálogo. OpenAPI puede obtenerlos de los mismos módulos de contrato. Resuelto en [013](#implementacion-013).
- **014.** Explicar en la guía pública cómo añadir muestras de escritura con servicios de prueba. Resuelto en la [guía](../api/migrate-from-express.md#5-check-it-in-ci).

<a id="implementacion-013"></a>

## 18. Aplicación de la decisión en HU-API-013

[`createOpenApi`](../../packages/api/README.md#openapi) convierte los contratos en un documento OpenAPI 3.1 y `neural-api --openapi` lo escribe junto al catálogo.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| OpenAPI 3.1 | Usa JSON Schema 2020-12, el que producen los validadores. La versión 3.0 obligaría a adaptar cada esquema |
| Conversión con Standard JSON Schema o con una función de la aplicación | El paquete sigue sin depender de un validador. Zod Mini no trae la conversión en sus esquemas, para no aumentar el código del navegador |
| Un módulo propio que sí se ejecuta | Los esquemas no se pueden leer desde los tipos. Solo importa contratos. Las rutas siguen sin ejecutarse |
| Comparar el documento con las rutas | Son dos listas. Si difieren, el comando no escribe nada |
| Lo que no se puede describir se omite y se informa | Un esquema aproximado parecería una garantía |
| Revisar los esquemas de Zod 4 por dentro | Su conversión omite sin avisar las comprobaciones propias y los recortes de texto. Con otros validadores no se detecta |
| Lista cerrada de códigos solo en estados propios de la operación | El servidor también usa 400, 401, 403 y otros con códigos ajenos al contrato |

### Pendiente para las historias siguientes

- **014.** Explicar en la guía pública los avisos del documento y qué textos de los esquemas se publican. Resuelto en la [guía](../api/migrate-from-express.md#5-check-it-in-ci).
- **017.** El explorador puede leer `openapi.json` en lugar de los contratos.

<a id="implementacion-014"></a>

## 19. Decisión de HU-API-014

La [evaluación de publicación](angular-api-release-evaluation.md) reúne los resultados, la compatibilidad y los pasos previos.

| Decisión concretada | Motivo y consecuencia |
| --- | --- |
| Primera versión `0.1.0` experimental | No hay consumidores externos. Una versión menor puede romper compatibilidad hasta `1.0.0` |
| El paquete sigue privado con versión `0.0.0` | Publicarlo corresponde al proceso de release y a quien mantiene el proyecto |
| Node 22.22.3 o posterior | Es la versión más antigua probada |
| Las páginas públicas leen el código de la aplicación de prueba | Un ejemplo que deja de compilar hace fallar `consumer-check` |
