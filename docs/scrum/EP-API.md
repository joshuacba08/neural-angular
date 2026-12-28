# EP-API · API full-stack para Angular

**Estado** · I2 terminado. I4 terminado. Historias 001 a 014 terminadas. El paquete sigue sin publicarse: consulta la [evaluación y los pasos previos](../architecture/angular-api-release-evaluation.md). [015](#hu-api-015), 016, 017 y 018 están listas. Traspaso técnico de [servidor](../architecture/angular-api-adr-001.md#implementacion-003), [cliente](../architecture/angular-api-adr-001.md#implementacion-004), [ejemplo](../architecture/angular-api-adr-001.md#implementacion-005), [escritura](../architecture/angular-api-adr-001.md#implementacion-006), [catálogo](../architecture/angular-api-adr-001.md#implementacion-007), [instalación](../architecture/angular-api-adr-001.md#implementacion-008), [acceso](../architecture/angular-api-adr-001.md#implementacion-009), [lectura local](../architecture/angular-api-adr-001.md#implementacion-010), [transferencia](../architecture/angular-api-adr-001.md#implementacion-011), [verificación](../architecture/angular-api-adr-001.md#implementacion-012) y [OpenAPI](../architecture/angular-api-adr-001.md#implementacion-013).

**Documento de trabajo** · [Índice Scrum](README.md) · [Tablero](#tablero) · [Demostración](#demo) · [Cierre y evidencias](#cierre)

Este archivo es el backlog de referencia de la iniciativa. Quien vaya a implementar una historia debe consultar su fila, las dependencias y los criterios de aceptación. La raíz y las entradas `/server`, `/angular`, `/ssr`, `/openapi` y `/testing` del [paquete privado](../../packages/api/README.md) ya están implementadas. La documentación pública debe describir únicamente funciones publicadas o señalar expresamente que son experimentales.

## 1. Objetivo de producto

Como desarrollador de una aplicación Angular con Express, quiero definir una operación una sola vez, implementarla en el servidor y consumirla desde un componente con tipos y validación en ejecución. Quiero detectar un cambio incompatible antes de que llegue a la interfaz y poder migrar una ruta sin reescribir el resto del servidor.

**Qué ganamos frente a Express directo.** Express ya puede publicar la ruta y leer JSON. La mejora que vamos a medir es cuántas decisiones hay que repetir entre la ruta, el cliente, el renderizado y las pruebas. Si cambia el nombre de un parámetro, el consumidor debe fallar al compilar. Si un proveedor devuelve un precio incorrecto, la respuesta debe fallar antes de que Angular la muestre.

| Resultado observable | Medida de aceptación | Incremento |
| --- | --- | --- |
| Una definición compartida | Método, plantilla de URL y esquema de éxito declarados una vez por operación. Sin URL literal ni DTO duplicado en el componente | I1 |
| Contrato comprobable | El consumidor válido compila. Los casos negativos fallan por el motivo esperado. Un dato incompatible no llega al estado de éxito | I1 |
| Adopción incremental | Una ruta Express existente y otra de Neural SSR siguen funcionando junto a las nuevas | I1 |
| Registro reproducible | Dos compilaciones con las mismas entradas generan el mismo catálogo. Añadir o retirar una ruta actualiza el servidor sin editarlo por cada operación | I2 |
| SSR medible | En la lectura pública elegible, una ejecución del manejador, cero llamadas HTTP al propio servidor y cero repeticiones al hidratar | I3 |
| Cobertura visible | Cada operación descubierta figura como comprobada, fallida u omitida con motivo. Una omisión no cuenta como éxito | I4 |

### Punto de partida comprobable

Referencia de lectura inicial en `main`, HEAD `1f51410`, con cambios locales. Revisar el árbol actual al tomar la historia.

| Existe hoy | Qué aprovechar | Qué queda pendiente |
| --- | --- | --- |
| [Ruta Fetch](../../packages/ssr/server/api-route.ts) y [adaptador Node](../../packages/ssr/server/node.ts) | Métodos, comprobación de origen, lectura acotada de JSON, `body.parse`, límite de peticiones opcional, señal, errores y respuestas Web | Asociar método y URL al contrato, tipar parámetros, consulta y salida. Una comprobación de origen no identifica al usuario |
| [Servidor del ejemplo](../../examples/angular-ssr/src/server.ts) y [chat](../../examples/angular-ssr/src/ai-routes.ts) | Convivencia de Express y `app.all` antes de los analizadores de cuerpo y del renderizado | Eliminar la repetición por operación sin perder el montaje explícito inicial |
| [Entorno de servidor](../../packages/ssr/server/env.ts), [escáner](../../packages/adapters/src/security/secret-scan.ts) y [pruebas SSR](../../tools/scripts/ssr-package-tests.mjs) | Marcador de servidor, secretos de prueba y controles existentes | Comprobar los archivos generados y el paquete instalado por un consumidor |
| [Hidratación](../../packages/ssr/src/lib/hydration) y [contexto](../../packages/ssr/src/lib/request) | Políticas SSR, peticiones y transferencia de datos | Resolver operaciones locales con las mismas políticas y aislamiento por petición |
| [Diseño de verificación](../architecture/neural-verify-design.md), [configuración](../../packages/adapters/src/verify/config.ts) y [pruebas](../../tools/scripts/neural-verify-tests.mjs) | `neural-verify` ya ejecuta comprobaciones sobre la aplicación compilada con secretos ficticios | Incorporar el catálogo de operaciones y mantener los ejemplos y excepciones de `neural.verify.json` |

## 2. Alcance y entregas

**MVP = I1 + I2.** El primer incremento demuestra valor de extremo a extremo con registro explícito. El segundo automatiza el registro y comprueba el paquete fuera del monorepo. Los incrementos son propuestas para la planificación de sprints. El equipo fijará capacidad y fechas al planificar.

| Incremento | Objetivo de revisión | Historias | Condición de salida |
| --- | --- | --- | --- |
| I1 · Operación de lectura | Mostrar un producto en Angular desde un contrato compartido y detectar dos cambios incompatibles | 001–005 | Demostración A y pruebas de regresión en verde |
| I2 · MVP instalable | Añadir una escritura, generar el catálogo y migrar una operación desde Express | 006–008 | Demostración B en un consumidor externo con paquetes empaquetados |
| I3 · Integración SSR | Ejecutar lecturas locales elegibles, aplicar políticas y reutilizar solo datos públicos | 009–011 | Demostración C con contadores y dos sesiones independientes |
| I4 · Verificación y documentación | Detectar regresiones en CI a partir del mismo catálogo y publicar la guía | 012–014 | Demostración D con una ejecución correcta y otra que falle por el motivo previsto |
| I5 · Extensiones | Evaluar necesidades de streaming, automatización y exploración | 015–018 | Cada historia se decide por separado tras evaluar el MVP |

**Fuera del MVP** · Sustituir Express o Angular Router, imponer un constructor de Angular propio, crear un ORM, emitir credenciales de usuario, migrar automáticamente todo el servidor o retirar `@neuralangular/angular-ssr/server`. El streaming Web actual se conserva. El contrato tipado de eventos pertenece a I5.

<a id="tablero"></a>

## 3. Tablero y coordinación entre agentes

Cada ID enlaza a sus criterios. Los números de la columna «Depende de» corresponden a historias `HU-API-`. Una raya en responsable indica que nadie ha tomado la historia. Las áreas son orientativas y no asignan trabajo a agentes concretos.

| Historia | Prioridad | Entregable | Depende de | Área | Estado | Responsable / evidencia |
| --- | --- | --- | --- | --- | --- | --- |
| [HU-API-001](#hu-api-001) | P0 | Decisiones de diseño y pruebas de referencia | — | Arquitectura | Hecha | Codex · 2026-12-27 · [ADR-001](../architecture/angular-api-adr-001.md) · [Evidencia](#cierre-001) |
| [HU-API-002](#hu-api-002) | P0 | Contrato universal y tipos | 001 | Contratos | Hecha | Codex · 2026-12-27 · [Paquete](../../packages/api/README.md) · [Evidencia](#cierre-002) |
| [HU-API-003](#hu-api-003) | P0 | Manejador y montaje HTTP | 002 | Servidor | Hecha | Claude · 2026-12-27 · [Servidor](../../packages/api/README.md#server) · [Evidencia](#cierre-003) |
| [HU-API-004](#hu-api-004) | P0 | Cliente Angular y recurso reactivo | 002 | Angular | Hecha | Claude · 2026-12-27 · [Cliente](../../packages/api/README.md#angular-client) · [Evidencia](#cierre-004) |
| [HU-API-005](#hu-api-005) | P0 | Producto de extremo a extremo | 003, 004 | Integración | Hecha | Claude · 2026-12-27 · [Comparación](../architecture/angular-api-express-comparison.md) · [Evidencia](#cierre-005) |
| [HU-API-006](#hu-api-006) | P0 | Escritura explícita y errores | 005 | Cliente y servidor | Hecha | Claude · 2026-12-28 · [Escritura](../../packages/api/README.md#writes) · [Evidencia](#cierre-006) |
| [HU-API-007](#hu-api-007) | P0 | Catálogo determinista y registro | 005 | Herramientas | Hecha | Claude · 2026-12-28 · [Registro generado](../../packages/api/README.md#generated-registry) · [Evidencia](#cierre-007) |
| [HU-API-008](#hu-api-008) | P0 | Consumidor externo y guía de migración | 006, 007 | Paquetes y calidad | Hecha | Claude · 2026-12-28 · [Guía](../api/migrate-from-express.md) · [Evidencia](#cierre-008) |
| [HU-API-009](#hu-api-009) | P1 | Políticas de acceso y contexto | 008 | Servidor | Hecha | Claude · 2026-12-28 · [Operaciones protegidas](../../packages/api/README.md#protected-operations) · [Evidencia](#cierre-009) |
| [HU-API-010](#hu-api-010) | P1 | Ejecución SSR local | 009 | SSR | Hecha | Claude · 2026-12-28 · [Lecturas durante el renderizado](../../packages/api/README.md#reads-while-a-page-renders) · [Evidencia](#cierre-010) |
| [HU-API-011](#hu-api-011) | P1 | Transferencia e hidratación | 010 | SSR y Angular | Hecha | Claude · 2026-12-28 · [Lecturas públicas](../../packages/api/README.md#public-reads-and-hydration) · [Evidencia](#cierre-011) |
| [HU-API-012](#hu-api-012) | P1 | Verificación por catálogo | 008 | Adaptadores | Hecha | Claude · 2026-12-28 · [Uso](../../packages/adapters/README.md#check-a-typed-api) · [Evidencia](#cierre-012) |
| [HU-API-013](#hu-api-013) | P1 | Descripción OpenAPI | 008 | Contratos | Hecha | Claude · 2026-12-28 · [Uso](../../packages/api/README.md#openapi) · [Evidencia](#cierre-013) |
| [HU-API-014](#hu-api-014) | P1 | Guías y evaluación de publicación | 011, 012, 013 | Documentación | Hecha | Claude · 2026-12-28 · [Evaluación](../architecture/angular-api-release-evaluation.md) · [Evidencia](#cierre-014) |
| [HU-API-015](#hu-api-015) | P2 | SSE tipado | 008 | Streaming | Lista | — |
| [HU-API-016](#hu-api-016) | P2 | Generador CLI | 008 | CLI | Lista | — |
| [HU-API-017](#hu-api-017) | P2 | Explorador de operaciones | 013 | Herramientas | Lista | — |
| [HU-API-018](#hu-api-018) | P2 | Integración MCP | 008 | MCP | Lista | — |

### Cómo tomar y entregar una historia

1. **Pendiente → Lista.** Comprobar dependencias terminadas, alcance, entradas, prueba de aceptación y archivos afectados. Si hay una decisión pendiente que cambia el contrato compartido, registrar la pregunta y quién puede resolverla.
2. **Lista → En curso.** Anotar responsable, fecha y alcance de archivos en la fila o en una nota enlazada. Revisar los cambios locales existentes. Mantener un único responsable de integración por archivo compartido.
3. **En curso → En revisión.** Adjuntar evidencia con la plantilla del final. Si surge un bloqueo, indicar «Bloqueada», causa y condición para reanudar. Conservar el trabajo parcial identificado.
4. **En revisión → Hecha.** Verificar los criterios y la definición de terminado. Actualizar la fila, enlazar evidencia y habilitar las historias dependientes. Reabrir si una regresión invalida la entrega.

Después de 002, servidor y cliente pueden avanzar en paralelo con los mismos ejemplos JSON. Después de 005, escritura y catálogo pueden avanzar por separado. Tras 008, verificación y OpenAPI pueden empezar sin esperar a SSR. Coordinar los cambios de `package.json`, `pnpm-lock.yaml`, configuración de Nx, índices de exportación y ejemplos antes de integrarlos. Mantener el estado en esta tabla para evitar versiones contradictorias.

<a id="contrato"></a>

## 4. Diseño de referencia para el primer incremento

**Implementado en 002.** La raíz es independiente de Angular. El [contrato de producto comprobado](../../packages/api/tests/product.ts) acepta Standard Schema V1 síncrono y usa Zod Mini como ejemplo. La [decisión técnica](../architecture/angular-api-adr-001.md#implementacion-002) detalla el formato de la consulta, los tipos y los errores.

```ts
// src/contracts/products.contract.ts · compartido
import { defineEndpoint } from '@neuralangular/angular-api';
import * as z from 'zod/mini';

export const getProduct = defineEndpoint({
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  params: z.strictObject({ id: z.string().check(z.minLength(1)) }),
  response: z.strictObject({
    id: z.string(),
    name: z.string(),
    price: z.number().check(z.nonnegative()),
  }),
});
```

```ts
// Implementado en HU-API-003 · src/server/api/get-product.ts
import { defineHandler } from '@neuralangular/angular-api/server';
import { NeuralApiError } from '@neuralangular/angular-ssr/server';
import { getProduct } from '../../contracts/products.contract';

// Datos locales para la demostración. No requiere una base de datos.
export const readProduct = defineHandler(getProduct, {
  handler: ({ params }) => {
    if (params.id !== '42') {
      throw new NeuralApiError(404, 'product_not_found', 'Product not found.');
    }
    return { id: params.id, name: 'Notebook', price: 12.5 };
  },
});
```

```ts
// Implementado en HU-API-003 · src/server.ts
import { mountApi } from '@neuralangular/angular-api/server';
import { readProduct } from './server/api/get-product';

// Después de crear app y antes de express.json() y del fallback Angular.
mountApi(app, [readProduct]);
```

```ts
// Implementado en HU-API-004 · src/app/product.component.ts
import { input } from '@angular/core';
import { apiResource } from '@neuralangular/angular-api/angular';
import { getProduct } from '../contracts/products.contract';

export class ProductComponent {
  readonly id = input.required<string>();
  readonly product = apiResource(getProduct, () => ({
    params: { id: this.id() },
  }));
}
```

### Límites de responsabilidad de I1

| Superficie | Responsabilidad | Restricción comprobable |
| --- | --- | --- |
| `@neuralangular/angular-api` | Contratos, tipos, URLs y validación síncrona | Puede cargarse desde Node sin arrancar Angular ni importar un adaptador |
| `@neuralangular/angular-api/angular` | Lecturas con `httpResource` y mutaciones explícitas con `HttpClient` | Conservar interceptores e impedir dependencias del servidor en el navegador |
| `@neuralangular/angular-api/server` | Asociar contratos y manejadores, adaptar Express o Fetch y reutilizar el comportamiento de SSR | Mantener una única implementación de controles HTTP. Sin dependencia inversa de SSR hacia el nuevo paquete |
| `@neuralangular/angular-api/testing` | Ejemplos, dobles de prueba y aserciones de contrato | Ningún dato de prueba o dependencia de Node en el paquete del navegador |
| Integración SSR opcional | Resolver operaciones locales y decidir qué datos se transfieren | El cliente HTTP debe funcionar en aplicaciones CSR sin activar SSR |
| Herramientas y adaptadores | Generar catálogo, validar compilaciones y producir informes | Separar el registro ejecutable de servidor de los metadatos serializables. No incluir código, secretos ni muestras privadas en el catálogo público |

El esquema de flujo para HTTP es **contrato → cliente → adaptador → políticas y validación → manejador → validación de salida → consumidor**. En SSR local se omite el transporte de red. Las políticas y validaciones aplicables deben seguir ejecutándose exactamente una vez.

## 5. Historias y criterios de aceptación

### Épica A · Una operación de extremo a extremo

<a id="hu-api-001"></a>

#### HU-API-001 · Acordar los límites de los paquetes y la prueba de referencia

Como mantenedor quiero una decisión técnica reproducible para que cliente, servidor y herramientas utilicen el mismo contrato.

- [x] Registrar en `docs/architecture/angular-api-adr-001.md` las alternativas evaluadas, la decisión, sus costes y cómo revertirla. Resolver entradas públicas, dependencias entre paquetes, formato de esquemas, tipos de entrada frente a salida transformada, política de campos extra y tratamiento de errores.
- [x] Comparar `httpResource` con un recurso construido sobre `HttpClient`. Documentar cómo conservar interceptores, cancelación y compatibilidad con las versiones Angular que se decida soportar. Medir el coste en el navegador de importar el contrato mínimo con el esquema elegido.
- [x] Ejecutar una prueba mínima de empaquetado y consumo desde Node y Angular. Registrar qué módulos llegan al navegador y comprobar que los tipos de entrada y salida se infieren sin declarar una interfaz duplicada.
- [x] Preparar los datos compartidos de la demostración A, una implementación de referencia con Express y las pruebas de regresión existentes. Anotar comandos, versiones y resultados. Acordar con 002 el formato de parámetros, respuesta válida y error antes de publicar símbolos.

**Salida para el siguiente agente** · ADR enlazada en el tablero, ejemplo ejecutable o prueba aislada reproducible, datos de prueba y lista de archivos que tocará 002. Si la propuesta de la sección 4 cambia, actualizarla con el motivo.

<a id="hu-api-002"></a>

#### HU-API-002 · Definir la operación una sola vez

Como autor de una API quiero compartir un contrato importable desde Node y Angular sin arrastrar la implementación.

- [x] Inferir parámetros de ruta, consulta, cuerpo y respuesta desde el contrato. Rechazar parámetros ausentes, nombres incompatibles con la plantilla y cuerpos en lecturas que no los admitan.
- [x] Probar la sustitución y codificación de parámetros, caracteres reservados, valores opcionales, consulta repetida y URL inválida. Fijar el comportamiento de cada caso.
- [x] Incluir pruebas de tipos positivas y negativas con `@ts-expect-error`, y comprobar que una salida incorrecta de un manejador tipado no compila. Las entradas externas de tipo desconocido requieren validación en ejecución.
- [x] Crear los objetivos Nx de compilación, comprobación de tipos y pruebas. Documentar sus nombres reales y comprobar que el contrato puede cargarse sin ejecutar módulos de servidor.

**Entrega** · [API y ejemplos](../../packages/api/README.md) · [Evidencia](#cierre-002) · [Decisiones para 003 y 004](../architecture/angular-api-adr-001.md#implementacion-002).

<a id="hu-api-003"></a>

#### HU-API-003 · Implementar y montar el manejador

Como responsable del backend quiero implementar la lógica de negocio y reutilizar los controles HTTP existentes.

- [x] Registrar el contrato en Express una sola vez por plantilla. Resolver el método correcto incluso cuando dos contratos comparten URL. Un método no declarado devuelve `405` y `Allow` con los métodos disponibles. El resto de las páginas sigue llegando a Angular.
- [x] Reutilizar el comportamiento de `defineNeuralApiRoute` y `toNeuralNodeHandler`. Validar parámetros y consulta antes de entrar en el manejador. Comprobar el resultado antes de serializarlo.
- [x] Distinguir entrada inválida (`400`), ausencia de producto (`404`) y fallo de contrato de salida (`500` genérico con identificador de petición). Ninguna respuesta de error inesperado contiene la carga inválida ni una traza.
- [x] Probar con HTTP real y con una petición Fetch. Verificar cancelación, timeout y que un analizador de cuerpo anterior produzca un diagnóstico claro. Conservar los comportamientos públicos de las rutas anteriores.

**Entrega** · [API y ejemplo](../../packages/api/README.md#server) · [Evidencia](#cierre-003) · [Decisiones y pendientes](../architecture/angular-api-adr-001.md#implementacion-003).

<a id="hu-api-004"></a>

#### HU-API-004 · Consumir desde Angular con tipos y Signals

Como desarrollador Angular quiero leer datos sin escribir a mano la URL ni repetir el tipo de respuesta.

- [x] Consumir la operación con `HttpClient`, respetar interceptores y ofrecer una lectura reactiva basada en el mecanismo elegido en 001. El componente observa carga, valor, error y recarga.
- [x] Al cambiar el identificador de A a B, cancelar A o descartar su resultado tardío. Al destruir el componente, liberar la suscripción y cancelar el trabajo pendiente.
- [x] Validar JSON recibido incluso ante un servidor externo incompatible. Un `200` con precio de tipo incorrecto produce un error de contrato identificable, distinto de un fallo de red o un `404`.
- [x] Cubrir la operación con las utilidades de pruebas HTTP de Angular y un consumidor tipado. Verificar que evaluar la lectura no dispara una mutación.

**Entrega** · [API y ejemplo](../../packages/api/README.md#angular-client) · [Evidencia](#cierre-004) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-004).

<a id="hu-api-005"></a>

#### HU-API-005 · Demostrar la mejora sobre Express

Como equipo que evalúa la adopción quiero comparar dos implementaciones funcionalmente equivalentes.

- [x] Montar en el ejemplo Angular SSR una ficha de producto y un servidor de datos local determinista. Mostrar carga, éxito, ausencia, error y reintento. No depender de una cuenta externa.
- [x] Ejecutar la demostración A. Comparar con Express bajo los mismos requisitos de validación, errores y cancelación. Registrar URL y tipos repetidos, archivos que hay que modificar y tamaño de la compilación del cliente.
- [x] Comprobar en el mismo proceso una ruta Express anterior, la ruta de chat existente y la página Angular. Incorporar una prueba de navegador y el escaneo del resultado compilado.

**Entrega** · [Comparación](../architecture/angular-api-express-comparison.md) · [Evidencia](#cierre-005) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-005).

### Épica B · Adopción y automatización

<a id="hu-api-006"></a>

#### HU-API-006 · Escribir sin efectos secundarios reactivos

Como autor de un formulario quiero enviar una operación explícita y distinguir los errores que puede corregir el usuario.

- [x] Añadir `POST /api/products` en un almacén aislado de pruebas. Validar nombre y precio antes de escribir. Documentar cómo se declaran código de éxito, errores de dominio y respuestas sin cuerpo.
- [x] Una acción explícita realiza un envío. Cambiar un Signal, hidratar o reintentar una lectura no repite la escritura. No aplicar reintentos automáticos a la operación.
- [x] Cubrir JSON incorrecto, contenido incompatible, exceso de bytes, origen rechazado y límite de peticiones configurado. Comprobar `400/415/413/403/429`, `Retry-After` cuando corresponda y cero escrituras en esos casos.

**Entrega** · [Declaración](../../packages/api/README.md#writes-success-status-and-business-errors) · [Cliente](../../packages/api/README.md#writes) · [Evidencia](#cierre-006) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-006).

<a id="hu-api-007"></a>

#### HU-API-007 · Generar el catálogo y registrar las operaciones

Como mantenedor quiero añadir y retirar operaciones sin mantener una segunda lista de URLs.

- [x] Definir una convención de descubrimiento acotada al servidor y una integración de compilación compatible con el flujo Angular CLI/Nx. Mantener disponible el registro manual. El contrato determina método y ruta.
- [x] Generar un registro ejecutable solo de servidor y metadatos versionados con ID, método y ruta. No ejecutar manejadores ni leer credenciales para descubrir operaciones. No serializar funciones de validación.
- [x] Probar orden estable, altas, cambios y bajas en desarrollo y compilación limpia. Rechazar IDs repetidos, colisiones de método y ruta, y ambigüedades entre plantillas con un diagnóstico que identifique ambos archivos.
- [x] Verificar que ningún import del registro de servidor alcance el navegador. Probar dos compilaciones iguales y una tercera tras retirar una ruta.

**Entrega** · [Registro generado](../../packages/api/README.md#generated-registry) · [Comprobación de compilaciones](../../tools/scripts/api-catalog-check.mjs) · [Evidencia](#cierre-007) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-007).

<a id="hu-api-008"></a>

#### HU-API-008 · Instalar y migrar una ruta real

Como equipo con Angular y Express existentes quiero incorporar una operación y poder volver atrás.

- [x] Probar los paquetes empaquetados en un consumidor sin alias del monorepo. Verificar exportaciones, dependencias, tipos, modo CSR, SSR y la matriz de versiones acordada en 001.
- [x] Documentar montaje manual y generado, orden de middleware, coexistencia con rutas existentes y reversión al manejador previo sin cambiar la URL pública.
- [x] Añadir utilidades de prueba para validar datos simulados con el mismo contrato. Ejecutar la demostración B y publicar en el repositorio las instrucciones reproducibles del MVP.

**Entrega** · [Guía de migración](../api/migrate-from-express.md) · [Entrada de pruebas](../../packages/api/README.md#testing) · [Aplicación consumidora](../../fixtures/external-angular-api-consumer) · [Evidencia](#cierre-008) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-008).

### Épica C · Ejecución SSR y privacidad

<a id="hu-api-009"></a>

#### HU-API-009 · Autorizar por operación

Como responsable de una aplicación con cuentas quiero aplicar la política de acceso antes de leer datos de un usuario.

- [x] Integrar el mecanismo de identidad de la aplicación con el contexto de petición. Una operación protegida sin política disponible se deniega. Probar anónimo, identidad sin permiso e identidad autorizada con `401/403/200`.
- [x] Comprobar que el manejador no se ejecuta al denegar acceso. Verificar separación de usuarios y organizaciones con peticiones concurrentes. No confiar en una identidad enviada por el cuerpo del cliente.
- [x] Documentar el orden de autenticación, validación, cuotas y autorización. Mantener las comprobaciones de origen y CORS como responsabilidades diferenciadas.

**Entrega** · [Operaciones protegidas](../../packages/api/README.md#protected-operations) · [Pruebas](../../packages/api/tests/access.test.mjs) · [Evidencia](#cierre-009) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-009).

<a id="hu-api-010"></a>

#### HU-API-010 · Resolver lecturas locales durante SSR

Como desarrollador SSR quiero evitar HTTP interno donde se pueda mantener el comportamiento de la ruta.

- [x] Activar la ejecución local solo para lecturas registradas y elegibles. Mantener HTTP cuando intervenga middleware externo imprescindible, falte contexto o la operación sea remota. Documentar cómo se selecciona el transporte.
- [x] Ejecutar las mismas pruebas por HTTP y por resolución local para identidad, permisos, validación, límites, errores, cancelación y timeout. Contar una sola aplicación de cada política.
- [x] No repetir por HTTP una operación local que falló. Probar que no hay contexto mutable compartido entre renderizados ni rutas de servidor en el cliente.

**Entrega** · [Lecturas durante el renderizado](../../packages/api/README.md#reads-while-a-page-renders) · [Pruebas](../../packages/api/tests/ssr.test.mjs) · [Página de ejemplo](../../examples/angular-ssr/e2e/local-api.spec.ts) · [Evidencia](#cierre-010) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-010).

<a id="hu-api-011"></a>

#### HU-API-011 · Hidratar sin duplicar la lectura pública

Como visitante quiero ver el producto al cargar sin que Angular repita el trabajo al hidratar.

- [x] Elegir y documentar la integración con Transfer Cache o `TransferState`. Transferir únicamente lecturas públicas y elegibles, con clave que distinga operación, parámetros, consulta y variantes de contenido.
- [x] Excluir credenciales, respuestas privadas, `no-store`, errores y mutaciones. Respetar la política de caché de la página que contiene los datos. Probar que un valor privado de A nunca aparece en el HTML o estado transferido de B.
- [x] Ejecutar la demostración C en navegador. Medir manejador, llamadas HTTP internas y llamadas del cliente, además de comprobar una navegación posterior a otro producto.

**Entrega** · [Lecturas públicas](../../packages/api/README.md#public-reads-and-hydration) · [Demostración C](../../examples/angular-ssr/e2e/hydration-data.spec.ts) · [Pruebas](../../packages/api/tests/ssr.test.mjs) · [Evidencia](#cierre-011) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-011).

### Épica D · Verificación y entrega

<a id="hu-api-012"></a>

#### HU-API-012 · Usar el catálogo desde neural-verify

Como responsable de CI quiero conocer qué operaciones están cubiertas y cuáles necesitan ejemplos.

- [x] Consumir el catálogo versionado. Conservar `neural.verify.json` para muestras, rutas externas y excepciones. Documentar precedencia y el comportamiento sin catálogo.
- [x] Usar datos ficticios y servicios locales aislados. No ejecutar escrituras reales ni llamadas de pago por descubrir una ruta. Informar de cada omisión, por ejemplo si falta un identificador de prueba.
- [x] Comprobar respuestas contra su esquema mediante un artefacto de prueba de servidor o un adaptador explícito. Los metadatos de ruta por sí solos no validan los datos.
- [x] Probar informes legibles y JSON con ID, método, cobertura, motivo y código de salida. Incluir un caso válido, uno incompatible y uno omitido. Mantener la redacción de datos sensibles.

**Entrega** · [Uso y precedencia](../../packages/adapters/README.md#check-a-typed-api) · [Pruebas](../../tools/scripts/neural-verify-catalog-tests.mjs) · [Configuración del ejemplo](../../examples/angular-ssr/neural.verify.json) · [Evidencia](#cierre-012) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-012).

<a id="hu-api-013"></a>

#### HU-API-013 · Exportar OpenAPI

Como integrador externo quiero una descripción generada a partir del contrato.

- [x] Exportar plantillas, parámetros, consultas, cuerpos, estados y esquemas de respuesta compatibles. Validar el documento con una herramienta independiente y comparar una instantánea estable.
- [x] Identificar transformaciones y validadores no representables. Informar de la operación afectada sin inventar un esquema ni incluir información privada.

**Entrega** · [Uso](../../packages/api/README.md#openapi) · [Pruebas](../../packages/api/tests/openapi.test.mjs) · [Documento del ejemplo](../../examples/angular-ssr/src/server/openapi.json) · [Evidencia](#cierre-013) · [Decisiones](../architecture/angular-api-adr-001.md#implementacion-013).

<a id="hu-api-014"></a>

#### HU-API-014 · Documentar y evaluar la publicación

Como equipo consumidor quiero saber qué se puede instalar, cómo probarlo y qué límites conserva.

- [x] Actualizar guía del paquete, `/ssr`, `/security`, referencia, migración, compatibilidad y changelog. Compilar los ejemplos publicados y distinguir requisitos, valores predeterminados y opciones.
- [x] Publicar en el repositorio los resultados de A–D, limitaciones y comparación reproducible con Express. Registrar la decisión de versión y de compatibilidad. La publicación en npm se gestiona por el proceso de release existente.

### Épica E · Extensiones para refinar después del MVP

| ID | Necesidad | Prueba mínima de aceptación |
| --- | --- | --- |
| <a id="hu-api-015"></a>HU-API-015 | Como consumidor de SSE quiero eventos tipados y cancelables | Validar eventos fragmentados, uno inválido y desconexión. Liberar el productor sin intentar cambiar el estado HTTP de un flujo iniciado |
| <a id="hu-api-016"></a>HU-API-016 | Como desarrollador quiero generar contrato, manejador y prueba | Ejecutar en un consumidor limpio, compilar y repetir sin sobrescribir código existente |
| <a id="hu-api-017"></a>HU-API-017 | Como equipo quiero explorar el catálogo local | Buscar por método y ruta, mostrar esquemas compatibles y ejemplos ficticios. No exponer secretos ni ejecutar escrituras automáticamente |
| <a id="hu-api-018"></a>HU-API-018 | Como agente quiero consultar operaciones de la versión instalada | Resolver el catálogo por proyecto y versión, detectar incompatibilidades y devolver metadatos sin importar manejadores ni acceder a credenciales |

<a id="demo"></a>

## 6. Guion de revisión del producto

| Prueba | Preparación y acción | Resultado que deben poder observar los revisores |
| --- | --- | --- |
| A1 · Lectura | Abrir la ficha de `42` y luego la de un ID inexistente | `GET /api/products/42` devuelve `{"id":"42","name":"Notebook","price":12.5}`. El segundo caso muestra ausencia con `404`, sin conservar el producto anterior como valor actual |
| A2 · Cambio de tipos | Renombrar el parámetro de ruta y su esquema en un caso negativo aislado. Mantener el consumidor antiguo | El compilador señala el consumidor desactualizado. La prueba falla si el diagnóstico desaparece |
| A3 · Datos externos | Simular un proveedor que devuelve `price: "12.50"` y, por separado, un servidor que envía ese JSON con estado `200` | El manejador rechaza la salida antes de enviarla. El cliente también rechaza una respuesta ajena inválida. Ninguno muestra el precio como dato válido |
| B · Instalación | Instalar los paquetes locales en una aplicación limpia, añadir el POST, generar dos veces y retirar la operación | El catálogo es estable. La operación aparece y desaparece. Una acción explícita produce una escritura. Las rutas previas siguen disponibles |
| C · SSR | Registrar contadores por petición. Renderizar e hidratar un producto público. Repetir en paralelo con dos cuentas y datos privados diferenciados | Para el producto público, contadores `handler=1`, `httpInterno=0`, `httpHidratación=0`. Sin transferencia de datos privados ni cruces de cuenta. Una recarga explícita sí actualiza el dato |
| D · CI | Verificar una compilación válida y una variante de prueba con una respuesta incompatible. Añadir una operación sin muestra | Éxito para la primera, error atribuible a la operación incompatible para la segunda y omisión explícita de la operación sin muestra en el informe |

### Riesgos que deben revisar los responsables

| Riesgo | Señal temprana | Acción y responsable |
| --- | --- | --- |
| El contrato importa código de servidor | Marcador, adaptador Node o secreto ficticio en el cliente | Separar entradas y bloquear el cierre de 002/008 hasta comprobar el artefacto |
| Los esquemas aumentan el tamaño del cliente | Crecimiento medido frente al ejemplo de referencia | Registrar coste en 001 y 005, comparar alternativas y justificar la elegida |
| El catálogo diverge del servidor | Una ruta retirada sigue activa o una misma URL se registra dos veces | Probar alta, cambio, baja y colisiones en 007 |
| SSR local omite middleware | HTTP deniega una lectura que la ruta local permite | Conservar HTTP para esa ruta hasta demostrar equivalencia en 010 |
| La comprobación aparenta más cobertura de la real | Operaciones omitidas aparecen como válidas | Mostrar denominador, estados y causas en 012 |

<a id="cierre"></a>

## 7. Definición de terminado y evidencias

Una historia termina cuando se cumplen sus criterios y queda evidencia reproducible según su alcance.

- [ ] El cambio incluye pruebas de éxito y de fallo. Si cambia una API pública, hay prueba de tipos y consumo desde fuera del paquete.
- [ ] Compilación, tipos y regresiones del área afectada pasan. Los errores previos se identifican por separado y se documenta el impacto de cualquier prueba omitida.
- [ ] Se han revisado las fronteras navegador/servidor, el tratamiento de datos privados y la compatibilidad de las rutas anteriores cuando corresponda.
- [ ] La documentación coincide con el comportamiento comprobado. El tablero identifica responsable y evidencia. Las decisiones que cambian la experiencia propuesta tienen una justificación enlazada.
- [ ] Se ha verificado la limpieza de procesos y recursos temporales propios. Los servicios preexistentes se conservan.

### Comandos existentes para elegir según el cambio

Ejecutar desde la raíz con pnpm. Los nombres Nx actuales usan `@neural/`. Los imports públicos usan `@neuralangular/`. En [el proyecto API](../../packages/api/project.json), `test` ejecuta primero `build` y `typecheck`. La prueba externa necesita npm, tar y Chromium de Playwright.

```bash
# Contratos, servidor, cliente, tipos, pruebas Node, consumo del tarball e instalación limpia
pnpm nx run @neural/angular-api:build
pnpm nx run @neural/angular-api:typecheck
pnpm nx run @neural/angular-api:test
pnpm nx run @neural/angular-api:external-check
pnpm nx run @neural/angular-api:consumer-check

# Regresión del servidor y de su superficie pública
pnpm nx run @neural/angular-ssr:test
pnpm nx run @neural/angular-ssr:api-check
pnpm nx run @neural/angular-ssr:external-check

# Adaptadores, verificador y aplicación de ejemplo
pnpm nx run @neural/angular-adapters:test
pnpm nx run angular-ssr:build
pnpm nx run angular-ssr:e2e
pnpm nx run angular-ssr:verify

# Documentación pública
pnpm nx run site:typecheck
```

Consultar los objetivos de [SSR](../../packages/ssr/project.json), [adaptadores](../../packages/adapters/project.json), [ejemplo](../../examples/angular-ssr/project.json) y [sitio](../../apps/site/project.json). El informe actual del ejemplo se genera en `dist/examples/angular-ssr-verify-report.json`. No usar archivos efímeros de `dist/` como único registro de una entrega.

### Plantilla para cada cierre

Guardar una nota breve bajo este apartado o enlazar desde la fila un informe duradero con estos campos.

```md
### HU-API-XXX · Título
- Fecha, responsable y revisión
- Estado y referencia del cambio
- Archivos y decisiones de diseño
- Criterio → prueba → resultado observado
- Comandos, versiones y entorno
- Evidencia de la demostración o informe de CI
- Limitaciones, pruebas omitidas y motivo
- Procesos temporales y limpieza
- Historias desbloqueadas o condición pendiente
```

<a id="cierre-001"></a>

### HU-API-001 · Decisiones y prueba de referencia

- **27 de diciembre de 2026 · Codex.** Revisados los cuatro criterios con el [ADR-001](../architecture/angular-api-adr-001.md), la [prueba privada](../../fixtures/api-architecture) y los [datos de producto](../../fixtures/api-architecture/product.json). La entrada raíz permanece universal y la lectura Angular se separa en `/angular`.
- **Evidencia.** El tarball privado compiló desde Node y Angular AOT. Se verificaron los seis errores de tipos esperados, el servidor Express, el interceptor, la cancelación y el rechazo de datos inválidos en Chromium. Frente al control, Mini añadió 4 982 bytes gzip y la variante clásica 26 193. Pasaron SSR, API pública, consumidor externo de SSR y adaptadores con `neural-verify`. Los comandos y versiones figuran en el ADR.
- **Límites.** El prototipo cubre la lectura de referencia en Angular 22. El paquete instalable, las pruebas del cliente definitivo y la ejecución local SSR corresponden a historias posteriores. Se cerraron los servidores y navegadores temporales de la prueba.
- **Traspaso.** La decisión de 001 dejó preparada [HU-API-002](#hu-api-002) con [archivos previstos y formato de contrato](../architecture/angular-api-adr-001.md#traspaso).

<a id="cierre-002"></a>

### HU-API-002 · Contrato universal y tipos

**27 de diciembre de 2026 · Codex · Hecha.** Se creó [`@neuralangular/angular-api`](../../packages/api/README.md) en versión privada 0.0.0, con ESM y declaraciones TypeScript. La instalación filtrada pasó con `--offline --frozen-lockfile --ignore-scripts`. El paquete se registró en el workspace y en las referencias raíz de TypeScript.

| Criterio | Prueba y resultado |
| --- | --- |
| Inferencia y rechazos | [Prueba de tipos](../../packages/api/tests/types.ts) contra las declaraciones compiladas, sin alias. Compilaron los casos válidos y se comprobaron 23 errores esperados, incluidos cambio de parámetro, campos de consulta incompatibles, cuerpo en GET/HEAD y respuesta de manejador con precio de texto |
| URLs y validación de datos | [9 pruebas Node](../../packages/api/tests/contract.test.mjs) superadas, sin omisiones. Cubren la raíz ESM, plantillas inválidas, codificación, consultas, transformaciones y rechazo de datos no JSON o alterados |
| Consumo de paquete | [Prueba de tarball](../../fixtures/api-architecture/check.mjs) con `--api` superada. Se compilaron los ejemplos del README y el mismo contrato en Node y Angular AOT. Chromium confirmó el interceptor, la cancelación, la recuperación tras 404 y el rechazo de un 200 incompatible. Sin Express, SSR ni código de servidor en el cliente |
| Regresiones | Pasaron los cuatro objetivos Nx del paquete y `pnpm nx run @neural/angular-ssr:test`. También se repitió el experimento de 001 sin `--api` y conservó las medidas originales |

**Medición.** Windows x64, Node 26.3.0, pnpm 11.6.0, TypeScript 6.0.3, Angular 22.3.3, CLI 22.2.8, Express 4.22.2, Zod 4.6.7 y Chromium 149.0.7827.55. El control pesa 141 254 bytes JS y 45 755 gzip. El contrato real con Mini pesa 159 381 bytes JS y 51 731 gzip en esta aplicación. El incremento de 5 976 bytes gzip incluye el validador. Es una medición del ejemplo completo.

**Límites y limpieza.** El consumidor comparte dependencias del workspace. La instalación independiente corresponde a 008. No se publicó en npm. Los procesos Express y Chromium de prueba terminaron y se quitaron sus directorios temporales. Se conservó el servidor del sitio que ya estaba en ejecución.

**Siguientes historias.** [003](#hu-api-003) y [004](#hu-api-004) pueden utilizar [la misma operación](../../packages/api/tests/product.ts) y el [traspaso del ADR](../architecture/angular-api-adr-001.md#implementacion-002). Coordinar las exportaciones de `packages/api/package.json`. La integración de 005 depende de ambas.

<a id="cierre-003"></a>

### HU-API-003 · Manejador y montaje HTTP

**27 de diciembre de 2026 · Claude · Hecha.** Se añadió la entrada [`/server`](../../packages/api/README.md#server) con `defineHandler` y `mountApi`. El paquete SSR no cambia. El árbol de trabajo parte de `1f51410` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Registro por plantilla, `405` y `Allow` | GET y DELETE con distinto nombre de parámetro comparten un registro. POST, PUT y OPTIONS reciben `405` y `Allow: GET, DELETE`. Siete URLs ajenas llegan al manejador final, que representa a Angular |
| Reutilización de SSR y validación | `%zz`, UTF-8 inválido y cinco consultas incorrectas devuelven `400` sin ejecutar el manejador. El esquema del cuerpo se ejecuta una vez. Se conservan `413` y `403` |
| `400`, `404` y `500` diferenciados | Cinco fallos de contrato, uno de ellos de un proveedor, y un error inesperado producen el mismo cuerpo genérico con `requestId`. El registro de los fallos de contrato no contiene la carga |
| HTTP, Fetch, cancelación y convivencia | Desconexión real del cliente, `504` por tiempo, diagnóstico con `express.json()` previo y rutas Express y Neural anteriores en el mismo servidor. La misma ruta responde a `Request` sin Express |

Las [pruebas de servidor](../../packages/api/tests/server.test.mjs) son 11 y se suman a las 9 de 002. Los [tipos](../../packages/api/tests/server-types.ts) incluyen cinco errores esperados. Al alterar ocho puntos del código compilado, las pruebas detectaron las ocho alteraciones.

**Revisión de 001 y 002.** Se repitieron sus pruebas y coincidieron los resultados y los bytes publicados. `external-check` fallaba desde Git Bash porque GNU tar interpreta `C:` como un equipo remoto. Ahora usa rutas relativas y también carga la entrada `/server` empaquetada.

**Comandos.** `test` y `external-check` de `@neural/angular-api`. `test` y `api-check` de `@neural/angular-ssr`. Windows x64, Node 26.3.0, pnpm 11.6.0, TypeScript 6.0.3 y Express 4.22.2.

**Límites.** No se probó Express 5 ni el servidor del ejemplo Angular, que corresponde a 005. Los servidores de prueba se cierran al terminar cada caso.

**Siguientes historias.** 005 depende también de [004](#cierre-004).

<a id="cierre-004"></a>

### HU-API-004 · Cliente Angular y recurso reactivo

**27 de diciembre de 2026 · Claude · Hecha.** Se añadió la entrada [`/angular`](../../packages/api/README.md#angular-client) con `apiResource` y `toApiError`. El árbol de trabajo parte de `1f51410` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Interceptores, carga, valor, error y recarga | El interceptor ve cada petición. La recarga conserva el valor hasta recibir el nuevo. Comprobado con `HttpTestingController` y en Chromium |
| Cambio de A a B y destrucción | A se cancela y su valor no aparece bajo B. Destruir el inyector propietario o el recurso cancela la petición. En Chromium, el servidor observa la desconexión |
| Validación del JSON recibido | Precio de texto, campo adicional y cuerpo vacío con estado 200 producen `contract`. Un 404 produce `http` con código e identificador. Una conexión cerrada produce `network` |
| Pruebas de Angular, tipos y ausencia de mutaciones | 13 pruebas con las utilidades HTTP de Angular y siete errores de tipos esperados. POST, PUT, PATCH, DELETE y HEAD se rechazan antes de enviar |

Las [pruebas del cliente](../../packages/api/tests/angular.test.mjs) elevan el total del paquete a 33. Al alterar nueve puntos del código compilado, una alteración pasó inadvertida. Se corrigió la prueba correspondiente y ahora se detectan las nueve.

**Medición.** El ejemplo con `apiResource` pesa 160 719 bytes JS y 52 143 gzip, 412 bytes gzip más que el ejemplo de 002. La página de prueba también distingue los errores, por lo que la cifra incluye su plantilla. El control no cambia.

**Comandos.** `test` y `external-check` de `@neural/angular-api`, y el experimento de 001 sin `--api`. Windows x64, Node 26.3.0, pnpm 11.6.0, TypeScript 6.0.3, Angular 22.3.3 y Chromium 149.0.7827.55.

**Límites.** Solo se probó Angular 22.3.3. El mínimo declarado, 22.0.0, corresponde a 008. No se probó la ejecución en SSR, que corresponde a 010.

**Siguientes historias.** [005](#hu-api-005) puede empezar. Revisar antes [los pendientes del servidor](../architecture/angular-api-adr-001.md#implementacion-003), en particular la copia única de `NeuralApiError`.

<a id="cierre-005"></a>

### HU-API-005 · Producto de extremo a extremo

**27 de diciembre de 2026 · Claude · Hecha.** El [ejemplo Angular SSR](../../examples/angular-ssr/src/server.ts) muestra una ficha de producto con el contrato y otra equivalente escrita con Express. La [comparación](../architecture/angular-api-express-comparison.md) reúne las cifras. El árbol de trabajo parte de `1f51410` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Ficha y servidor de datos local | Carga, éxito, ausencia, error y reintento comprobados en Chromium. La fuente está en memoria y no usa red ni cuentas |
| Demostración A1 | `42` devuelve el JSON acordado. El identificador inexistente devuelve 404 y la página deja de mostrar el producto anterior |
| Demostración A2 | Renombrar el parámetro produce avisos en el servidor y en la página. La medición falla si desaparecen |
| Demostración A3 | El servidor responde 500 sin enviar el precio de texto. La página rechaza ese precio cuando llega con estado 200. Ninguna lo muestra |
| Comparación con Express | Las dos versiones pasan los mismos seis casos de navegador. Se registraron URL, tipos, archivos y tamaño |
| Convivencia | `/api/public-profile`, `/api/ai/chat` y `/docs` responden en el mismo proceso que el contrato |
| Escaneo del resultado compilado | `verify` y la prueba del secreto cubren las páginas y operaciones nuevas. No hay código de servidor en el navegador |

La suite de navegador del ejemplo pasa de 17 a 30 pruebas. La medición detectó las tres alteraciones hechas a propósito: tipo del parámetro en el servidor, tipo del parámetro en la página y URL repetida. Al duplicar la copia de `NeuralApiError`, el 404 se convirtió en 500 y fallaron dos pruebas.

**Comandos.** `typecheck`, `lint`, `verify`, `e2e` y `api-comparison` de `angular-ssr`, y `test` de `@neural/angular-api`. Windows x64, Node 26.3.0, pnpm 11.6.0, TypeScript 6.0.3, Angular 22.3.3, Express 4.22.2 y Chromium 149.0.7827.55.

**Límites.** `angular-ssr:vercel-check` no termina en este equipo porque Windows impide renombrar la carpeta `.vercel/output` existente. Los mismos pasos pasan con otra carpeta de salida. Las páginas nuevas se renderizan en el navegador, porque la lectura en SSR corresponde a 010.

**Siguientes historias.** [006](#hu-api-006) y [007](#hu-api-007) pueden empezar por separado y usar este ejemplo.

<a id="cierre-006"></a>

### HU-API-006 · Escritura explícita y errores

**28 de diciembre de 2026 · Claude · Hecha.** El contrato declara el estado de éxito, las respuestas sin cuerpo y los errores de negocio. La entrada `/angular` añade `apiMutation`. El ejemplo permite crear productos en `/products/new`. El árbol de trabajo parte de `1f51410` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| `POST /api/products` en un almacén aislado | El almacén empieza vacío, vive en el proceso y no modifica los productos de muestra. Nombre y precio se validan antes de escribir |
| Declaración de éxito, errores y ausencia de cuerpo | [Documentada](../../packages/api/README.md#writes-success-status-and-business-errors) y comprobada con 201, 204 y 409 por HTTP |
| Una acción, un envío | En Chromium, abrir la página, hidratar, recargar la lista y recargar la página no escriben. Enviar el formulario escribe una vez. `apiMutation` falla sin enviar en una plantilla, un `computed`, un `effect` o durante SSR |
| Sin reintentos automáticos | Seis respuestas fallidas distintas producen una sola petición cada una |
| Rechazos sin escritura | 400, 415, 413, 403 y 429 comprobados en el paquete y en el ejemplo. El 429 incluye `Retry-After`. El almacén no cambia en ningún caso |

El paquete pasa de 33 a 45 pruebas y el ejemplo de 30 a 34 en el navegador. Al alterar doce puntos del código compilado, las pruebas detectaron los doce. El consumidor empaquetado descubrió que `response: undefined` compilaba sin el estado 204 cuando la aplicación no activa `exactOptionalPropertyTypes`. Se corrigió.

**Medición.** El consumidor de solo lectura pesa 161 194 bytes JS y 52 336 gzip, 193 bytes gzip más que en 004. La medición de 005 pasó a contar todos los archivos que descarga cada página, porque el código del cliente ahora se comparte. La [comparación](../architecture/angular-api-express-comparison.md) recoge las cifras nuevas.

**Comandos.** `typecheck`, `test` y `external-check` de `@neural/angular-api`. `typecheck`, `lint`, `verify`, `e2e` y `api-comparison` de `angular-ssr`. Windows x64, Node 26.3.0, pnpm 11.6.0, TypeScript 6.0.3, Angular 22.3.3, Express 4.22.2 y Chromium 149.0.7827.55.

**Límites.** Las pruebas unitarias desactivan la protección XSRF de Angular porque su DOM simulado no tiene cookies. Las de Chromium usan la configuración normal. El almacén y el límite de peticiones del ejemplo son locales a cada proceso. No hay claves de idempotencia.

**Siguientes historias.** [007](#hu-api-007) puede empezar y debe incluir en el catálogo el estado y los códigos de error.

<a id="cierre-007"></a>

### HU-API-007 · Catálogo determinista y registro

**28 de diciembre de 2026 · Claude · Hecha.** El comando `neural-api` busca los archivos `*.api.ts` de `src/server` y genera el registro que recibe `mountApi` y un catálogo JSON. Añadir o retirar una operación solo requiere cambiar su archivo. El árbol de trabajo parte de `1f51410` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Convención e integración | Nx genera antes de `build` y `typecheck`, y observa durante `serve`. Angular CLI usa un script. `mountApi` sigue aceptando una lista manual |
| Registro de servidor y metadatos | El catálogo contiene ID, método, ruta, estado y códigos de error, con `version: 1`. Un archivo que termina el proceso al cargarse se cataloga sin ejecutarse |
| Orden, altas, cambios y bajas | Los mismos archivos creados en orden inverso generan los mismos bytes. Con `ng serve`, una ruta nueva responde, cambia de URL y desaparece sin reiniciar |
| Diagnósticos | IDs repetidos, colisiones de método y URL, y plantillas ambiguas nombran los dos archivos. No se escribe nada |
| Aislamiento del navegador | La lista de archivos que Angular incluye en el navegador no contiene `src/server` ni las entradas de servidor. Al importar el registro desde una página, la comprobación falla |
| Tres compilaciones | Dos compilaciones limpias en copias distintas generan el mismo registro y catálogo. En la tercera, sin `product-store.api.ts`, `/api/products` deja de responder como API |

El paquete pasa de 45 a 50 pruebas. El ejemplo mantiene las 34 del navegador. Se alteraron nueve puntos del código compilado: ocho se detectaron y el noveno, el orden de los códigos de error, llevó a reforzar una prueba que ahora también lo detecta. El consumidor empaquetado ejecuta el comando con un contrato que solo distribuye declaraciones. El tamaño del cliente no cambia respecto a 006.

**Comandos.** `typecheck`, `test` y `external-check` de `@neural/angular-api`. `typecheck`, `lint`, `verify`, `e2e`, `api-comparison` y `api-catalog-check` de `angular-ssr`. Windows x64, Node 26.3.0, pnpm 11.6.0, TypeScript 6.0.3 y Angular 22.3.3.

**Límites.** Un `defineHandler` fuera de un archivo `.api.ts` no se registra ni produce un aviso. La instalación desde cero corresponde a 008.

**Siguientes historias.** [008](#hu-api-008) puede empezar.

<a id="cierre-008"></a>

### HU-API-008 · Instalar y migrar una ruta real

**28 de diciembre de 2026 · Claude · Hecha.** El paquete se instala con npm en aplicaciones nuevas fuera del repositorio. Una ruta Express pasa al contrato y vuelve a Express sin cambiar su URL. El trabajo parte de `12574f1` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Paquetes sin alias | `npm pack` y `npm install` en una carpeta temporal del sistema. Las cuatro entradas se resuelven dentro de ese `node_modules` y las rutas internas están bloqueadas. Las declaraciones compilan con `NodeNext` y `preserve`, sin `skipLibCheck` |
| CSR | Sin Neural SSR, Express ni entrada de servidor. Compila y muestra un dato válido. Una respuesta con el precio en texto muestra error |
| SSR | El HTML del servidor contiene el producto. El componente llama a la API por HTTP |
| Matriz de versiones | Mínima y más reciente, en la tabla siguiente |
| Montaje, orden y convivencia | Montaje manual y después generado, encima de `express.json()`. El middleware previo se aplica y las rutas sin migrar siguen respondiendo en cada paso |
| Demostración B | Dos generaciones dan los mismos bytes. Un clic produce una petición y un producto. Repetir el nombre no escribe. Al borrar el archivo, la operación desaparece |
| Reversión | Al retirar la ruta del registro, responde el manejador Express que seguía debajo, con la misma URL y el mismo JSON |
| Datos simulados | `mockResponse` rechaza una muestra que el cliente no aceptaría e indica el campo. `mockError` coincide con la respuesta real del servidor |

| Aplicación | Node | Angular | CLI y SSR | TypeScript | Express | Neural SSR |
| --- | --- | --- | --- | --- | --- | --- |
| Mínima | 22.22.3 | 22.0.0 | 22.0.0 | 6.0.2 | 4.22.2 | 0.3.0 de npm |
| Más reciente | 26.3.0 | 22.3.4 | 22.3.2 | 6.0.3 | 5.3.0 | 0.3.0 local |

El paquete pasa de 50 a 55 pruebas. Se alteraron ocho puntos de la entrada de pruebas: siete se detectaron y el octavo, el texto del estado, llevó a reforzar una prueba que ahora también lo detecta. El tamaño del cliente no cambia respecto a 007.

**Hallazgos.** Nx define `NODE_PATH` hacia los paquetes del monorepo, y las aplicaciones de prueba los encontraban. La comprobación retira esa variable. Además, `ng test` simula un navegador y la protección de Neural SSR impide cargar ahí un manejador. La guía propone un comando de Vitest aparte, en entorno Node.

**Comandos.** `typecheck`, `test` y `consumer-check` de `@neural/angular-api`, y la prueba de `external-check`. `typecheck` de `angular-ssr`. Windows x64, npm 11.16.0 y Chromium 149.0.7827.55.

**Límites.** Se probaron dos conjuntos de versiones, no todas las combinaciones. No se probó Node 24. `consumer-check` no está en la integración continua, necesita el registro de npm y tarda unos dos minutos y medio. En Windows, `ng build` terminó a veces con un cierre nativo (`0xC0000005`), también fuera de la comprobación: 1 de 94 compilaciones con Node 26.3.0 y ninguna de 64 con Node 22.22.3. La causa no está identificada. El script reintenta una vez solo en ese caso y muestra un aviso. No se midió si el navegador repite la lectura al hidratar, que corresponde a 011. El paquete sigue sin publicarse.

**Siguientes historias.** [009](#hu-api-009) continúa la línea de SSR. 012, 013, 015, 016 y 018 también pueden empezar.

<a id="cierre-009"></a>

### HU-API-009 · Autorizar por operación

**28 de diciembre de 2026 · Claude · Hecha.** Una operación marcada como protegida exige identificar a quien llama y autorizarlo antes de ejecutar el manejador. El trabajo parte de `245f4bd` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| `401/403/200` | Anónimo, usuario sin el rol, usuario de otra organización y usuario autorizado. Solo el último ejecuta el manejador |
| Sin política disponible | No compila. En JavaScript, falla al definir la ruta. Si la política lanza un error inesperado, responde 500 sin ejecutar el manejador ni mostrar el detalle |
| Resultados dudosos | Siete valores que no son una identidad dan 401 y seis que no son `true` dan 403 |
| Identidad en el cuerpo | `authenticate` no recibe el cuerpo. Un `userId` ajeno no cambia quién llama |
| Concurrencia | 40 peticiones simultáneas por Express, de dos usuarios contra dos organizaciones, detenidas a la vez en los dos pasos de la política. 20 autorizadas y 20 denegadas, cada una con sus datos |
| Integración con la aplicación | Con la cookie de la petición y con `req.user` de un middleware de Express |
| Orden | Origen, cuota, límites del cuerpo, identidad, validación y permiso, comprobados con las funciones que se ejecutan en cada caso |
| Tiempo agotado | Si la política termina tarde, el manejador no se ejecuta |

El paquete pasa de 55 a 63 pruebas. Se alteraron veinte puntos del código: diecinueve se detectaron y el último, una marca indeterminada en el catálogo, llevó a corregir su prueba, que ahora también lo detecta.

**Cambio en el catálogo.** `api.catalog.json` añade `protected` a cada operación. El del ejemplo SSR se regeneró y sus tres operaciones siguen abiertas.

**Comandos.** `typecheck`, `test`, `external-check` y `consumer-check` de `@neural/angular-api`. `build`, `typecheck` y `e2e` de `angular-ssr`, con 34 pruebas correctas. Las tres aplicaciones externas pasan, también la mínima con Neural SSR 0.3.0 de npm, pero ninguna tiene una operación protegida. El cliente de referencia crece 40 bytes, 14 comprimidos, por la comprobación de la marca. Windows x64 y Node 26.3.0.

**Límites.** El middleware de la prueba imita a Passport, que no se instaló. El ejemplo SSR no tiene cuentas, así que no se probó en navegador un inicio de sesión. La cuota no puede contar por usuario. Durante el renderizado, el componente sigue llamando por HTTP y no reenvía la cookie por sí solo, lo que corresponde a 010. El paquete sigue sin publicarse.

**Siguientes historias.** [010](#hu-api-010) puede empezar. 012, 013, 015, 016 y 018 también.

<a id="cierre-010"></a>

### HU-API-010 · Resolver lecturas locales durante SSR

**28 de diciembre de 2026 · Claude · Hecha.** Al renderizar una página, las lecturas registradas se resuelven dentro del proceso con la misma ruta que por HTTP. El trabajo parte de `055a9c7` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Misma respuesta por HTTP y en local | 17 casos: éxito, error de negocio, excepción, resultado inválido, parámetros y consulta inválidos, tiempo agotado, cuota, 401, 403 y 200. Coinciden estado, cuerpo y las cabeceras comparadas |
| Cada política, una vez | En cada caso, el mismo número de autenticaciones, autorizaciones y ejecuciones por ambas vías. En local, cero peticiones HTTP |
| Se conserva HTTP | Sin petición de página, sin contexto, operación excluida, otro origen, otro formato, escritura y URL sin registrar o sin lectura |
| Cancelación y tiempo | Al dejar la lectura, al destruir la página, al irse el cliente y con el tiempo máximo de `HttpClient` |
| Sin repetir tras un fallo | Una ruta que falla se ejecuta una vez. En el ejemplo, un producto que falla en las lecturas impares muestra el error y la siguiente petición a la API funciona |
| Aislamiento | 12 páginas renderizadas a la vez para dos usuarios, detenidas mientras se identifican. Cada HTML contiene solo a su usuario |
| Servidor fuera del cliente | `/ssr` no importa código de `/server`, y las entradas del navegador no importan ninguna de las dos |
| Caché de la página | Una lectura protegida cambia la página a `private, no-store` y retira las cabeceras de caché compartida. Una abierta no la modifica |

El paquete pasa de 63 a 70 pruebas. Se alteraron veinticinco puntos del código: veintiuno se detectaron y los otros cuatro llevaron a reforzar las pruebas, que ahora también los detectan.

**Hallazgo.** Angular CLI compila la configuración de servidor y `server.ts` en archivos separados. La primera versión importaba las rutas en ambas y cada copia tenía su propio estado. Lo detectó la prueba del ejemplo. Ahora `server.ts` entrega sus rutas con cada página y solo queda una copia.

**Comandos.** `typecheck`, `test`, `external-check` y `consumer-check` de `@neural/angular-api`. `build`, `typecheck`, `lint`, `verify` y `e2e` de `angular-ssr`, con 37 pruebas correctas. `consumer-check` usa la lectura local en las dos aplicaciones con servidor, también con Angular 22.0.0: una petición HTTP por página antes, ninguna después, y de nuevo una al volver a Express. En `ng serve` se comprobó a mano la página y el estado compartido. El cliente de referencia no crece. Windows x64 y Node 26.3.0.

**Límites.** El middleware de Express no se ejecuta en una lectura local y excluir las operaciones que dependen de él es responsabilidad de la aplicación. Las cabeceras que ese middleware añade a la respuesta tampoco aparecen. El navegador repite la lectura al iniciar la página, lo que corresponde a 011. No se midió la diferencia de tiempo. No se probó desplegado en Vercel. El paquete sigue sin publicarse.

**Siguientes historias.** [011](#hu-api-011) puede empezar. 012, 013, 015, 016 y 018 también.

<a id="cierre-011"></a>

### HU-API-011 · Hidratar sin duplicar la lectura pública

**28 de diciembre de 2026 · Claude · Hecha.** Una lectura marcada con `public: true` se ejecuta una vez en el servidor y el navegador empieza con su resultado. El trabajo parte de `68c7239` con cambios locales sin confirmar.

Visita a una página en Chromium, con la aplicación externa instalada desde paquetes:

| Versión | Peticiones HTTP | Ejecuciones del manejador |
| --- | --- | --- |
| Antes: contrato sin marca, leído por HTTP | 2 | 2 |
| Después: `public: true` y lectura local | 0 | 1 |

| Criterio | Prueba y resultado |
| --- | --- |
| Solo lecturas públicas | Una operación abierta, una protegida, un 404 y un 500 no aparecen en el estado de la página. Tampoco cuando la aplicación pide a Angular incluir respuestas privadas o con credenciales |
| Clave | Método, ruta y consulta. El manejador público no recibe cookies, idioma, otras cabeceras ni IP, así que la respuesta no puede variar por algo que falte en la clave |
| Dos cuentas | Ocho visitas simultáneas en Chromium con dos usuarios. Cada HTML tiene solo su cuenta, el estado transferido no tiene ninguna y la página es `private, no-store` |
| Navegación posterior | Ir a otro producto y volver al primero envía una petición en cada caso |
| Error | No se transfiere. El navegador lo pide de nuevo |
| Caché por HTTP | Un éxito público lleva su política. Los errores y las demás operaciones siguen en `private, no-store` |

El paquete pasa de 70 a 72 pruebas. Se alteraron trece puntos del código y las pruebas detectaron los trece.

**Hallazgo.** Angular 22.0.0 copia a la página cualquier respuesta correcta, aunque sea `no-store`. Las versiones 22.1.0 y posteriores revisadas ya no lo hacen. Por eso la decisión se toma en el contrato y no en la cabecera. Afecta también a llamadas de `HttpClient` ajenas a este paquete, que no se modifican.

**Comandos.** `typecheck`, `test`, `external-check` y `consumer-check` de `@neural/angular-api`. `build`, `typecheck`, `lint`, `verify` y `e2e` de `angular-ssr`, con 41 pruebas correctas. Las cifras de la visita son iguales con Angular 22.3.4 y 22.0.0. El cliente de referencia crece 122 bytes, 33 comprimidos. Windows x64 y Node 26.3.0.

**Límites.** Marcar como pública una operación es responsabilidad de quien escribe el contrato: el paquete quita los datos de la petición, pero no los que el manejador obtenga por otra vía. Una lectura privada desaparece un momento al iniciar la página, hasta que el navegador la recibe. Los datos transferidos tienen la antigüedad del HTML. No se probó con una CDN real ni desplegado en Vercel.

**Siguientes historias.** 012, 013, 015, 016 y 018 pueden empezar. 014 espera a 012 y 013.

<a id="cierre-012"></a>

### HU-API-012 · Usar el catálogo desde neural-verify

**28 de diciembre de 2026 · Claude · Hecha.** `neural-verify` lee el catálogo generado y dice, para cada operación, si está comprobada, parcial, omitida o fallida, y por qué. El trabajo parte de `e9df3da` con cambios locales sin confirmar.

Demostración D, sobre la compilación del ejemplo:

| Ejecución | Resultado | Código de salida |
| --- | --- | --- |
| Configuración del ejemplo | 4 de 4 operaciones comprobadas | 0 |
| La misma, con un contrato que espera `price` como texto | `products.get` falla en `api.contract` y el informe nombra el campo `price` | 1 |

| Criterio | Prueba y resultado |
| --- | --- |
| Catálogo y configuración | Una muestra se asocia a su operación por método y ruta. Las rutas externas conservan sus comprobaciones. Sin catálogo no se descubre nada. Un catálogo ausente, dañado, de otra versión o distinto del contrato termina con código 2 |
| Sin escrituras al descubrir | Sin muestras, el servidor de prueba no registra ninguna escritura y todas las peticiones son GET. Cada omisión explica qué falta |
| Datos contra el esquema | Se detectan un tipo incorrecto, un campo no declarado, otro estado y un error no declarado. Sin contratos, una operación con datos queda como parcial |
| Acceso | Una lectura protegida que responde sin identidad falla, aunque no tenga muestra |
| Informes | Texto y JSON con ID, método, estado y motivo, y códigos 0, 1 y 2. Los valores recibidos y la cookie de prueba no aparecen, aunque el validador los incluya en su mensaje |

Hay 15 pruebas nuevas. Se alteraron trece puntos del código y las pruebas detectaron los trece, cuatro de ellos después de reforzarlas.

**Comandos.** `test`, `lint`, `typecheck` y `external-check` de `@neural/angular-adapters`. `verify`, `lint` y `typecheck` de `angular-ssr`. La carga de los contratos del ejemplo como archivos TypeScript se probó con Node 26.3.0 y 22.22.3. Windows x64.

**Límites.** Una muestra de escritura sí ejecuta la escritura: quien la añade debe usar datos y servicios de prueba. Comprobada significa que las muestras enviadas cumplen el contrato, no que lo cumpla cualquier dato. El ejemplo carga sus contratos con un archivo propio, porque los paquetes del repositorio no están instalados en él. El paquete de adaptadores pide ahora Node 22.15 o posterior.

**Siguientes historias.** 013, 015, 016 y 018 pueden empezar. 014 espera a 013.

<a id="cierre-013"></a>

### HU-API-013 · Exportar OpenAPI

**28 de diciembre de 2026 · Claude · Hecha.** `neural-api --openapi` escribe un documento OpenAPI 3.1 a partir de los contratos. El trabajo parte de `8a5c007` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Partes exportadas | Plantillas, parámetros, consultas, cuerpos, estados, errores declarados, respuestas y acceso. Dos plantillas de la misma URL con nombres distintos se unen en una |
| Herramienta independiente | `@seriousme/openapi-schema-validator` acepta los documentos de prueba. Ajv compara los esquemas con peticiones reales al servidor: lo que el documento acepta, el servidor también, y lo que rechaza recibe 400 |
| Instantánea estable | El orden de los contratos no cambia el resultado. El documento del ejemplo está en el repositorio y `--check` falla si queda desactualizado, falta una operación o sobra |
| No representable | Fechas y tipos propios quedan sin esquema. Transformaciones, recortes, comprobaciones propias y reglas entre campos aparecen con su operación y su campo |
| Información privada | El documento no contiene rutas de archivos ni el texto de los errores internos |

En el ejemplo se describen las cuatro operaciones y hay un aviso: `products.create` recorta los espacios de `name` antes de comprobarlo.

Hay 10 pruebas nuevas y el paquete pasa a 82. Se alteraron 18 puntos del código y las pruebas detectaron los 18, tres de ellos después de reforzarlas.

**Comandos.** `typecheck`, `test`, `external-check` y `consumer-check` de `@neural/angular-api`. `api-catalog-check`, `build`, `verify`, `lint` y `typecheck` de `angular-ssr`. Windows x64 y Node 26.3.0.

**Límites.** Las comprobaciones propias y los recortes solo se detectan en esquemas de Zod 4. Los títulos, descripciones y ejemplos de los esquemas se publican tal como están. El módulo que lista los contratos se mantiene a mano, aunque el comando avisa si no coincide con las rutas. No se generaron clientes en otros lenguajes a partir del documento.

**Siguientes historias.** [014](#hu-api-014), 015, 016, 017 y 018 pueden empezar.

<a id="cierre-014"></a>

### HU-API-014 · Documentar y evaluar la publicación

**28 de diciembre de 2026 · Claude · Hecha.** Las guías explican qué se puede instalar, qué ocurre por defecto y qué se puede cambiar. La [evaluación](../architecture/angular-api-release-evaluation.md) recomienda `0.1.0` experimental y enumera lo que falta para publicarla. El trabajo parte de `7aecc5b` con cambios locales sin confirmar.

| Criterio | Prueba y resultado |
| --- | --- |
| Guías y referencia | [Paquete](../../packages/api/README.md#requirements-and-defaults) con requisitos, valores predeterminados y opciones. [Migración](../api/migrate-from-express.md#5-check-it-in-ci) con acceso, comprobación en CI y OpenAPI. `/ssr` y `/security` lo presentan como experimental y sin publicar |
| Ejemplos compilados | Los ejemplos `ts` del paquete se compilan juntos en `external-check`. `docs.test.mjs` compila los fragmentos `js` y los de la guía, y compara cuatro archivos con los de la aplicación de prueba. `/ssr` lee esos mismos archivos |
| Resultados A–D | Se repitieron las cuatro demostraciones. Resultados y comandos en la [evaluación](../architecture/angular-api-release-evaluation.md#resultados-de-las-demostraciones) |
| Comparación con Express | Medida de nuevo: 65 líneas frente a 86, una URL frente a dos y 2 359 bytes gzip más con el contrato |
| Versión y compatibilidad | Política e intervalos registrados. `package.json` declara Node 22.22.3 o posterior |

**Comandos.** `test`, `external-check` y `consumer-check` de `@neural/angular-api`. `e2e`, `verify` y `api-comparison` de `angular-ssr`. `test` de `@neural/angular-adapters`. `typecheck`, `lint` y `build` de `site`. Windows x64 y Node 26.3.0.

**Límites.** En los fragmentos se comprueban las importaciones, los nombres exportados y las opciones, no los nombres que pertenecen a la aplicación del lector. No se publicó nada en npm ni se creó el flujo de publicación.

**Siguientes historias.** [015](#hu-api-015), 016, 017 y 018 pueden empezar. No son necesarias para publicar.
