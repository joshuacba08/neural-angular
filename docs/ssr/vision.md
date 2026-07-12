# Visión del Módulo de Renderizado en Servidor (SSR)

Este documento detalla los objetivos, arquitectura y especificaciones del paquete `@neuralangular/angular-ssr`, destinado a proporcionar una capa de producción nativa y simplificada sobre el motor de renderizado de Angular.

---

## 1. Objetivos del Paquete

*   **Configuración Declarativa:** Centralizar las directivas de renderizado (CSR, SSR, SSG) en una única estructura de configuración clara.
*   **Optimizaciones de Caché Avanzadas:** Integrar políticas de control de caché como Stale-While-Revalidate (SWR) en el servidor.
*   **Asistentes SEO de Nivel Producción:** Facilitar la inyección dinámica de meta-tags, canonical URLs, tarjetas Open Graph y esquemas estructurados JSON-LD.
*   **Seguridad de Ejecución (Platform Guards):** Evitar caídas y errores de hidratación mediante mecanismos de seguridad y mock de APIs de navegador en tiempo de servidor.

---

## 2. API de Configuración Planificada (`defineNeuralConfig`)

El paquete permitirá definir las reglas de renderizado y caché ruta por ruta mediante una configuración unificada:

```ts
import { defineNeuralConfig } from '@neuralangular/angular-ssr';

export default defineNeuralConfig({
  routes: {
    // Generado de forma estática en tiempo de build (SSG)
    '/': {
      render: 'prerender',
      cache: 'public',
      revalidate: 3600, // Regenerar cada hora
      seo: {
        title: 'Inicio | Neural Angular',
        description: 'Ecosistema de UI y desarrollo moderno para Angular'
      }
    },
    // Renderizado en servidor con revalidación en segundo plano (SWR)
    '/modelos/:id': {
      render: 'server',
      cache: 'swr',
      revalidate: 300 // Mantener caché 5 minutos
    },
    // Desactivar SSR por completo para paneles privados (CSR puro)
    '/dashboard/**': {
      render: 'client',
      seo: false
    }
  }
});
```

---

## 3. Asistentes SEO e Inyección Dinámica

A nivel de componente Angular, `@neuralangular/angular-ssr` ofrecerá servicios listos para inyectar metadatos de búsqueda directamente en el árbol DOM:

```ts
import { Component, OnInit, inject } from '@angular/core';
import { NeuralSeoService } from '@neuralangular/angular-ssr';

@Component({
  selector: 'app-model-detail',
  template: `...`
})
export class ModelDetailComponent implements OnInit {
  private seo = inject(NeuralSeoService);

  ngOnInit() {
    this.seo.setMetadata({
      title: 'Modelo Real-ESRGAN x4 | Neural Angular',
      description: 'Pipeline de mejora de video inteligente',
      openGraph: {
        image: 'https://cdn.oroyajs.com/models/real-esrgan.jpg',
        type: 'video.other'
      },
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        'name': 'Real-ESRGAN x4',
        'applicationCategory': 'MultimediaApplication'
      }
    });
  }
}
```

---

## 4. Estrategia de Hidratación Segura

Para mitigar los errores de desajuste de hidratación (hydration mismatches) que ocurren cuando el servidor renderiza un HTML diferente al que inicializa el cliente:
1.  **Detección de Plataforma:** Inclusión de proveedores inyectables seguros como `NeuralPlatform` para aislar código que manipula Canvas o APIs de Audio.
2.  **Guards de Renderizado Diferido:** Directiva estructural `*nOnlyBrowser` que pospone la renderización del componente hijo hasta que el ciclo de hidratación cliente ha concluido de forma segura.
