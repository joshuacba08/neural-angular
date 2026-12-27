# Gestión de Estado

Este documento fija cómo se guarda y se cambia el estado en los paquetes de Neural Angular. No hay librería de estado (ni NgRx, ni NGXS, ni Elf): todo se construye con los Signals de Angular y su inyección de dependencias. Lo que sigue describe el patrón que ya usan `NeuralThemeService`, `NeuralMobileService` y `NFlowStore`, y las reglas para el código nuevo.

---

## 1. Dónde vive cada estado

Elige el nivel más bajo que cubra a todos los que leen ese estado.

| Nivel | Cuándo | Cómo | Ejemplo |
|---|---|---|---|
| **Componente** | Solo lo usa el componente y su plantilla. | `signal`, `computed`, `linkedSignal`, `model()` dentro del componente. | Estados de menús y popovers en [`editor-root.component.ts`](../../packages/editor/src/components/editor-root.component.ts) |
| **Clase de estado del componente** | El componente tiene bastante lógica de estado y se quiere probar sin Angular. | Una clase sin `@Injectable` que recibe los inputs como `Signal<T>` en el constructor; el componente la crea con `new`. | `SalesPresenter`, `MemberSelection` y `AlbumNavigator` en [`templates/blocks`](../../templates/blocks) (ver §2.1) |
| **Store por instancia** | Lo comparten un componente raíz y sus hijos, y puede haber varias instancias en la misma página. | `@Injectable()` **sin** `providedIn`, registrado en `providers` del componente raíz; los hijos usan `inject()`. | [`NFlowStore`](../../packages/flow/src/store/flow.store.ts), registrado en [`flow.component.ts`](../../packages/flow/src/components/flow/flow.component.ts) |
| **Servicio de aplicación** | Hay una sola copia por aplicación (tema, teclado móvil, colas de overlays). | `@Injectable({ providedIn: 'root' })`. | [`NeuralThemeService`](../../packages/ui/src/theme/theme.service.ts), [`NeuralMobileService`](../../packages/mobile/src/mobile.service.ts) |
| **Estado del servidor** | Datos que se calculan en el render SSR y el cliente necesita al hidratar. | Transfer Cache HTTP o `TransferState` (ver §5). | [`route-pages.ts`](../../examples/angular-ssr/src/app/route-pages.ts) |

Un store por instancia nunca debe ser `providedIn: 'root'`: dos `<n-flow>` en la misma página compartirían nodos.

---

## 2. Anatomía de un store

```ts
import { Injectable, computed, signal } from '@angular/core';
import { addItem, removeItem, type Item } from './items.js'; // funciones puras

@Injectable()
export class NExampleStore {
  // 1. Estado escribible: privado, con sufijo `State`.
  private readonly itemsState = signal<readonly Item[]>([]);
  private readonly selectedIdState = signal<string | null>(null);

  // 2. Lectura pública: solo signals de lectura.
  readonly items = this.itemsState.asReadonly();
  readonly selectedId = this.selectedIdState.asReadonly();

  // 3. Estado derivado: `computed`, nunca `effect`.
  readonly selected = computed(
    () => this.itemsState().find((item) => item.id === this.selectedIdState()) ?? null,
  );

  // 4. Acciones: métodos con nombre de intención. La lógica, en funciones puras.
  add(item: Item): void {
    this.itemsState.update((items) => addItem(items, item));
  }

  remove(id: string): void {
    this.itemsState.update((items) => removeItem(items, id));
    if (this.selectedIdState() === id) this.selectedIdState.set(null);
  }

  select(id: string | null): void {
    this.selectedIdState.set(id);
  }
}
```

### 2.1 Variantes

Las plantillas de bloques que se copian a los proyectos ([`templates/blocks`](../../templates/blocks)) enseñan una variante cada una. Todas cumplen las reglas de §3: estado privado, lectura con `asReadonly()` o `computed`, y cambios con métodos.

| Variante | Úsala cuando | Plantilla |
|---|---|---|
| **Store** | Una lista o entidad con altas, cambios y bajas. | [`task-store.ts`](../../templates/mobile-starter/src/app/tasks/task-store.ts) |
| **Máquina de estados** | Un proceso con pasos (formulario → revisión → envío → confirmación). Cada acción comprueba el paso actual antes de moverse. | [`registration.store.ts`](../../templates/blocks/sign-up/registration.store.ts) |
| **Facade** | Esconder un servicio externo (`AccessGateway`) detrás de unas pocas acciones. Serializa las peticiones con `pending`. | [`sign-in.facade.ts`](../../templates/blocks/sign-in/sign-in.facade.ts) |
| **Reducer** | Muchas acciones sobre la misma colección. Una función pura `reduce(items, action)` hace el trabajo y el store solo llama `dispatch`. | [`inbox.reducer.ts`](../../templates/blocks/inbox/inbox.reducer.ts) |
| **Modelo de selección** | Elegir elementos de una lista filtrable sin perder la selección al filtrar. | [`directory.selection.ts`](../../templates/blocks/directory/directory.selection.ts) |
| **Presenter** | Convertir datos de entrada en lo que muestra la vista (series, totales, porcentajes) a partir de un filtro. | [`analytics.presenter.ts`](../../templates/blocks/analytics/analytics.presenter.ts) |
| **Navigator** | Moverse por una jerarquía y derivar la ruta (breadcrumb) de la posición actual. | [`library.navigator.ts`](../../templates/blocks/library/library.navigator.ts) |

**El backend entra como función.** Un bloque que habla con un servidor recibe una función como `input.required` y la pasa a la acción: `store.confirm(this.changePlan())`. La función devuelve una promesa. Mientras espera, la acción ignora otra llamada; si la promesa se rechaza, guarda un mensaje en `errorState` y conserva lo que la persona escribió. Ejemplos: [`checkout.machine.ts`](../../templates/blocks/checkout/checkout.machine.ts) y [`ai-chat.store.ts`](../../templates/blocks/ai-chat/ai-chat.store.ts), que además cancela con `AbortSignal`. Un bloque no lleva dentro datos de ejemplo, precios ni códigos: van en la demo ([`services.ts`](../../apps/site/blocks-preview/services.ts) y `samples.ts`).

Un filtro de la vista también pasa por una acción: la plantilla llama `selection.search($event)` o `report.selectPeriod(period)`, no `query.set(...)`.

---

## 3. Reglas

1. **Solo lectura hacia fuera.** El signal escribible es `private`; lo público es `xxxState.asReadonly()` o un `computed`. Así todo cambio pasa por una acción, que es donde se valida, se registra en el historial o se emite un evento.
2. **Acciones como métodos.** Nombres de intención (`select`, `undo`, `startConnection`), no `setX` genéricos. Una acción que toca varios signals los deja coherentes antes de terminar.
3. **Lógica en funciones puras.** El store coordina; los cálculos van en funciones sin Angular que se prueban solas. `NFlowStore` lo hace con `addEdge`, `layoutWorkflowGraph`, `diffWorkflowGraphs`, etc.
4. **Inmutabilidad.** Usa `update()` y devuelve objetos o arrays nuevos. Tipa las colecciones como `readonly T[]`, `ReadonlyMap` o `ReadonlySet`. Mutar en sitio no avisa a los `computed`.
5. **`computed` para derivar, `linkedSignal` para un valor editable que se reinicia con su fuente.** `effect()` solo para sincronizar con algo que está fuera de los signals: el DOM, `localStorage`, una librería externa o el propio store a partir de inputs (§4).
6. **Nada de estado mutable a nivel de módulo.** Ni `let cache = …` ni `const map = new Map()` fuera de una clase. En el servidor ese valor se comparte entre peticiones (ver §5).
7. **RxJS solo en los bordes.** Para eventos de CDK u `HttpClient` está bien; si el valor se lee en plantillas o en `computed`, conviértelo con `toSignal()` y guárdalo como signal.
8. **APIs del navegador protegidas.** Lectura de `window`, `document`, `localStorage` o `matchMedia` solo tras `isPlatformBrowser(PLATFORM_ID)` o dentro de `afterNextRender` (ver [overview.md](overview.md) §3).

---

## 4. Inputs del componente hacia el store

El componente raíz recibe la configuración como `input()` y la copia al store en un `effect`. Es el único sitio, fuera del store, que escribe estado:

```ts
@Component({ selector: 'n-example', providers: [NExampleStore] /* … */ })
export class NExampleComponent {
  readonly items = input<readonly Item[]>([]);
  private readonly store = inject(NExampleStore);

  constructor() {
    effect(() => this.store.syncExternalItems(this.items()));
  }
}
```

La sincronización también se expone como una acción del store (`syncExternalItems`, igual que `syncExternalNodes` en `NFlowStore`) para que el store decida cómo mezclar el valor externo con su estado interno.

---

## 5. Estado y SSR

- **Aislamiento por petición.** Angular crea una aplicación nueva en cada render del servidor, así que los servicios `providedIn: 'root'` y los stores son propios de cada petición. Lo que se comparte entre peticiones es el estado a nivel de módulo (regla 6). La ruta `/concurrency` de [`examples/angular-ssr`](../../examples/angular-ssr) y sus pruebas E2E lo comprueban.
- **Valores iniciales deterministas.** El valor inicial de cada signal debe ser igual en servidor y cliente, o la hidratación ve otro DOM. Nada de `Date.now()`, `Math.random()` ni IDs aleatorios en inicializadores. `NeuralThemeService` resuelve `'system'` como `'dark'` hasta que el navegador puede consultar `matchMedia`. La auditoría [`tools/scripts/ssr-audit.mjs`](../../tools/scripts/ssr-audit.mjs) avisa de timers, timestamps e IDs no deterministas.
- **Datos HTTP.** Las peticiones `GET` públicas pasan al cliente con la Transfer Cache de Angular, configurada por `provideNeuralHydration`. Las peticiones con credenciales y los métodos no seguros quedan fuera por defecto ([ssr-public-api.md](ssr-public-api.md)).
- **Datos que no son HTTP.** Se pasan con `TransferState` y una clave `makeStateKey<T>()`: el servidor escribe la clave, el cliente la lee si no tiene contexto de petición. Nunca pases secretos, tokens ni datos de otra persona por `TransferState`: acaban en el HTML.

---

## 6. Desviaciones conocidas

| Dónde | Desviación | Propuesta |
|---|---|---|
| `NToastService` | Guarda los toasts abiertos en un array normal, no en un signal. | Sin impacto hoy porque nadie lo lee de forma reactiva. Pasarlo a signal si se expone la lista. |

El código nuevo sigue las reglas de §3 aunque el código vecino no lo haga.

---

## 7. Pendiente

- **Carga de datos por ruta.** `injectLoader` está descrito en [la visión del meta-framework](../meta-framework/vision.md) §3, pero `packages/meta` aún no existe. Hasta entonces, cada página carga sus datos con `HttpClient` (y Transfer Cache) o con `TransferState` a mano.
- **Estado que se transfiere solo.** No hay un helper que una un signal con su clave de `TransferState`; cada página repite el patrón de `makeStateKey`.
