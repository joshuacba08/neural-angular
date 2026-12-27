# Neural Angular Theme System & Theme Generator

Neural Angular ships a token-driven theming architecture built on public `--n-*` CSS custom properties, SSR-safe runtime switching (`NeuralThemeService`), typed custom theme authoring (`defineNeuralTheme`), and an interactive **Theme Studio** (`/foundations/theme-generator`).

## Architecture Overview

```mermaid
flowchart LR
  subgraph Studio["Theme Studio (/foundations/theme-generator)"]
    Controls["Controls: Presets, Harmony, Colors, Font, Density, Radius, Glow"]
    WCAG["Live WCAG Contrast Audit (AA / AAA)"]
    Hash["Shareable URL (#theme=z.base64url)"]
    Export["1-Click Export (CSS · Angular TS · Tailwind v4 · JSON)"]
  end

  subgraph Runtime["@neuralangular/angular-ui (packages/ui/src/theme)"]
    Define["defineNeuralTheme()"]
    Provider["provideNeuralTheme({ defaultTheme, themes })"]
    Service["NeuralThemeService (SSR-safe Signals)"]
  end

  subgraph DOM["Browser DOM"]
    Root["html[data-n-theme][data-n-theme-preset] + --n-*"]
    Components["NButton · NCard · NDialog · NTable · NIcon"]
  end

  Controls --> WCAG
  Controls --> Hash
  Controls --> Export
  Export --> Define
  Define --> Provider --> Service --> Root --> Components
```

## Key Features of the Theme Studio

Inspired by Material Theme Builder, daisyUI Theme Generator, and shadcn/tweakcn:

1. **Multi-View Live Preview**: Switch directly inside the preview canvas between:
   - **Bento Showcase**: Hero editorial banner, 4 KPI sparklines, product/profile/editorial media cards, interactive AI Copilot chat, pricing tier, buttons matrix, and semantic alerts.
   - **SaaS Dashboard**: Regional bar chart, activity timeline, route telemetry table, and photographic media gallery.
   - **Auth & Settings**: Split-banner sign-in form, workspace settings, quota progress, and danger zone.
   - **Color Scales**: Auto-derived matte surface ladder (`--n-bg-canvas` → `--n-surface-4`), brand shades (`-light`, `-bright`, `-deep`, `-alpha-10`), and radius scale (`xs`–`xl`).
2. **Real Interactive Demos**: Send live messages in the AI Copilot thread, open a scoped modal dialog (`Test Dialog`) to verify backdrop blur and elevation, and trigger themed toast notifications (`Test Toast`).
3. **Color Harmony & Surface Harmonization**:
   - **Harmonize** tints `canvas`, `base`, `surface1`, and `surface2` from your primary hue (similar to Material 3 tonal palettes).
   - **Randomize** supports **Analogous**, **Complementary**, and **Triadic** color harmony rules.
4. **Undo / Redo History**: Full 40-step history stack with `Ctrl+Z` / `Ctrl+Y` shortcuts.
5. **Typography, Density & Optics**: Live controls for font family (`--n-font-body`), density (`compact` / `default` / `comfortable`), base radius (`0px`–`20px`), border contrast (`50%`–`200%`), and glow intensity (`0%`–`150%`).
6. **Live WCAG Contrast Audit**: Real-time contrast ratios (`AAA`, `AA`, `AA Large`, `Low`) for `Text / Base`, `Primary / Surface 1`, `Secondary / Surface 1`, and `Danger / Surface 1`.
7. **Shareable `#theme=` URLs**: Uses browser-native `CompressionStream('deflate-raw')` + `base64url` (with plain `base64url` fallback) to encode and restore themes directly from the URL hash with zero third-party dependencies.
8. **Multi-Format Export**: Copy or download **CSS**, **Angular TS (`defineNeuralTheme`)**, **Tailwind CSS v4 (`@theme`)**, or **JSON**.

## Runtime API (`@neuralangular/angular-ui`)

### 1. Define a Custom Theme

`defineNeuralTheme()` derives `-bright`, `-light`, `-deep`, `-alpha-10`, `--n-focus-ring`, surface ladder steps, and radius scale (`--n-radius-xs`..`--n-radius-2xl`) automatically in pure TypeScript (100% SSR-safe).

It also derives the gradients of the buttons, borders, cards, avatars and progress bars from `primary`, `secondary` and `tertiary`. The components put white text on some of them, so those use a darker shade when the color is too light for a contrast of 4.5:1. Without `tertiary`, the theme uses `secondary` in its place. In a theme with only `primary`, these gradients stay in that color. The Gemini gradients keep the colors of the brand. Shadows, glows, selected rows and the charts of the cards follow the accents too. To choose a gradient yourself, set its token, such as `--n-gradient-primary-secondary`, in `tokens`.

```ts
import { defineNeuralTheme } from '@neuralangular/angular-ui';

export const bioEmeraldTheme = defineNeuralTheme({
  name: 'bio-emerald',
  label: 'Bio Emerald',
  colorScheme: 'dark',
  colors: {
    primary: '#10b981',
    secondary: '#06b6d4',
    tertiary: '#84cc16',
    base: '#071310',
  },
  radiusMd: 8,
});
```

### 2. Register in `app.config.ts`

```ts
import { ApplicationConfig } from '@angular/core';
import { provideNeuralTheme } from '@neuralangular/angular-ui';
import { bioEmeraldTheme } from './themes/bio-emerald.theme';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'bio-emerald',
      storage: true,
      themes: [bioEmeraldTheme],
    }),
  ],
};
```

### 3. Switch or Register Themes at Runtime

```ts
import { Component, inject } from '@angular/core';
import { defineNeuralTheme, NeuralThemeService } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-theme-switcher',
  standalone: true,
  template: `
    <button (click)="themeService.setTheme('dark')">Dark</button>
    <button (click)="themeService.setTheme('light')">Light</button>
    <button (click)="themeService.setTheme('bio-emerald')">Bio Emerald</button>
  `,
})
export class ThemeSwitcherComponent {
  readonly themeService = inject(NeuralThemeService);

  applyTenantBrand(primaryHex: string): void {
    const tenantTheme = defineNeuralTheme({
      name: 'tenant-brand',
      colorScheme: 'dark',
      colors: { primary: primaryHex },
    });
    this.themeService.registerTheme(tenantTheme, true);
  }
}
```

### 4. Serialize to Static CSS (Optional)

```ts
import { serializeNeuralThemeToCss } from '@neuralangular/angular-ui';
import { bioEmeraldTheme } from './themes/bio-emerald.theme';

const cssRule = serializeNeuralThemeToCss(bioEmeraldTheme);
```

## SSR Safety Guarantees

- `defineNeuralTheme()` and `serializeNeuralThemeToCss()` never touch `window`, `document`, or `localStorage`.
- `NeuralThemeService` guards all DOM mutations (`data-n-theme`, `data-n-theme-preset`, inline `--n-*` properties) and `localStorage` access behind `isPlatformBrowser(PLATFORM_ID)`.
- Switching from a custom theme back to `'dark'`, `'light'`, or `'system'` automatically cleans up previously applied inline `--n-*` custom properties.
