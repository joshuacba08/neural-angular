# Arquitectura General y Límites del Ecosistema

Este documento detalla la arquitectura técnica de **Neural Angular**, un ecosistema modular diseñado para compilar y desplegar aplicaciones web de nivel producción con convenciones sólidas y optimizaciones avanzadas de rendimiento.

---

## 1. Diseño del Monorepo (Nx & pnpm)

El monorepo está construido sobre [Nx](file:///C:/devfiles/personal-projects/neural-angular/nx.json) y gestionado con [pnpm](file:///C:/devfiles/personal-projects/neural-angular/pnpm-workspace.yaml) como gestor de paquetes. Esta estructura nos permite:
*   Dividir el código en paquetes npm independientes y autocontenidos.
*   Mantener aplicaciones de prueba (`apps/playground`) y sitios web de marketing/producción (`apps/site`) en el mismo repositorio sin duplicar dependencias.
*   Aprovechar el sistema de caché distribuida de Nx para evitar compilar o probar bibliotecas que no han sufrido modificaciones.

---

## 2. Definición y Reglas de los Paquetes (Package Boundaries)

La modularidad es la regla de oro de Neural Angular. Para evitar acoplamientos innecesarios y dependencias circulares, el monorepo define límites de diseño claros y jerárquicos:

```
┌─────────────────────────────────────────────────────────┐
│              @neural/angular-adapters                   │
└──────────────────────────┬──────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────┐
│               @neural/angular-meta                      │
└───────┬──────────────────────────────────┬──────────────┘
        │                                  │
        ▼                                  ▼
┌──────────────────────────┐    ┌─────────────────────────┐
│ @neuralangular/angular-ssr │    │ @neuralangular/angular-ui│
└──────────────────────────┘    └─────────────────────────┘
```

### 2.1 `@neuralangular/angular-ui` (packages/ui)
*   **Propósito:** Contener todo el sistema visual, hojas de estilos, tokens de diseño y componentes autónomos de interfaz de usuario.
*   **Regla de Dependencia:** Es el paquete base. **No puede depender de ningún otro paquete del monorepo**. Solo puede importar dependencias externas del núcleo de Angular, Material, CDK y GSAP.

### 2.2 `@neuralangular/angular-ssr` (packages/ssr)
*   **Propósito:** Proporcionar la infraestructura necesaria para renderizado en servidor (SSR), generación de sitios estáticos (SSG) e hidratación de componentes.
*   **Regla de Dependencia:** Depende directamente del núcleo de Angular y Angular SSR. No puede depender de `@neural/angular-meta`. Puede ser consumido de manera opcional por la interfaz de usuario, pero la interfaz no depende de este de forma obligatoria.

### 2.3 `@neural/angular-meta` (packages/meta)
*   **Propósito:** Orquestar el framework con convenciones superiores (rutas, layouts, carga de datos).
*   **Regla de Dependencia:** Puede depender libremente de `@neuralangular/angular-ssr` y opcionalmente integrar y configurar `@neuralangular/angular-ui`.

### 2.4 `@neural/angular-adapters` (packages/adapters)
*   **Propósito:** Adaptar la salida de producción del meta-framework a diferentes proveedores de hosting.
*   **Regla de Dependencia:** Envuelve la salida del build producido por `@neural/angular-meta` y `@neuralangular/angular-ssr` para ajustar los servidores correspondientes.

---

## 3. Principios de Diseño del Código

*   **Componentes Autónomos (Standalone):** Todos los elementos visuales de `@neuralangular/angular-ui` se declaran como standalone. No se utilizan `NgModule` locales para agrupar componentes, facilitando la carga diferida (lazy loading) a nivel de componente.
*   **Uso de Signals de Angular:** El estado reactivo de los componentes se gestiona mediante Signals de Angular v22, reduciendo la necesidad de ejecutar ciclos de Change Detection innecesarios y optimizando el renderizado. El patrón de stores y servicios con estado está en [Gestión de Estado](state.md).
*   **Seguridad SSR (SSR-Safety):** Ningún componente realiza lecturas directas del DOM global (`window`, `document`, `localStorage`) sin verificar previamente la plataforma mediante `isPlatformBrowser` o utilizando los ciclos seguros de renderizado cliente como `afterNextRender`.
*   **Inyección de Dependencias Limpia:** Se fomenta el uso de la función `inject()` para resolver dependencias a nivel de constructor o de inicialización de propiedades, resultando en un código más legible y tipado.

---

## 4. Referencias de Diseño Importadas

El directorio [docs/design_system/](file:///C:/devfiles/personal-projects/neural-angular/docs/design_system/) contiene prototipos estáticos de referencia exportados desde herramientas de diseño (Claude Design).
*   Estos archivos HTML/CSS sirven únicamente como guía visual y técnica.
*   El código de producción de Angular se escribe y empaqueta en `packages/ui/src/`.
*   Los scripts y manipulaciones de DOM que se encuentran en dichos prototipos no deben ser copiados directamente a los componentes de Angular para evitar problemas de ciclo de vida e hidratación.
