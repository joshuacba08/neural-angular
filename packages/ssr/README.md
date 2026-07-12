# @neural/angular-ssr

Este paquete proporciona el motor de renderizado en servidor (SSR), generación de sitios estáticos (SSG/prerender) y asistentes de optimización SEO y caché para el ecosistema **Neural Angular**.

Está diseñado para funcionar de forma nativa e integrada sobre el compilador de Angular, proporcionando una interfaz de configuración simple y declarativa.

---

## Instalación

En próximas fases, el paquete se podrá instalar ejecutando:

```bash
pnpm add @neural/angular-ssr
```

O automatizando el andamiaje con esquemas de Angular:
```bash
pnpm exec nx g @neural/angular-schematics:ssr-setup
```

---

## Configuración Principal (`neural.config.ts`)

La estrategia de renderizado y las políticas de caché se definen a nivel de ruta en el archivo `neural.config.ts` de la raíz de la aplicación:

```ts
import { defineNeuralConfig } from '@neural/angular-ssr';

export default defineNeuralConfig({
  routes: {
    // 1. Prerenderizado estático (SSG) con tiempo de revalidación
    '/': {
      render: 'prerender',
      cache: 'public',
      revalidate: 3600 // regenera el archivo HTML estático en segundo plano cada hora
    },
    // 2. Renderizado dinámico en servidor (SSR) con caché Stale-While-Revalidate (SWR)
    '/modelos/:id': {
      render: 'server',
      cache: 'swr',
      revalidate: 300 // almacena la vista en caché durante 5 minutos y revalida de forma asíncrona
    },
    // 3. Renderizado puramente en el cliente (CSR) para rutas autenticadas
    '/dashboard/**': {
      render: 'client',
      seo: false
    }
  }
});
```

---

## Integración en Angular

### 1. Inyección de Servidor (`app.config.server.ts`)
Para habilitar el motor de caché y las políticas declarativas en su servidor Node.js/Edge, registre el proveedor correspondiente:

```ts
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideNeuralServerRouting } from '@neural/angular-ssr/server';
import { appConfig } from './app.config.js';

const serverConfig: ApplicationConfig = {
  providers: [
    provideNeuralServerRouting()
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
```

### 2. Uso del Asistente SEO (`NeuralSeoService`)
Inyecte el servicio dinámico en sus páginas independientes para actualizar meta-tags y enlaces canonical:

```ts
import { Component, OnInit, inject } from '@angular/core';
import { NeuralSeoService } from '@neural/angular-ssr';

@Component({
  selector: 'app-model-viewer',
  template: `...`
})
export class ModelViewerComponent implements OnInit {
  private seo = inject(NeuralSeoService);

  ngOnInit() {
    this.seo.setMetadata({
      title: 'Real-ESRGAN x4 - Inferencia de Video',
      description: 'Pipeline inteligente de superresolución de video.',
      canonicalUrl: 'https://neuralangular.oroyajs.com/modelos/real-esrgan-x4',
      openGraph: {
        type: 'website',
        image: 'https://cdn.oroyajs.com/assets/meta-image.jpg'
      }
    });
  }
}
```

### 3. Directiva de Hidratación Segura (`*nOnlyBrowser`)
Evite caídas del servidor Node y desajustes de hidratación (hydration mismatches) en componentes que dependan de APIs de cliente (ej. gráficos, captura de audio o canvas interactivos):

```html
<n-card>
  <!-- Este componente de canvas no se renderizará en Node.js y esperará la hidratación del cliente -->
  <div *nOnlyBrowser>
    <n-voice-orb state="listening"></n-voice-orb>
  </div>
</n-card>
```

---

## Estructura de Compilación de Salida (Build Output)

Tras ejecutar la compilación de producción de la aplicación (`pnpm build`), el compilador organizará la salida en:
*   `dist/client/`: Archivos estáticos HTML prerenderizados, CSS, scripts JS y recursos multimedia.
*   `dist/server/`: Binario del servidor Node listo para levantar y servir el contenido dinámico con caché SWR.
