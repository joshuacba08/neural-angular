# Neural Angular — Guía y Resumen Exhaustivo del Ecosistema

Bienvenido a **Neural Angular**, un ecosistema moderno y de nivel producción enfocado en Angular, diseñado para ofrecer una arquitectura limpia, componentes de interfaz de usuario de alta calidad y convenciones sólidas para el desarrollo de aplicaciones.

Este repositorio es un monorepo modular gestionado con [pnpm](file:///C:/devfiles/personal-projects/neural-angular/pnpm-workspace.yaml) y [Nx](file:///C:/devfiles/personal-projects/neural-angular/nx.json) que integra un sistema completo de tokens de diseño, un kit de componentes premium (incluyendo interacciones con Inteligencia Artificial), una infraestructura de documentación interactiva basada en Storybook y un sitio web de presentación rápido y optimizado para SEO construido con Astro.

---

## 1. Visión de Producto y Filosofía

Neural Angular no es simplemente una aplicación o un clon de otros frameworks; es una pila nativa de Angular orientada a desarrolladores que buscan:

*   **Arquitectura Angular-First:** Maximizar el uso de las características modernas de Angular (como Signals, Standalone Components, e inyección de dependencias) sin agregar abstracciones mágicas o innecesarias.
*   **Seguridad SSR por Defecto:** Todas las primitivas visuales y de interacción están diseñadas para ser seguras durante el renderizado en servidor (SSR), evitando el uso directo y no protegido de globales del navegador (`window`, `document`, etc.) y utilizando ciclos de vida como `afterNextRender` cuando sea requerido.
*   **Estética Premium y Moderna:** La interfaz visual sigue una línea de diseño tecnológica, oscura por defecto (Gemini Dark), con transiciones fluidas, soporte de efectos de brillo (glow effects), bordes con gradientes y tipografías curadas.
*   **Independencia de Paquetes:** Cada paquete del ecosistema es autocontenido. Por ejemplo, el paquete de UI no depende del framework de SSR ni del CLI, lo que permite su adopción progresiva.

### Convenciones de Nomenclatura
*   **Componentes de Angular:** Prefijo `N` (ej. `NButton`, `NCard`, `NIcon`, `NThemeProvider`).
*   **Selectores de Componentes:** Prefijo `n-` (ej. `n-button`, `n-card`, `n-icon`, `n-dialog`).
*   **Directivas y Atributos:** Prefijo `n` (ej. `nTooltip`, `nShellContent`, `nToolbarEnd`).

---

## 2. Arquitectura del Monorepo

El espacio de trabajo se organiza mediante una estructura clara en carpetas:

```txt
neural-angular/
├─ apps/                # Aplicaciones del monorepo
│  ├─ docs/             # (Placeholder) Futura app de documentación integrada
│  ├─ playground/       # Sandbox local para probar componentes en Angular 22
│  └─ site/             # Sitio web estático/SSR para la landing page (Astro)
│
├─ packages/            # Paquetes NPM del ecosistema
│  ├─ ui/               # Biblioteca `@neuralangular/angular-ui` (Core UI, Tokens y Primitivas IA)
│  ├─ ssr/              # (Placeholder) Futuro middleware y reglas de renderizado
│  ├─ meta/             # (Placeholder) Convenciones de rutas, páginas y layouts
│  ├─ cli/              # (Placeholder) Herramientas de terminal
│  ├─ schematics/       # (Placeholder) Soporte para `ng add` y `ng generate`
│  └─ adapters/         # (Placeholder) Adaptadores de despliegue (Vercel, Cloudflare, etc.)
│
├─ examples/            # Proyectos de ejemplo para demostración
│  ├─ basic-ui/         # Integración simple de UI
│  ├─ angular-ssr/      # Uso del renderizado híbrido
│  └─ ecommerce-hybrid/  # Caso de estudio de e-commerce real
│
├─ docs/                # Documentación de diseño, arquitectura e historias de usuario
│  ├─ architecture/     # Visiones técnicas generales
│  ├─ design_system/    # Referencia original exportada de Claude Design
│  ├─ scrum/            # Historias de usuario (HU-1 a HU-11) sobre el desarrollo de componentes
│  └─ ui/               # Guías del sistema de documentación e inventario
│
├─ package.json         # Configuración del monorepo y dependencias globales
├─ pnpm-workspace.yaml  # Configuración del espacio de trabajo pnpm
├─ nx.json              # Configuración de tareas distribuidas de Nx
└─ tsconfig.base.json   # Configuraciones base de TypeScript
```

### Reglas de Dependencia entre Paquetes
Para mantener la modularidad y evitar dependencias circulares, se aplican las siguientes reglas:
*   `packages/ui` solo puede depender de Angular, Angular Material, Angular CDK y GSAP. **No puede depender de `packages/ssr` ni de `packages/meta`**.
*   `packages/ssr` depende de Angular y Angular SSR. **No puede depender de `packages/meta`**.
*   `packages/meta` puede depender de `packages/ssr` e integrar opcionalmente `packages/ui`.
*   `packages/cli` y `packages/schematics` pueden coordinar todos los paquetes para su inicialización y andamiaje.

---

## 3. Plan de Ruta y Fases de Desarrollo

El ecosistema se desarrolla progresivamente de la siguiente manera:

*   **Fase 1 (Completada):** Estructura del monorepo, creación y desarrollo completo del paquete `@neuralangular/angular-ui`, y la aplicación `apps/playground` para validación interactiva.
*   **Fase 2 (Siguiente):** Creación del paquete `@neural/angular-ssr` para proporcionar reglas de renderizado (SWR, SSG, SSR), control de caché, directivas SEO y guards de plataforma seguros.
*   **Fase 3:** Paquete `@neural/angular-schematics` para automatizar la instalación de paquetes con `ng add` y la creación de páginas o layouts con `ng generate`.
*   **Fase 4:** Paquete de herramientas CLI `@neural/angular-cli` con comandos como `neural build` o `neural preview`.
*   **Fase 5:** Desarrollo del meta-framework `@neural/angular-meta` para proporcionar convenciones basadas en archivos (rutas, layouts, carga de datos).
*   **Fase 6:** Implementación de `@neural/angular-adapters` para integrar los despliegues con Docker, Node, Vercel, Netlify o Cloudflare.

---

## 4. Biblioteca de Componentes: `@neuralangular/angular-ui`

El núcleo visual del proyecto reside en [packages/ui](file:///C:/devfiles/personal-projects/neural-angular/packages/ui/), el cual implementa una rica colección de componentes y utilidades.

### 4.1 Sistema de Estilos y Tokens de Diseño
Los estilos base y tokens se organizan bajo [packages/ui/src/styles/](file:///C:/devfiles/personal-projects/neural-angular/packages/ui/src/styles/):
*   `neural-tokens.css`: Declara la base estable de tokens públicos con el prefijo `--n-*` (colores, espaciados, bordes, elevación, tipografía, efectos de brillo y tiempos de transición).
*   `neural-compat.css`: Mapea tokens heredados del diseño original con el prefijo `--nn-*` hacia los tokens públicos de producción, garantizando la compatibilidad.
*   `neural-material-map.css`: Vincula las variables de diseño de Neural con los tokens del tema de Angular Material v22 (`--mat-sys-*`), asegurando que ambos sistemas de diseño coexistan armoniosamente.
*   `neural-base.css`: Aplica los estilos tipográficos base y colores de fondo al elemento `body`.
*   `neural-utilities.css`: Proporciona clases de utilidad (efectos de cristal, flexbox, cuadrículas, alineación y animaciones de brillo).
*   `neural-overlay.css`: Define los estilos para modales, paneles flotantes, hojas laterales y elementos flotantes construidos con el CDK.

#### Carga de Fuentes
El sistema utiliza **Plus Jakarta Sans** para texto general/títulos y **JetBrains Mono** para código fuente. Se recomienda añadir el enlace correspondiente en el `<head>` de su aplicación `index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
```

O en su defecto, importar la hoja de fuentes disponible:
```css
@import "@neuralangular/angular-ui/styles/fonts";
```

### 4.2 Configuración del Tema
El sistema incluye [NeuralThemeService](file:///C:/devfiles/personal-projects/neural-angular/packages/ui/src/theme/theme.service.ts) y un proveedor de configuración global que gestiona el guardado en localStorage y aplica el atributo `data-n-theme` correspondiente en el navegador:

```ts
import { provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark', // 'dark' | 'light' | 'system'
      storage: true,        // Guarda la elección del usuario
      storageKey: 'n-theme-preference'
    }),
  ],
};
```

### 4.3 Integración de Iconos
Para evitar la carga de scripts pesados o inyecciones globales en `window`, Neural Angular utiliza un registro dinámico basado en Lucide Icons:

```ts
import { provideNeuralIcons } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralIcons()
  ]
};
```

### 4.4 Soporte de Superposiciones (CDK Overlay)
Para usar diálogos, cajones de navegación flotantes (drawers), tooltips y popovers, es necesario proveer la infraestructura del CDK Overlay:

```ts
import { provideNeuralOverlay } from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralOverlay()
  ]
};
```

---

## 5. Inventario de Componentes y Estado

La biblioteca de UI cuenta actualmente con una extensa lista de componentes listos para usar, organizados en las siguientes categorías:

### 5.1 Listado de Componentes

| Categoría | Componentes Implementados | Propósito / Características |
|---|---|---|
| **Fundación & Config** | `provideNeuralTheme`, `provideNeuralIcons`, `provideNeuralOverlay` | Configuración de temas, registro de iconos curados Lucide y soporte de overlays. |
| **Core UI** | `NButton`, `NCard`, `NIcon`, `NBadge`, `NChip`, `NAccordion`, `NAlert`, `NBreadcrumb`, `NStatusDot` | Componentes visuales fundamentales con soporte de múltiples tamaños, variantes de gradiente y estados de carga. |
| **Formularios** | `NInput`, `NTextarea`, `NSelect`, `NInputNumber`, `NInputOtp`, `NInputMask`, `NInputGroup`, `NPassword`, `NRating`, `NSlider`, `NSwitch`, `NKnob`, `NListbox`, `NAutocomplete`, `NMultiSelect`, `NDatepicker`, `NColorPicker`, `NSelectButton`, `NToggleButton`, `NSplitButton`, `NFloatLabel`, `NIconField` | Campos de captura fuertemente tipados con soporte para etiquetas flotantes, máscaras, selectores complejos e integración visual con Angular Material. |
| **Navegación & Layout** | `NShell`, `NSidebar`, `NToolbar`, `NTabs`, `NPageHeader`, `NCommandBar`, `NSplitView` | Contenedores estructurales para aplicaciones web, barras de navegación con secciones, pestañas y barras de herramientas alineadas. |
| **Feedback** | `NProgress` (determinado/indeterminado), `NSpinner`, `NSkeleton`, `NToastService` | Indicadores de procesamiento y carga con animaciones fluidas, y servicio para notificaciones semánticas. |
| **Superposiciones (Overlays)** | `NDialogService`, `NDrawerService`, `NPopoverDirective`, `NTooltipDirective`, `NCommandPalette` | Elementos de interacción flotante autocontenidos y accesibles con manejo de foco. |
| **Visualización de Datos** | `NStatCard`, `NMetricCard`, `NDataCard`, `NJobCard`, `NTimeline`, `NTable`, `NDataView`, `NTree`, `NOrgChart`, `NPickList`, `NEmptyState`, `NAvatar` | Representación visual de KPIs, estructuras jerárquicas, tarjetas de métricas, pipelines cronológicos y tablas de datos semánticas. |
| **Media / Subida** | `NDropzone`, `NFileCard`, `NMediaPreview`, `NImageCompare` | Selección y arrastre de archivos, tarjetas de previsualización de metadatos, y comparador visual deslizante tipo Antes/Después. |
| **Primitivas de IA** | `NChat`, `NPromptInput`, `NStreamingText`, `NVoiceOrb`, `NAIPipeline`, `NGlowFx`, `NSpeedDial` | Componentes listos para interfaces conversacionales con IA, flujos de procesamiento en pipelines visuales, burbuja de voz interactiva y áreas de texto con atajos de teclado y conteo de caracteres. |

---

## 6. Ejemplos Prácticos de Código

### Componentes de Presentación y Core
```html
<n-card variant="gradient" [interactive]="true">
  <n-card-header>
    <n-card-title>
      <n-icon name="sparkles" size="sm" />
      Optimización de Video
    </n-card-title>
    <n-card-description>Modelo Real-ESRGAN x4</n-card-description>
  </n-card-header>

  <n-card-content>
    El procesamiento mejorará la calidad visual escalando la resolución 4 veces de forma inteligente.
  </n-card-content>

  <n-card-footer>
    <n-badge variant="success" [dot]="true">Activo</n-badge>
    <n-button variant="primary" size="sm">Iniciar</n-button>
  </n-card-footer>
</n-card>
```

### Diálogos y Notificaciones (TypeScript)
```ts
import { Component, inject } from '@angular/core';
import { NDialogService, NToastService } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-action-trigger',
  template: `<n-button (click)="openDialog()">Abrir Ajustes</n-button>`
})
export class ActionTriggerComponent {
  private dialogService = inject(NDialogService);
  private toastService = inject(NToastService);

  openDialog() {
    this.dialogService.open(SettingsComponent, {
      title: 'Configuración de Pipeline',
      data: { gpuEnabled: true }
    }).closed.subscribe(result => {
      if (result) {
        this.toastService.success('Ajustes guardados correctamente');
      }
    });
  }
}
```

### Flujo Conversacional IA (Chat & Prompt Input)
```html
<div class="chat-container">
  <n-chat [messages]="messages"></n-chat>
  
  <n-prompt-input 
    [(value)]="userPrompt" 
    placeholder="Pregúntale a Neural Angular..." 
    [maxCharacters]="1000"
    (submitted)="sendMessage($event)">
  </n-prompt-input>
  
  @if (isStreaming) {
    <n-streaming-text [text]="streamedResponse" state="streaming"></n-streaming-text>
  }
</div>
```

---

## 7. Infraestructura de Documentación (Storybook)

Neural Angular posee un sistema de documentación único detallado en [docs/ui/README.md](file:///C:/devfiles/personal-projects/neural-angular/docs/ui/README.md). En lugar de depender de documentación auto-generada, utiliza archivos MDX puros co-localizados junto al código fuente del componente (ej. `button.docs.mdx`).

### El Sistema de Pestañas CSS-Only
Para asegurar un rendimiento óptimo y compatibilidad absoluta sin depender de APIs internas o cambiantes de React en Storybook, el visualizador de documentación implementa pestañas basadas únicamente en selectores CSS y campos de tipo radio:

```
FEATURES   → Recorrido visual y embebido del canvas interactivo
API        → Tabla completa de entradas y salidas (ArgTypes)
THEMING    → Listado de clases CSS aplicables y variables de tokens
PLAYGROUND → Panel interactivo de controles para pruebas en tiempo real
```

### Guía Rápida: Agregar un Nuevo Componente
1.  **Crear el componente y sus archivos:** Asegurarse de tener el archivo TypeScript del componente, sus tipos, sus historias (`*.stories.ts`) y su archivo MDX (`*.docs.mdx`).
2.  **Copiar la plantilla MDX:** Copiar la estructura desde el archivo de plantilla pre-cableado:
    ```bash
    cp docs/ui/component-docs-template.mdx packages/ui/src/mi-componente/mi-componente.docs.mdx
    ```
3.  **Configurar las historias:** Las historias deben desactivar el auto-generador agregando el tag `!autodocs` para evitar entradas duplicadas en la barra lateral de Storybook:
    ```ts
    const meta: Meta<NMyComponent> = {
      title: 'Components/MyComponent',
      component: NMyComponent,
      tags: ['!autodocs'],
    };
    ```

---

## 8. Landing Page (`apps/site`)

La página web de presentación [apps/site](file:///C:/devfiles/personal-projects/neural-angular/apps/site/) está desarrollada sobre Astro. Es un portal rápido, ligero y optimizado para buscadores que enlaza directamente hacia:
*   El paquete npm publicado.
*   El despliegue de Storybook estático.
*   El repositorio del proyecto en GitHub.

### Estrategia de Despliegue en Vercel
Se recomienda configurar dos proyectos independientes en Vercel apuntando al mismo repositorio para mantener los despliegues desacoplados y cacheables:

1.  **Sitio Astro Principal:**
    *   **Directorio Raíz:** `apps/site`
    *   **Preset:** Astro
    *   **Comando de Compilación:** `pnpm build`
    *   **Directorio de Salida:** `dist`
2.  **Documentación Storybook Estática:**
    *   **Directorio Raíz:** Raíz del repositorio
    *   **Comando de Instalación:** `pnpm install --frozen-lockfile`
    *   **Comando de Compilación:** `pnpm nx run @neural/angular-ui:build-storybook`
    *   **Directorio de Salida:** `dist/storybook/@neural/angular-ui`

---

## 9. Comandos del Workspace

El monorepo cuenta con una suite de scripts automatizados para el ciclo de desarrollo local:

| Comando | Acción |
|---|---|
| `pnpm install` | Instala todas las dependencias del monorepo. |
| `pnpm dev` | Levanta todos los servidores de desarrollo configurados en paralelo. |
| `pnpm storybook` | Levanta el servidor interactivo de Storybook local en el puerto `4400`. |
| `pnpm build` | Compila todos los paquetes y aplicaciones del monorepo (`packages/ui`, `site`, etc.). |
| `pnpm build:storybook` | Compila Storybook en una compilación estática lista para producción. |
| `pnpm test` | Ejecuta las pruebas unitarias a lo largo de los proyectos del monorepo. |
| `pnpm lint` | Ejecuta el análisis de código estático (ESLint/Prettier). |
| `pnpm graph` | Abre el gráfico de dependencias interactivo de Nx. |
| `pnpm nx run site:dev` | Levanta el servidor de desarrollo exclusivo para la landing page de Astro. |
| `pnpm nx run @neural/angular-ui:typecheck` | Ejecuta la verificación de tipos de TypeScript en el proyecto de UI. |

---
*Diseñado y desarrollado con pasión por el ecosistema Angular.*
