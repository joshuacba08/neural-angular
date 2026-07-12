# @neuralangular/angular-ssr

Este paquete proporciona helpers de renderizado en servidor (SSR), hidratación cliente, políticas de caché declarativas y contexto de peticiones HTTP para el ecosistema **Neural Angular**. Su principal objetivo es simplificar la configuración del servidor y la hidratación estable de Angular 22 de forma fuertemente tipada.

---

## 1. Puntos de Entrada y Módulos (Exports Map)

El paquete se organiza bajo tres puntos de entrada principales definidos en su [package.json](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/package.json):

*   `@neuralangular/angular-ssr`: Core de hidratación, renderizado en servidor, contexto de petición y utilidades de rutas.
*   `@neuralangular/angular-ssr/cache`: Políticas de caché, validación de cabeceras y preajustes (presets) de red.
*   `@neuralangular/angular-ssr/testing`: Herramientas de simulación (mocks) de peticiones y aserciones para pruebas unitarias.

---

## 2. Hidratación Cliente (`provideNeuralHydration`)

El módulo de hidratación en [hydration.ts](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/src/lib/hydration/hydration.ts) envuelve el método de hidratación nativo de Angular (`provideClientHydration`), permitiendo activar y configurar de forma declarativa características avanzadas como la reproducción de eventos o la caché de transferencia HTTP:

```ts
import { provideNeuralHydration } from '@neuralangular/angular-ssr';

export const appConfig = {
  providers: [
    provideNeuralHydration({
      eventReplay: true,          // Habilita el re-envío de eventos capturados durante la carga (withEventReplay)
      incremental: true,           // Habilita la hidratación incremental nativa
      transferCache: {             // Configura la caché de peticiones HTTP (Transfer Cache)
        disabled: false,
        includeAuthenticatedRequests: false, // Evita transferir caché de peticiones con cabeceras de Auth
        includePostRequests: false,
        includeHeaders: ['cache-control', 'etag'] // Cabeceras que se permite serializar
      }
    })
  ]
};
```

---

## 3. Renderizado en Servidor (`provideNeuralServerRendering`)

Ubicado en [server-rendering.ts](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/src/lib/rendering/server-rendering.ts), este proveedor inicializa los servicios del servidor de Angular y vincula las rutas del servidor definidas en la aplicación:

```ts
import { provideNeuralServerRendering } from '@neuralangular/angular-ssr';
import { serverRoutes } from './app.routes.server.js';

export const serverConfig = {
  providers: [
    provideNeuralServerRendering({
      routes: serverRoutes,                // Lista de rutas de servidor (ServerRoute)
      allowedHosts: ['localhost', 'neuralangular.oroyajs.com'], // Hosts autorizados
      trustProxyHeaders: true,             // Confía en cabeceras X-Forwarded-*
      canonicalOrigin: 'https://neuralangular.oroyajs.com' // Dirección canónica base
    })
  ]
};
```

---

## 4. Contexto de Petición HTTP (`NEURAL_REQUEST_CONTEXT`)

El inyector de contexto en [request-context.ts](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/src/lib/request/request-context.ts) extrae información de la petición Fetch (`Request`) en tiempo de servidor y la expone a través del contenedor de inyección de dependencias (DI) de Angular usando el token `NEURAL_REQUEST_CONTEXT`.

### 4.1 La Interfaz del Contexto
```ts
export interface NeuralRequestContext {
  id: string;              // Identificador único de petición (UUID o secuencial)
  url: URL;                // URL de la petición analizada
  origin: string;          // Origen canónico (ej: https://oroyajs.com)
  host: string;            // Host de la petición (considerando proxies si están activos)
  protocol: 'http:' | 'https:';
  locale?: string;         // Idioma preferido (detectado de Accept-Language)
  trustedProxy: boolean;   // Indica si se confía en cabeceras proxy
}
```

### 4.2 Inyección en Componentes
Cualquier componente que se renderice bajo un contexto de servidor puede inyectar y usar estos detalles de forma segura:

```ts
import { Component, inject } from '@angular/core';
import { NEURAL_REQUEST_CONTEXT } from '@neuralangular/angular-ssr';

@Component({
  selector: 'n-server-info',
  template: `<p>ID Petición: {{ context.id }} | Origin: {{ context.origin }}</p>`
})
export class ServerInfoComponent {
  // Inyección segura del token de contexto
  readonly context = inject(NEURAL_REQUEST_CONTEXT);
}
```

---

## 5. Definición y Validación de Rutas (`neuralRoute`)

El submódulo de rutas en [route-types.ts](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/src/lib/routes/route-types.ts) proporciona una interfaz fluida para construir y validar las configuraciones de servidor de Angular v22 (`ServerRoute`):

```ts
import { defineNeuralServerRoutes, neuralRoute } from '@neuralangular/angular-ssr';

export const serverRoutes = defineNeuralServerRoutes([
  // 1. Ruta Renderizada en Cliente (CSR)
  neuralRoute.client('/dashboard/**'),

  // 2. Ruta Renderizada en Servidor (SSR) con configuración de caché corta
  neuralRoute.server('/modelos/:id', {
    cache: 'public-short',
    headers: { 'X-Custom-Header': 'NeuralApp' },
    status: 200
  }),

  // 3. Ruta Prerenderizada Estática (SSG)
  neuralRoute.prerender('/documentacion'),

  // 4. Ruta Prerenderizada con Parámetros Dinámicos
  neuralRoute.prerender('/blog/:slug', {
    fallback: 'server',
    getPrerenderParams: async () => [
      { slug: 'primeros-pasos-ui' },
      { slug: 'guia-de-tokens' }
    ]
  })
]);
```

### 5.1 Reglas de Validación
El método `defineNeuralServerRoutes` realiza validaciones automáticas antes de retornar la configuración:
*   Previene rutas duplicadas con el mismo método de renderizado.
*   Valida que los comodines de rutas comodín (`**`) terminen en `/**` o sean exactamente `**`.
*   Asegura que las rutas prerenderizadas (`prerender`) **no definan un código de estado HTTP** (ya que se compilan estáticamente).
*   Valida que las rutas que usen una política de regeneración (`fallback`) provean obligatoriamente el generador de parámetros `getPrerenderParams`.

---

## 6. Políticas y Cabeceras de Caché (`@neuralangular/angular-ssr/cache`)

El submódulo de caché en [cache/index.ts](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/src/lib/cache/index.ts) define las cabeceras `Cache-Control` y los filtros de red.

### 6.1 Preajustes de Caché (Presets)
El sistema incluye 6 presets listos para su uso:

*   `'public-static'`: `max-age=3600, s-maxage=86400, stale-while-revalidate=604800` (Ideal para páginas estáticas generales).
*   `'public-short'`: `max-age=60, s-maxage=300, stale-while-revalidate=900` (Contenido dinámico con actualizaciones rápidas).
*   `'public-swr'`: `max-age=0, s-maxage=300, stale-while-revalidate=3600` (Garantiza respuesta rápida y regeneración en caché).
*   `'private-revalidate'`: `private, max-age=0, must-revalidate` (Contenido de usuario privado que requiere re-validar siempre).
*   `'private-no-store'`: `private, no-store` (Datos sensibles o privados, sin almacenamiento en caché).
*   `'immutable-asset'`: `public, max-age=31536000, s-maxage=31536000, immutable` (Recursos estáticos inmutables).

### 6.2 Cabeceras Avanzadas
El convertidor `cachePolicyToHeaders` genera automáticamente un registro de cabeceras optimizado:

```ts
import { cachePolicyToHeaders } from '@neuralangular/angular-ssr/cache';

const result = cachePolicyToHeaders({
  visibility: 'public',
  maxAge: 120,
  vary: ['Cookie', 'Accept-Encoding'],
  etag: '"neural-v1"',
  lastModified: new Date()
});

// Result contiene:
// headers: {
//   'Cache-Control': 'public, max-age=120',
//   'Vary': 'Accept-Encoding, Cookie',
//   'ETag': '"neural-v1"',
//   'Last-Modified': 'Sun, 12 Jul 2026 12:00:00 GMT'
// }
```

---

## 7. Utilidades de Prueba (`@neuralangular/angular-ssr/testing`)

El submódulo de pruebas en [testing/index.ts](file:///C:/devfiles/personal-projects/neural-angular/packages/ssr/testing/index.ts) expone helpers para inyectar peticiones simuladas en tests unitarios de Angular:

```ts
import { 
  createNeuralMockRequest, 
  createNeuralMockRequestContext, 
  expectSafePrivateCache 
} from '@neuralangular/angular-ssr/testing';

// 1. Crea una petición Fetch simulada
const mockReq = createNeuralMockRequest('https://oroyajs.test/dashboard');

// 2. Crea un contexto de petición simulado para inyectar en el DI de pruebas
const mockContext = createNeuralMockRequestContext('https://oroyajs.test/dashboard');

// 3. Valida la privacidad de la política de caché en las pruebas
expectSafePrivateCache({ visibility: 'private', noStore: true });
```
