# Visión del Meta-Framework Adaptativo

Este documento establece el diseño y la dirección técnica de `@neural/angular-meta`, una capa ligera y opcional sobre Angular que introduce convenciones intuitivas inspiradas en herramientas modernas como Nuxt y Analog, pero optimizadas para el modelo mental nativo de Angular.

---

## 1. Filosofía de Diseño

El meta-framework de Neural Angular no busca reemplazar el CLI ni el compilador nativo de Angular. Sus pilares son:
*   **Adopción Opt-in:** Las aplicaciones creadas en el ecosistema pueden prescindir de esta capa y utilizar únicamente el sistema visual de `@neuralangular/angular-ui` y el motor de `@neuralangular/angular-ssr`.
*   **Cero Magia Oculta:** Las convenciones de carpetas y archivos generan código estándar de Angular (como configuraciones de `provideRouter`) tras bambalinas, el cual puede ser auditado en cualquier momento.
*   **Enfoque Orientado al Rendimiento:** Integración nativa con las optimizaciones de carga diferida (lazy loading) e inyección de datos optimizada en el lado servidor.

---

## 2. Convenciones de Estructura de Directorios

El meta-framework estructurará las aplicaciones Angular bajo convenciones declarativas:

```txt
src/
├─ app/
│  ├─ layouts/         # Layouts reusables (ej. default.component.ts, admin.component.ts)
│  ├─ pages/           # Enrutamiento basado en archivos (File-based Routing)
│  │  ├─ index.ts      # Ruta '/' (Componente principal)
│  │  ├─ blog/
│  │  │  ├─ index.ts   # Ruta '/blog'
│  │  │  └─ [slug].ts  # Ruta dinámica '/blog/:slug'
│  │  └─ dashboard/
│  │     └─ layout.ts  # Layout exclusivo de subruta '/dashboard'
│  └─ app.config.ts    # Configuración e inyección global
```

---

## 3. Carga y Paso de Datos (`Data Loader`)

Para simplificar la obtención de datos de forma asíncrona tanto en servidor como en cliente, se planifica un sistema de cargadores de datos fuertemente tipado:

```ts
import { Component, inject } from '@angular/core';
import { injectLoader } from '@neural/angular-meta';
import { db } from './db.server';

// Código de servidor: cargador asíncrono
export const modelLoader = async (route) => {
  const modelId = route.params.id;
  return await db.models.findById(modelId);
};

@Component({
  selector: 'app-model-details',
  template: `
    @if (model(); as data) {
      <n-page-header [title]="data.name"></n-page-header>
      <n-metric-card [value]="data.performanceScore"></n-metric-card>
    }
  `
})
export class ModelDetailsComponent {
  // Carga reactiva e inyección automática en el cliente y servidor
  readonly model = injectLoader<typeof modelLoader>();
}
```

---

## 4. Orquestación del Build y Despliegue

La compilación final generará dos carpetas principales que separarán las dependencias cliente y servidor:
*   `dist/client/`: Archivos HTML estáticos, JavaScript empaquetado, CSS compilado y assets estáticos.
*   `dist/server/`: El entry point del servidor Node.js/Edge listo para ejecutar los endpoints dinámicos y compilar vistas bajo demanda.

Esta salida se acoplará directamente con `@neural/angular-adapters` para optimizar los binarios de salida según el hosting seleccionado.
