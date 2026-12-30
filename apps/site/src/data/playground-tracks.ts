import { neuralFlowExtraLibs, neuralFlowTrack } from './playground-flow-track';

export interface PlaygroundFile {
  path: string;
  language: 'typescript' | 'html' | 'css' | 'json' | 'markdown';
  content: string;
}

export interface PlaygroundCheck {
  id: string;
  label: string;
  file: string;
  mustMatch?: string;
  mustNotMatch?: string;
  invariant?: string;
}

export interface PlaygroundStep {
  id: string;
  title: string;
  duration: string;
  summary: string;
  goal: string;
  defaultPreviewTab: 'readme' | 'ui' | 'ssr' | 'canary' | 'terminal';
  activeFile: string;
  terminalBoot: string[];
  files: PlaygroundFile[];
  solutionFiles: Record<string, string>;
  checks: PlaygroundCheck[];
}

export interface PlaygroundTrack {
  id: string;
  badge: string;
  title: string;
  shortTitle: string;
  description: string;
  steps: PlaygroundStep[];
}

export const neuralExtraLibs: { filePath: string; content: string }[] = [
  {
    filePath: 'file:///node_modules/@angular/core/index.d.ts',
    content: `declare module '@angular/core' {
  export interface ApplicationConfig { providers: unknown[]; }
  export interface EnvironmentProviders { readonly __brand: 'EnvironmentProviders'; }
  export function Component(meta: { selector?: string; standalone?: boolean; imports?: unknown[]; template?: string; templateUrl?: string; styleUrl?: string }): ClassDecorator;
  export function signal<T>(initialValue: T): { (): T; set(v: T): void; update(fn: (v: T) => T): void };
  export function computed<T>(fn: () => T): () => T;
  export function inject<T>(token: new (...args: any[]) => T): T;
}`,
  },
  {
    filePath: 'file:///node_modules/@angular/forms/index.d.ts',
    content: `declare module '@angular/forms' {
  export class ReactiveFormsModule {}
  export class FormControl<T = unknown> { constructor(val?: T, validators?: unknown[]); value: T; invalid: boolean; touched: boolean; }
  export class FormGroup<T = Record<string, unknown>> { constructor(controls: T); value: Record<string, unknown>; valid: boolean; }
  export const Validators: { required: unknown; pattern(re: RegExp | string): unknown; minLength(n: number): unknown };
}`,
  },
  {
    filePath: 'file:///node_modules/@neuralangular/angular-ui/index.d.ts',
    content: `declare module '@neuralangular/angular-ui' {
  import type { EnvironmentProviders } from '@angular/core';
  export type NeuralThemeName = 'dark' | 'light' | 'system';
  export interface NeuralThemeConfig {
    defaultTheme?: NeuralThemeName;
    storage?: boolean;
    storageKey?: string;
  }
  /** Configures NeuralThemeService and applies data-n-theme on documentElement. */
  export function provideNeuralTheme(config?: NeuralThemeConfig): EnvironmentProviders;
  export class NeuralThemeService {
    readonly theme: () => NeuralThemeName;
    readonly resolvedTheme: () => 'dark' | 'light';
    setTheme(theme: NeuralThemeName): void;
    getTheme(): NeuralThemeName;
  }
  export class NButton {}
  export class NCard {}
  export class NTag {}
  export class NBadge {}
  export class NInput {}
  export class NSelect {}
  export class NSwitch {}
  export class NMessage {}
  export class NToastComponent {}
  export class NDialogComponent {}
  export class NDrawerComponent {}
  export class NConfirmDialog {}
  export class NMeterGroup {}
  export class NAnimateOnScrollDirective {}
  export class NBlockUI {}
  export class NTerminal {}
}`,
  },
  {
    filePath: 'file:///node_modules/@neuralangular/angular-ssr/index.d.ts',
    content: `declare module '@neuralangular/angular-ssr' {
  export interface NeuralRequestDomain {
    hosts: string[];
    locales: string[];
    canonicalOrigin?: string;
  }
  export type NeuralCachePolicy = 'public-static' | 'public-short' | 'public-swr' | 'private-revalidate' | 'private-no-store' | 'immutable-asset';
  export interface NeuralRouteOptions {
    cache?: NeuralCachePolicy;
    headers?: Record<string, string>;
    status?: number;
  }
  export function defineNeuralRequestDomains(domains: NeuralRequestDomain[]): NeuralRequestDomain[];
  export function defineNeuralServerRoutes(routes: unknown[]): unknown[];
  export const neuralRoute: {
    prerender(path: string, opts?: Partial<NeuralRouteOptions>): unknown;
    server(path: string, opts: NeuralRouteOptions): unknown;
    client(path: string, opts: NeuralRouteOptions): unknown;
  };
}`,
  },
  {
    filePath: 'file:///node_modules/@neuralangular/angular-ssr/server.d.ts',
    content: `declare module '@neuralangular/angular-ssr/server' {
  export class NeuralApiError extends Error {
    constructor(status: number, code: string, message: string);
  }
  export interface NeuralApiRoute {
    fetch(request: Request): Promise<Response>;
  }
  export function defineNeuralApiRoute<TBody = undefined>(options: {
    name?: string;
    methods: readonly string[];
    body?: { maxBytes?: number; parse?: (value: unknown) => TBody; optional?: boolean };
    allowedOrigins?: readonly string[];
    rateLimit?: { limit: number; windowMs: number };
    timeoutMs?: number;
    handler: (context: { request: Request; url: URL; body: TBody; signal: AbortSignal }) => unknown;
  }): NeuralApiRoute;
}`,
  },
  {
    filePath: 'file:///node_modules/@angular/ssr/node.d.ts',
    content: `declare const process: { env: Record<string, string | undefined> };
declare module '@angular/ssr/node' {
  export class AngularNodeAppEngine {
    constructor(options?: { allowedHosts?: readonly string[]; trustProxyHeaders?: boolean | readonly string[] });
    handle(request: unknown, context?: unknown): Promise<Response | null>;
  }
}`,
  },
  {
    filePath: 'file:///node_modules/@neuralangular/angular-adapters/vercel.d.ts',
    content: `declare module '@neuralangular/angular-adapters/vercel' {
  export function createNeuralVercelRuntimeOptions(env: Record<string, string | undefined>, opts: { domains: unknown[] }): {
    allowedHosts: string[];
    trustProxyHeaders: boolean | { headers: string[] };
  };
  export function createNeuralVercelNodeHandler(engine: { handle: (...args: never[]) => unknown }): unknown;
}`,
  },
  ...neuralFlowExtraLibs,
];

export const playgroundTracks: PlaygroundTrack[] = [
  neuralFlowTrack,
  {
    id: 'ui-install',
    badge: 'Track 01 · UI Onboarding',
    title: 'Install & Theme @neuralangular/angular-ui',
    shortTitle: 'Install UI',
    description: 'End-to-end onboarding for installing, theming, composing, and validating Angular 22 standalone UI apps.',
    steps: [
      {
        id: 'ui-step-1',
        title: '1. Install, CSS Layers & Theme Provider',
        duration: '3 min',
        summary: 'Install the package, load the 9-layer stylesheet, and wire provideNeuralTheme() in app.config.ts.',
        goal: 'Ensure src/styles.css imports @neuralangular/angular-ui/styles, src/app/app.config.ts calls provideNeuralTheme(), and src/app/app.component.html renders <n-card> + <n-button>.',
        defaultPreviewTab: 'ui',
        activeFile: 'src/app/app.config.ts',
        terminalBoot: [
          '$ pnpm add @neuralangular/angular-ui @angular/cdk @ng-icons/core @ng-icons/lucide',
          'Packages: +4 added · @neuralangular/angular-ui',
          '✔ Peer dependencies verified (Angular 22.x · SSR-safe)',
          'Tip: Open the README tab on the right for the full architectural walkthrough.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 01 · Step 1: Install & Bootstrap Neural UI

Welcome to **Neural Angular UI** (\`@neuralangular/angular-ui\`). In this guided tutorial you will install the standalone Angular 22 design system and bootstrap SSR-safe runtime theming.

## What you will learn
- Installing \`@neuralangular/angular-ui\` alongside \`@angular/cdk\` and the \`@ng-icons\` packages.
- Loading the 9-layer CSS contract (\`tokens\`, \`dark\`, \`light\`, \`motion\`, \`utilities\`, \`base\`).
- Registering \`provideNeuralTheme()\` so \`NeuralThemeService\` manages \`data-n-theme\` without touching browser globals during SSR.

## Installation command
\`\`\`bash
pnpm add @neuralangular/angular-ui @angular/cdk @ng-icons/core @ng-icons/lucide
\`\`\`

## Architecture Notes
> **Package Independence**: \`@neuralangular/angular-ui\` has **zero** dependency on \`@neuralangular/angular-ssr\`. You can adopt it in CSR, SSR, or hybrid Angular apps immediately.

| File | Responsibility |
|---|---|
| \`src/styles.css\` | Loads public \`--n-*\` tokens, GPU keyframes, and dark-first surfaces |
| \`src/app/app.config.ts\` | Registers \`provideNeuralTheme({ defaultTheme: 'dark', storage: true })\` |
| \`src/app/app.component.html\` | Renders standalone \`<n-card>\`, \`<n-button>\`, and \`<n-tag>\` |

## Try it live
Edit \`src/app/app.component.html\` or switch to **UI Preview** to click the buttons and trigger live toasts!`,
          },
          {
            path: 'src/app/app.config.ts',
            language: 'typescript',
            content: `import { ApplicationConfig } from '@angular/core';
import { provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: true,
      storageKey: 'neural-theme',
    }),
  ],
};`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `/* Import tokens, dark/light hooks, motion, utilities, overlay & base */
@import '@neuralangular/angular-ui/styles';

/* Optional font bundle (Plus Jakarta Sans + JetBrains Mono) */
@import '@neuralangular/angular-ui/styles/fonts';

:root {
  --n-color-primary: #4285f4;
  --n-radius-lg: 16px;
}`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <n-card elevated="true" class="n-anim-slide-up">
    <div class="card-top">
      <div>
        <span class="eyebrow">NEURAL ANGULAR UI · v0.3.0</span>
        <h2>Workspace Ready</h2>
      </div>
      <n-tag severity="success" rounded="true">Dark Theme Active</n-tag>
    </div>
    <p>
      Stylesheet loaded and <code>provideNeuralTheme()</code> initialized with deterministic SSR hydration.
    </p>
    <div class="actions">
      <n-button variant="gemini" toast="Neural Studio launched in dark mode!">Launch Studio</n-button>
      <n-button variant="outline" toast="128 public --n-* tokens loaded.">Inspect Tokens</n-button>
    </div>
  </n-card>
</div>`,
          },
        ],
        solutionFiles: {
          'src/app/app.config.ts': `import { ApplicationConfig } from '@angular/core';
import { provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: true,
      storageKey: 'neural-theme',
    }),
  ],
};`,
          'src/styles.css': `@import '@neuralangular/angular-ui/styles';
@import '@neuralangular/angular-ui/styles/fonts';

:root {
  --n-color-primary: #4285f4;
  --n-radius-lg: 16px;
}`,
        },
        checks: [
          {
            id: 'chk-styles-import',
            label: "Import '@neuralangular/angular-ui/styles' in src/styles.css",
            file: 'src/styles.css',
            mustMatch: '@neuralangular/angular-ui/styles',
          },
          {
            id: 'chk-theme-provider',
            label: 'Register provideNeuralTheme() in src/app/app.config.ts',
            file: 'src/app/app.config.ts',
            mustMatch: 'provideNeuralTheme\\s*\\(',
          },
          {
            id: 'chk-ui-render',
            label: 'Render <n-button> and <n-card> in src/app/app.component.html',
            file: 'src/app/app.component.html',
            mustMatch: '<n-button[\\s\\S]*<n-card|<n-card[\\s\\S]*<n-button',
          },
        ],
      },
      {
        id: 'ui-step-2',
        title: '2. Telemetry Dashboard & MeterGroup',
        duration: '4 min',
        summary: 'Compose a real production observability card combining NCard, NMeterGroup, NTag, NProgress, and interactive actions.',
        goal: 'Keep <n-meter-group>, <n-tag>, and a GPU motion class (.n-anim-*) in app.component.html. Try clicking "Purge Edge Tags" or editing the meter percentages!',
        defaultPreviewTab: 'ui',
        activeFile: 'src/app/app.component.html',
        terminalBoot: [
          '$ neural dev --playground',
          '✔ Standalone imports resolved: NCard, NButton, NTag, NMeterGroup',
          'Tip: Click buttons inside UI Preview to trigger live toast feedback.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 01 · Step 2: Production Telemetry Composition

Neural Angular components are designed for **high-density engineering dashboards, AI studios, and admin consoles**.

## Component Hierarchy
- \`<n-card elevated="true">\` — provides the Level 2 matte surface (\`--n-surface-1\`) with calibrated border contrast.
- \`<n-meter-group>\` — visualizes proportional storage or VRAM quota with semantic ARIA \`role="meter"\`.
- \`<n-tag>\` — displays immutable operational metadata with tinted \`-alpha-10\` fills.
- \`<n-button>\` — enforces clear visual hierarchy: 1 primary CTA + secondary tonal/danger actions.

## Interactive Preview Tip
Click **Purge Edge Tags** or **Rollback** inside the live preview pane, or change any segment percentage (e.g. \`Edge Cache:45:#7b5cf6\`) in \`app.component.html\` to watch the proportional bar recalculate live.`,
          },
          {
            path: 'src/app/app.component.ts',
            language: 'typescript',
            content: `import { Component, signal } from '@angular/core';
import { NButton, NCard, NMeterGroup, NTag } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-telemetry',
  standalone: true,
  imports: [NCard, NButton, NTag, NMeterGroup],
  templateUrl: './app.component.html',
})
export class TelemetryComponent {
  readonly quota = signal([
    { label: 'Edge Cache', value: 34, color: '#7b5cf6' },
    { label: 'SSR Bundles', value: 26, color: '#4285f4' },
    { label: 'Static Assets', value: 18, color: '#34a853' },
    { label: 'Audit Logs', value: 10, color: '#fbbc05' },
  ]);
}`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <n-card elevated="true" class="n-anim-slide-up">
    <div class="card-top">
      <div>
        <span class="eyebrow">EDGE TELEMETRY · REGION IAD1</span>
        <h2>Cluster Quota Allocation</h2>
      </div>
      <n-tag severity="primary" rounded="true">99.98% Hit Ratio</n-tag>
    </div>

    <n-meter-group
      items="Edge Cache:34:#7b5cf6,SSR Bundles:26:#4285f4,Static Assets:18:#34a853,Audit Logs:10:#fbbc05"
    ></n-meter-group>

    <div class="actions" style="margin-top: 18px;">
      <n-button variant="primary" toast="Purged 142 stale edge cache keys across IAD1.">Purge Edge Tags</n-button>
      <n-button variant="tonal" toast="Exported cluster-quota.json (4.2 KB).">Export Report</n-button>
      <n-button variant="danger" toast="Rollback checkpoint queued for review.">Rollback</n-button>
    </div>
  </n-card>
</div>`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `@import '@neuralangular/angular-ui/styles';

:root {
  --n-color-primary: #4285f4;
  --n-color-secondary: #7b5cf6;
  --n-radius-lg: 18px;
}`,
          },
        ],
        solutionFiles: {
          'src/app/app.component.html': `<div class="demo-shell">
  <n-card elevated="true" class="n-anim-slide-up">
    <div class="card-top">
      <div>
        <span class="eyebrow">EDGE TELEMETRY · REGION IAD1</span>
        <h2>Cluster Quota Allocation</h2>
      </div>
      <n-tag severity="success" rounded="true">Verified Healthy</n-tag>
    </div>
    <n-meter-group
      items="Edge Cache:34:#7b5cf6,SSR Bundles:26:#4285f4,Static Assets:18:#34a853,Audit Logs:10:#fbbc05"
    ></n-meter-group>
    <div class="actions" style="margin-top: 18px;">
      <n-button variant="gemini" toast="Purged 142 stale edge cache keys.">Purge Edge Tags</n-button>
      <n-button variant="outline" toast="Exported cluster-quota.json.">Export Report</n-button>
    </div>
  </n-card>
</div>`,
        },
        checks: [
          { id: 'chk-meter', label: 'Include <n-meter-group> telemetry bar', file: 'src/app/app.component.html', mustMatch: '<n-meter-group' },
          { id: 'chk-tag', label: 'Display semantic status using <n-tag>', file: 'src/app/app.component.html', mustMatch: '<n-tag' },
          { id: 'chk-motion-cls', label: 'Apply a GPU motion class (.n-anim-*)', file: 'src/app/app.component.html', mustMatch: 'n-anim-' },
        ],
      },
      {
        id: 'ui-step-3',
        title: '3. Brand Rebranding (--n-* Tokens)',
        duration: '4 min',
        summary: 'Override public CSS custom properties in styles.css to rebrand every component simultaneously without recompiling.',
        goal: 'Customize --n-color-primary, --n-radius-lg, and keep .n-hover-lift in the template. Try swapping the primary hex to #10b981 (Bio Emerald) or #f43f5e (Signal Rose)!',
        defaultPreviewTab: 'ui',
        activeFile: 'src/styles.css',
        terminalBoot: [
          '$ neural tokens --inspect',
          'Loaded 128 public --n-* tokens across 12 semantic groups.',
          'Edit :root variables in src/styles.css for instant live rebranding.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 01 · Step 3: Brand Rebranding with \`--n-*\` Tokens

Every visual decision in \`@neuralangular/angular-ui\` flows through **12 semantic token groups** defined in \`neural-tokens.css\`.

## Key Tokens to Experiment With
| Token | Current Override | Effect |
|---|---|---|
| \`--n-color-primary\` | \`#7b5cf6\` | Re-tints focus rings, badges, outline buttons, and links |
| \`--n-gradient-primary-secondary\` | \`violet → magenta\` | Re-skins primary CTAs and avatars |
| \`--n-radius-lg\` | \`22px\` | Adjusts card, panel, and terminal roundness |

## Micro-Interactions
Adding \`.n-hover-lift\` elevates cards by \`-2px\` with \`--n-elevation-3\` on pointer hover and automatically collapses to \`0.01ms\` under \`prefers-reduced-motion: reduce\`.`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `@import '@neuralangular/angular-ui/styles';

/* Change these live tokens to rebrand the entire preview! */
:root {
  --n-color-primary: #7b5cf6;
  --n-color-primary-bright: #9d7bff;
  --n-gradient-primary-secondary: linear-gradient(135deg, #7b5cf6 0%, #d946ef 100%);
  --n-radius-lg: 22px;
}`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <n-card elevated="true" class="n-hover-lift n-anim-zoom-in">
    <div class="card-top">
      <div>
        <span class="eyebrow">BRAND TOKEN CASCADE</span>
        <h2>Live Token Override</h2>
      </div>
      <n-tag severity="info" rounded="true">--n-color-primary</n-tag>
    </div>
    <p>
      Hover this card to feel <code>.n-hover-lift</code>, then tweak <code>--n-color-primary</code> or
      <code>--n-radius-lg</code> inside <code>src/styles.css</code>.
    </p>
    <div class="actions">
      <n-button variant="primary" toast="Primary token applied!">Primary Token CTA</n-button>
      <n-button variant="outline" toast="Outline border inherits --n-color-primary.">Outline Variant</n-button>
    </div>
  </n-card>
</div>`,
          },
        ],
        solutionFiles: {
          'src/styles.css': `@import '@neuralangular/angular-ui/styles';

:root {
  --n-color-primary: #10b981;
  --n-color-primary-bright: #34d399;
  --n-gradient-primary-secondary: linear-gradient(135deg, #10b981 0%, #06b6d4 100%);
  --n-radius-lg: 24px;
}`,
        },
        checks: [
          { id: 'chk-primary-override', label: 'Override --n-color-primary in src/styles.css', file: 'src/styles.css', mustMatch: '--n-color-primary\\s*:' },
          { id: 'chk-radius-override', label: 'Configure --n-radius-lg in src/styles.css', file: 'src/styles.css', mustMatch: '--n-radius-lg\\s*:' },
          { id: 'chk-hover-lift', label: 'Use .n-hover-lift micro-interaction in template', file: 'src/app/app.component.html', mustMatch: 'n-hover-lift' },
        ],
      },
      {
        id: 'ui-step-4',
        title: '4. Reactive Forms (CVA) & Validation',
        duration: '5 min',
        summary: 'Build a strongly typed Reactive Form using ControlValueAccessor controls and live inline NMessage validation.',
        goal: 'Test typing an invalid URL (without https://) inside the live UI Preview input to see real-time <n-message> validation react!',
        defaultPreviewTab: 'ui',
        activeFile: 'src/app/origin-form.component.ts',
        terminalBoot: [
          '$ neural forms --check-cva',
          '✔ 27 Reactive Forms controls verified (ControlValueAccessor)',
          'Try editing Canonical Origin inside UI Preview to test live validation.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 01 · Step 4: Reactive Forms (CVA) & Inline Validation

All 27 form controls in \`@neuralangular/angular-ui\` implement Angular's \`ControlValueAccessor\` and work seamlessly with \`FormControl\`, \`FormGroup\`, and \`ngModel\`.

## UX Best Practice (Guidelines)
- Use \`<n-message variant="simple" size="small">\` directly below invalid inputs instead of floating global toasts.
- Keep validation feedback concise and actionable: state **why** it failed and **how** to fix it.

## Try Interactive Validation
In the **UI Preview** pane, remove \`https://\` from the **Canonical Origin** input field—watch the live validation message switch from green \`success\` to crimson \`error\` automatically.`,
          },
          {
            path: 'src/app/origin-form.component.ts',
            language: 'typescript',
            content: `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NButton, NCard, NInput, NMessage, NSelect, NSwitch } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-origin-form',
  standalone: true,
  imports: [ReactiveFormsModule, NCard, NInput, NSelect, NSwitch, NMessage, NButton],
  templateUrl: './app.component.html',
})
export class OriginFormComponent {
  readonly form = new FormGroup({
    origin: new FormControl('https://tienda.example', [Validators.required, Validators.pattern(/^https:\\/\\//)]),
    cachePolicy: new FormControl('public-swr'),
    strictCsp: new FormControl(true),
  });
}`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <n-card elevated="true">
    <div class="card-top">
      <div>
        <span class="eyebrow">REACTIVE FORMS · CVA</span>
        <h2>Configure Edge Origin</h2>
      </div>
      <n-tag severity="warn" rounded="true">Live HTTPS Guard</n-tag>
    </div>

    <div class="form-grid">
      <n-input label="Canonical Origin (must start with https://)" value="https://tienda.example" validate="https" placeholder="https://domain.com"></n-input>
      <n-select label="Cache Policy" options="public-swr (300s),public-static,private-no-store"></n-select>
      <n-switch label="Enforce strict CSP nonce headers" checked="true"></n-switch>
      <n-message id="origin-msg" severity="success" variant="simple">Origin verified against allowedHosts allowlist.</n-message>
    </div>

    <div class="actions" style="margin-top: 16px;">
      <n-button variant="primary" toast="Route policy saved to neural.config.ts!">Save Route Policy</n-button>
      <n-button variant="ghost" toast="Form reset to initial defaults.">Reset Form</n-button>
    </div>
  </n-card>
</div>`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `@import '@neuralangular/angular-ui/styles';`,
          },
        ],
        solutionFiles: {
          'src/app/app.component.html': `<div class="demo-shell">
  <n-card elevated="true">
    <div class="card-top">
      <div>
        <span class="eyebrow">REACTIVE FORMS · CVA</span>
        <h2>Configure Edge Origin</h2>
      </div>
      <n-tag severity="success" rounded="true">Valid Form</n-tag>
    </div>
    <div class="form-grid">
      <n-input label="Canonical Origin (must start with https://)" value="https://tienda.example" validate="https"></n-input>
      <n-select label="Cache Policy" options="public-swr (300s),public-static,private-no-store"></n-select>
      <n-switch label="Enforce strict CSP nonce headers" checked="true"></n-switch>
      <n-message id="origin-msg" severity="success" variant="simple">All 14 canary invariants satisfied.</n-message>
    </div>
    <div class="actions" style="margin-top: 16px;">
      <n-button variant="gemini" toast="Policy deployed to Vercel Edge!">Deploy Policy</n-button>
    </div>
  </n-card>
</div>`,
        },
        checks: [
          { id: 'chk-form-group', label: 'Define typed FormGroup in origin-form.component.ts', file: 'src/app/origin-form.component.ts', mustMatch: 'new FormGroup' },
          { id: 'chk-input', label: 'Include <n-input> control', file: 'src/app/app.component.html', mustMatch: '<n-input' },
          { id: 'chk-message', label: 'Use inline <n-message> validation feedback', file: 'src/app/app.component.html', mustMatch: '<n-message' },
        ],
      },
    ],
  },
  {
    id: 'motion-overlays',
    badge: 'Track 02 · Motion & Overlays',
    title: 'GPU Motion, Scroll Reveals & Overlays',
    shortTitle: 'Motion & UI',
    description: 'Master zero-reflow .n-anim-* presets, IntersectionObserver scroll reveals, and animated CDK overlays.',
    steps: [
      {
        id: 'motion-step-1',
        title: '1. Staggered GPU Keyframes',
        duration: '3 min',
        summary: 'Compose .n-anim-flip-up, .n-anim-zoom-in, and .n-anim-blur-in with .n-delay-* stagger chains.',
        goal: 'Experiment with GPU animation presets and click the Replay button in the preview toolbar to re-trigger the staggered entrance.',
        defaultPreviewTab: 'ui',
        activeFile: 'src/app/app.component.html',
        terminalBoot: [
          '$ neural motion --audit-gpu',
          '✔ Compositor budget: 0 reflow · 0 paint · WCAG 2.3.3 reduced-motion enabled',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 02 · Step 1: GPU-Composited Motion Choreography

Every animation in \`@neuralangular/angular-ui/styles/motion\` operates exclusively on **compositor-promoted layers** (\`transform3d\`, \`opacity\`, and optical \`filter\`).

## Available Scroll & Entrance Presets
- \`.n-anim-flip-up\` — 900px perspective pitch rotation (\`16deg → 0deg\`)
- \`.n-anim-zoom-in\` — symmetric \`scale3d(0.86 → 1)\` focal emergence
- \`.n-anim-blur-in\` — optical blur pull (\`8px → 0\`) with subtle glide
- \`.n-delay-150\` / \`.n-delay-300\` — rhythmic stagger offsets

## Try it live
Click **Replay** in the right toolbar or switch the viewport to **Mobile (390px)** to test responsive motion cadence.`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <div class="kpi-row">
    <div class="kpi-tile kpi-violet n-anim-flip-up n-duration-700">
      <span class="kpi-lbl">Bandwidth</span>
      <strong>14.2 GB/s</strong>
      <code>.n-anim-flip-up</code>
    </div>
    <div class="kpi-tile kpi-teal n-anim-zoom-in n-duration-700 n-delay-150">
      <span class="kpi-lbl">Edge Storage</span>
      <strong>99.98%</strong>
      <code>.n-anim-zoom-in</code>
    </div>
    <div class="kpi-tile kpi-indigo n-anim-blur-in n-duration-700 n-delay-300">
      <span class="kpi-lbl">SSR Requests</span>
      <strong>420k/min</strong>
      <code>.n-anim-blur-in</code>
    </div>
  </div>
</div>`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `@import '@neuralangular/angular-ui/styles/tokens';
@import '@neuralangular/angular-ui/styles/motion';`,
          },
        ],
        solutionFiles: {
          'src/app/app.component.html': `<div class="demo-shell">
  <div class="kpi-row">
    <div class="kpi-tile kpi-violet n-anim-flip-up n-duration-700">
      <span class="kpi-lbl">Bandwidth</span>
      <strong>14.2 GB/s</strong>
      <code>.n-anim-flip-up</code>
    </div>
    <div class="kpi-tile kpi-teal n-anim-zoom-in n-duration-700 n-delay-150">
      <span class="kpi-lbl">Edge Storage</span>
      <strong>99.98%</strong>
      <code>.n-anim-zoom-in</code>
    </div>
    <div class="kpi-tile kpi-indigo n-anim-blur-in n-duration-700 n-delay-300">
      <span class="kpi-lbl">SSR Requests</span>
      <strong>420k/min</strong>
      <code>.n-anim-blur-in</code>
    </div>
  </div>
</div>`,
        },
        checks: [
          { id: 'chk-flip', label: 'Use .n-anim-flip-up or .n-anim-blur-in GPU preset', file: 'src/app/app.component.html', mustMatch: 'n-anim-(flip-up|blur-in)' },
          { id: 'chk-stagger', label: 'Chain stagger timing via .n-delay-*', file: 'src/app/app.component.html', mustMatch: 'n-delay-\\d+' },
        ],
      },
      {
        id: 'motion-step-2',
        title: '2. AnimateOnScroll Live Viewport',
        duration: '4 min',
        summary: 'Scroll inside a real IntersectionObserver container to trigger directional Enter & Leave animations.',
        goal: 'Scroll down inside the UI Preview stage (or click Scroll Down) to watch directional cards enter from left/right and exit cleanly on scroll back!',
        defaultPreviewTab: 'ui',
        activeFile: 'src/app/app.component.html',
        terminalBoot: [
          '$ neural aos --verify-ssr',
          '✔ IntersectionObserver initialized strictly inside afterNextRender()',
          'Scroll inside UI Preview to trigger live enterClass / leaveClass cycles.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 02 · Step 2: \`NAnimateOnScrollDirective\` & Scoped \`[scrollRoot]\`

\`[nAnimateOnScroll]\` observes intersections asynchronously off the main thread using \`IntersectionObserver\`.

## Scientific Invariant
\`\`\`text
r = Area(Element ∩ RootBox(rootMargin)) / Area(Element) >= threshold
\`\`\`

- Pass \`[scrollRoot]="stage"\` or \`scrollRoot="@closest-scroll"\` when scrolling inside split-view panels or drawers.
- Set \`[once]="false"\` + \`leaveClass="n-anim-fade-out"\` for bidirectional enter/exit transitions.

## Try it live
Scroll down inside the dark telemetry box in **UI Preview** to watch the directional vectors fire in real time!`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <div class="aos-box" id="aos-stage">
    <div class="aos-runway">
      <strong>Scroll Down to Trigger IntersectionObserver ↓</strong>
      <span class="eyebrow">root: #aos-stage · threshold: 0.20 · once: false</span>
    </div>
    <div class="aos-grid">
      <n-card data-aos-enter="n-anim-slide-right n-duration-700" data-aos-leave="n-anim-fade-out">
        <span class="eyebrow">VECTOR · LEFT → CENTER</span>
        <h2>Edge Node</h2>
        <p>Enters with <code>.n-anim-slide-right</code> on intersection.</p>
      </n-card>
      <n-card data-aos-enter="n-anim-slide-left n-duration-700" data-aos-leave="n-anim-fade-out">
        <span class="eyebrow">VECTOR · RIGHT → CENTER</span>
        <h2>Regional Mesh</h2>
        <p>Enters with <code>.n-anim-slide-left</code> and exits cleanly.</p>
      </n-card>
    </div>
  </div>
</div>`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `@import '@neuralangular/angular-ui/styles';`,
          },
        ],
        solutionFiles: {
          'src/app/app.component.html': `<div class="demo-shell">
  <div class="aos-box" id="aos-stage">
    <div class="aos-runway">
      <strong>Scroll Down to Trigger IntersectionObserver ↓</strong>
      <span class="eyebrow">root: #aos-stage · threshold: 0.20 · once: false</span>
    </div>
    <div class="aos-grid">
      <n-card data-aos-enter="n-anim-slide-right n-duration-700" data-aos-leave="n-anim-fade-out">
        <span class="eyebrow">VECTOR · LEFT → CENTER</span>
        <h2>Edge Node</h2>
        <p>Enters with <code>.n-anim-slide-right</code> on intersection.</p>
      </n-card>
      <n-card data-aos-enter="n-anim-slide-left n-duration-700" data-aos-leave="n-anim-fade-out">
        <span class="eyebrow">VECTOR · RIGHT → CENTER</span>
        <h2>Regional Mesh</h2>
        <p>Enters with <code>.n-anim-slide-left</code> and exits cleanly.</p>
      </n-card>
    </div>
  </div>
</div>`,
        },
        checks: [
          { id: 'chk-aos-enter', label: 'Configure enter animation vector (n-anim-slide-*)', file: 'src/app/app.component.html', mustMatch: 'n-anim-slide-(right|left|up)' },
          { id: 'chk-aos-leave', label: 'Pair exit transition (n-anim-fade-out)', file: 'src/app/app.component.html', mustMatch: 'n-anim-fade-out' },
        ],
      },
      {
        id: 'motion-step-3',
        title: '3. Interactive Dialog, Drawer & Toast',
        duration: '4 min',
        summary: 'Launch animated modal dialogs, side drawers, and toast stacks directly inside the live preview.',
        goal: 'Click "Open Dialog", "Open Drawer", and "Trigger Toast" inside UI Preview to test real enter/exit animations and Escape dismissal!',
        defaultPreviewTab: 'ui',
        activeFile: 'src/app/app.component.html',
        terminalBoot: [
          '$ neural overlays --check-cdk',
          '✔ CDK Overlay + FocusTrap + disposeOverlayWithAnimation() verified',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 02 · Step 3: Interactive CDK Overlays

All 7 Neural Angular overlays (\`NDialogComponent\`, \`NConfirmDialog\`, \`NConfirmPopup\`, \`NDrawerComponent\`, \`NDynamicDialog\`, \`NPopoverComponent\`, \`NTooltip\`) share unified enter/exit choreography:

| Overlay | Enter Animation | Exit Animation | Escape Dismissal |
|---|---|---|---|
| \`NDialogComponent\` | \`.n-anim-scale-in\` | \`.n-anim-scale-out\` | Yes (\`closeOnEscape\`) |
| \`NDrawerComponent\` | \`.n-anim-slide-in-right\` | \`.n-anim-slide-out-right\` | Yes (\`closeOnEscape\`) |
| \`NToastComponent\` | \`.n-anim-pop-in\` | \`.n-anim-fade-out\` | Auto-dismiss \`life\` |

## Try it live
Click the buttons in **UI Preview** to open an interactive modal dialog, slide in a right drawer, or stack floating toast alerts.`,
          },
          {
            path: 'src/app/app.component.html',
            language: 'html',
            content: `<div class="demo-shell">
  <n-card elevated="true">
    <div class="card-top">
      <div>
        <span class="eyebrow">CDK OVERLAY SUITE · ANIMATED</span>
        <h2>Interactive Overlay Triggers</h2>
      </div>
      <n-tag severity="primary" rounded="true">Enter + Exit GPU</n-tag>
    </div>
    <p>
      Click any trigger below to test live animated overlays and Escape-key dismissal inside the sandbox.
    </p>
    <div class="actions">
      <n-button variant="primary" open-dialog="deploy-modal">Open Dialog</n-button>
      <n-button variant="outline" open-drawer="inspector-drawer">Open Drawer</n-button>
      <n-button variant="tonal" toast="Canary verification passed: 14/14 checks green.">Trigger Toast</n-button>
    </div>
  </n-card>

  <n-dialog id="deploy-modal" header="Promote Canary Release">
    <p>Promote build <code>v0.2.0-rc4</code> across 18 regional Vercel Edge PoPs with zero downtime?</p>
  </n-dialog>

  <n-drawer id="inspector-drawer" header="Edge Cache Inspector">
    <p>Active cache policy: <code>public-swr (300s)</code> · Vary: <code>Accept-Language</code>.</p>
    <n-tag severity="success" rounded="true">Hydration Parity: 100%</n-tag>
  </n-drawer>
</div>`,
          },
          {
            path: 'src/styles.css',
            language: 'css',
            content: `@import '@neuralangular/angular-ui/styles';`,
          },
        ],
        solutionFiles: {
          'src/app/app.component.html': `<div class="demo-shell">
  <n-card elevated="true">
    <div class="card-top">
      <div>
        <span class="eyebrow">CDK OVERLAY SUITE · ANIMATED</span>
        <h2>Interactive Overlay Triggers</h2>
      </div>
      <n-tag severity="success" rounded="true">Verified</n-tag>
    </div>
    <div class="actions">
      <n-button variant="primary" open-dialog="deploy-modal">Open Dialog</n-button>
      <n-button variant="outline" open-drawer="inspector-drawer">Open Drawer</n-button>
      <n-button variant="gemini" toast="Canary verification passed!">Trigger Toast</n-button>
    </div>
  </n-card>
  <n-dialog id="deploy-modal" header="Promote Canary Release">
    <p>Promote build <code>v0.2.0-rc4</code> across 18 regional Vercel Edge PoPs?</p>
  </n-dialog>
  <n-drawer id="inspector-drawer" header="Edge Cache Inspector">
    <p>Active cache policy: <code>public-swr (300s)</code>.</p>
  </n-drawer>
</div>`,
        },
        checks: [
          { id: 'chk-dialog', label: 'Declare an interactive <n-dialog>', file: 'src/app/app.component.html', mustMatch: '<n-dialog' },
          { id: 'chk-drawer', label: 'Declare a slide-in <n-drawer>', file: 'src/app/app.component.html', mustMatch: '<n-drawer' },
        ],
      },
    ],
  },
  {
    id: 'vercel-ssr',
    badge: 'Track 03 · Core SSR & Vercel',
    title: 'Multi-Domain SSR & Vercel CDN Caching',
    shortTitle: 'Vercel SSR',
    description: 'Configure typed multi-domain request contexts, Vary: Accept-Language caching, and Vercel Build Output v3.',
    steps: [
      {
        id: 'ssr-step-1',
        title: '1. Multi-Domain & Route Cache Rules',
        duration: '5 min',
        summary: 'Edit domains.ts and app.routes.server.ts to inspect live simulated HTTP headers and Vercel CDN keys.',
        goal: 'Ensure tienda.example defines locales, products/:id uses public-swr with Vary: Accept-Language, and dashboard/** stays strictly private-no-store.',
        defaultPreviewTab: 'ssr',
        activeFile: 'src/app/app.routes.server.ts',
        terminalBoot: [
          '$ npx neural-vercel-build --input dist/my-app --runtime nodejs24.x',
          '✔ Secret scan passed (0 leaks in browser bundle)',
          '✔ Emitted .vercel/output/config.json (Build Output API v3)',
          'Test different Host & Accept-Language combinations in SSR & Headers tab.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Track 03 · Multi-Domain Localized SSR on Vercel

Unlike generic Next.js templates, \`@neuralangular/angular-ssr\` + \`@neuralangular/angular-adapters/vercel\` bring **deterministic multi-domain host allowlists** and **localized CDN cache key isolation** directly to Angular's native \`AngularNodeAppEngine\`.

## Core Invariants
1. **Host Allowlist (\`T14\`)**: Any incoming \`Host\` not listed in \`defineNeuralRequestDomains()\` is rejected with \`HTTP 400\` before Angular bootstraps.
2. **Locale Isolation**: Public SWR routes emit \`Vary: Accept-Language\` so \`es-AR\` and \`en-CA\` never collide in Vercel Edge CDN.
3. **Private Isolation**: Authenticated paths (\`dashboard/**\`) force \`Cache-Control: private, no-store\`.

## Try it live
Open the **SSR & Headers** tab and switch \`Host\` to \`evil.untrusted\` or test \`/dashboard/billing\` vs \`/products/42\`.`,
          },
          {
            path: 'src/app/app.routes.server.ts',
            language: 'typescript',
            content: `import { defineNeuralServerRoutes, neuralRoute } from '@neuralangular/angular-ssr';

export const serverRoutes = defineNeuralServerRoutes([
  neuralRoute.prerender(''),
  neuralRoute.server('products/:id', {
    cache: 'public-swr',
    headers: { Vary: 'Accept-Language' },
  }),
  neuralRoute.client('dashboard/**', {
    cache: 'private-no-store',
  }),
]);`,
          },
          {
            path: 'src/app/domains.ts',
            language: 'typescript',
            content: `import { defineNeuralRequestDomains } from '@neuralangular/angular-ssr';

export const domains = defineNeuralRequestDomains([
  {
    hosts: ['tienda.example', 'www.tienda.example'],
    locales: ['es-AR', 'en'],
    canonicalOrigin: 'https://tienda.example',
  },
  {
    hosts: ['shop.example'],
    locales: ['en-CA', 'fr-CA'],
    canonicalOrigin: 'https://shop.example',
  },
]);`,
          },
          {
            path: 'src/server.ts',
            language: 'typescript',
            content: `import { AngularNodeAppEngine } from '@angular/ssr/node';
import {
  createNeuralVercelNodeHandler,
  createNeuralVercelRuntimeOptions,
} from '@neuralangular/angular-adapters/vercel';
import { domains } from './app/domains';

export const runtime = createNeuralVercelRuntimeOptions(process.env, { domains });

export default createNeuralVercelNodeHandler(
  new AngularNodeAppEngine({
    allowedHosts: runtime.allowedHosts,
    trustProxyHeaders: runtime.trustProxyHeaders
      ? runtime.trustProxyHeaders === true
        ? true
        : runtime.trustProxyHeaders.headers
      : false,
  }),
);`,
          },
        ],
        solutionFiles: {
          'src/app/app.routes.server.ts': `import { defineNeuralServerRoutes, neuralRoute } from '@neuralangular/angular-ssr';

export const serverRoutes = defineNeuralServerRoutes([
  neuralRoute.prerender(''),
  neuralRoute.server('products/:id', {
    cache: 'public-swr',
    headers: { Vary: 'Accept-Language' },
  }),
  neuralRoute.client('dashboard/**', {
    cache: 'private-no-store',
  }),
]);`,
        },
        checks: [
          { id: 'chk-vary', label: 'Vary public-swr routes on Accept-Language', file: 'src/app/app.routes.server.ts', mustMatch: 'Accept-Language', invariant: 'Locale CDN Isolation' },
          { id: 'chk-private-dash', label: "Keep dashboard/** strictly 'private-no-store'", file: 'src/app/app.routes.server.ts', mustMatch: 'dashboard[\\s\\S]*private-no-store', invariant: 'cache.private · Private Route Isolation' },
          { id: 'chk-domains', label: 'Register allowed hosts via defineNeuralRequestDomains()', file: 'src/app/domains.ts', mustMatch: 'defineNeuralRequestDomains\\s*\\(', invariant: 'T14 · Host Allowlist' },
        ],
      },
    ],
  },
  {
    id: 'security-lab',
    badge: 'Track 04 · Security Lab (T1–T14)',
    title: 'Break & Fix: Canary Verify Invariants',
    shortTitle: 'Security Lab',
    description: 'Diagnose and repair live production security incidents (public caching of private pages, secrets in the bundle, cross-site API calls, shared API caches) in Monaco.',
    steps: [
      {
        id: 'sec-step-1',
        title: '1. Incident #1: Cached Dashboard & Secret in the Bundle (T2)',
        duration: '4 min',
        summary: 'This deployment is currently FAILING neural-verify --strict! Fix the two security violations in Monaco.',
        goal: '1) Change dashboard/** cache from "public-swr" to "private-no-store" in app.routes.server.ts. 2) Remove OPENAI_API_KEY from src/app/env.client.ts.',
        defaultPreviewTab: 'canary',
        activeFile: 'src/app/app.routes.server.ts',
        terminalBoot: [
          '$ npx neural-verify dist/my-app --strict',
          '✖ FAIL [cache.private] Authenticated route dashboard/** allows public CDN caching (public-swr)',
          '✖ FAIL [leak.static] Secret token pattern detected in client bundle: env.client.ts',
          'Fix both files in Monaco (or type "neural-verify" in Terminal) to pass every check!',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Security Lab · Incident #1: Cached Dashboard & Secret in the Bundle (T2)

\`npx neural-verify --strict\` just blocked a production deployment because **2 critical invariants failed**:

## Failing Diagnostics
- **\`[cache.private]\`**: \`dashboard/**\` is configured with \`public-swr\`, which would cache authenticated user HTML at the CDN edge for other visitors!
- **\`[leak.static]\`**: \`src/app/env.client.ts\` embeds an \`OPENAI_API_KEY\` literal that would be shipped inside the public browser bundle.

## Your Mission
1. Open \`src/app/app.routes.server.ts\` and switch \`dashboard/**\` to \`cache: 'private-no-store'\`.
2. Open \`src/app/env.client.ts\` and remove the \`OPENAI_API_KEY\` field completely.
3. Watch the **Canary T1–T14** tab flip from \`2 CRITICAL FAILURE(S)\` to **\`PASS\`**!`,
          },
          {
            path: 'src/app/app.routes.server.ts',
            language: 'typescript',
            content: `import { defineNeuralServerRoutes, neuralRoute } from '@neuralangular/angular-ssr';

export const serverRoutes = defineNeuralServerRoutes([
  neuralRoute.server('products/:id', {
    cache: 'public-swr',
    headers: { Vary: 'Accept-Language' },
  }),
  // BUG [cache.private]: Authenticated dashboard must NEVER use public-swr!
  neuralRoute.client('dashboard/**', {
    cache: 'public-swr',
  }),
]);`,
          },
          {
            path: 'src/app/env.client.ts',
            language: 'typescript',
            content: `// BUG [T2]: Server secrets must NEVER be bundled into browser code!
export const clientConfig = {
  apiBaseUrl: '/api/v1',
  OPENAI_API_KEY: 'sk-live-exposed-canary-secret-9912',
};`,
          },
        ],
        solutionFiles: {
          'src/app/app.routes.server.ts': `import { defineNeuralServerRoutes, neuralRoute } from '@neuralangular/angular-ssr';

export const serverRoutes = defineNeuralServerRoutes([
  neuralRoute.server('products/:id', {
    cache: 'public-swr',
    headers: { Vary: 'Accept-Language' },
  }),
  // FIXED [cache.private]: Strictly isolated private-no-store
  neuralRoute.client('dashboard/**', {
    cache: 'private-no-store',
  }),
]);`,
          'src/app/env.client.ts': `// FIXED [T2]: Browser bundle contains only public non-secret configuration
export const clientConfig = {
  apiBaseUrl: '/api/v1',
};`,
        },
        checks: [
          { id: 'chk-t4-fix', label: '[cache.private] dashboard/** must use private-no-store (not public-swr)', file: 'src/app/app.routes.server.ts', mustMatch: 'dashboard[\\s\\S]*private-no-store', invariant: 'cache.private · Private Page Isolation' },
          { id: 'chk-t7-fix', label: '[T2] Remove sk-live / OPENAI_API_KEY from env.client.ts', file: 'src/app/env.client.ts', mustNotMatch: 'sk-live|OPENAI_API_KEY', invariant: 'T2 · Static Secret Scan' },
        ],
      },
      {
        id: 'sec-step-2',
        title: '2. Incident #2: Cross-Site Calls (T9) & Shared Cache (T12)',
        duration: '5 min',
        summary: 'Refuse API calls from other sites (T9) and keep private answers out of shared caches (T12).',
        goal: '1) Declare the chat endpoint with defineNeuralApiRoute() in chat-route.ts. 2) Remove the public Cache-Control header in account-route.ts.',
        defaultPreviewTab: 'canary',
        activeFile: 'src/server/chat-route.ts',
        terminalBoot: [
          '$ npx neural-verify dist/my-app --strict',
          '✖ FAIL [api.origin] /api/ai/chat accepts a POST from another site',
          '✖ FAIL [api.cache] /api/account can be stored by a shared cache',
          'Use defineNeuralApiRoute() and its private, no-store default to clear both incidents.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'markdown',
            content: `# Security Lab · Incident #2: Cross-Site Calls (T9) & Shared Cache (T12)

An API route runs with the cookies of your visitor and spends the budget of your AI provider. Other sites must not be able to call it, and a CDN must not store its answers.

## Failing Diagnostics
- **\`[api.origin]\`** (T9): \`chat-route.ts\` reads the request without checking where it comes from. Another site can post to it from a visitor's browser.
- **\`[api.cache]\`** (T12): \`account-route.ts\` answers with \`public, s-maxage=300\`, so a CDN can give the account of one visitor to another.

## Your Mission
1. Declare the chat endpoint with \`defineNeuralApiRoute()\`. It answers 403 to other origins, and accepts only the methods and the JSON body that you declare.
2. Return the account without the \`Cache-Control\` header. The route then uses its default, \`private, no-store\`.

Click **Solution** to compare.`,
          },
          {
            path: 'src/server/chat-route.ts',
            language: 'typescript',
            content: `import { askModel } from './model';

// BUG [T9]: this handler never checks the origin of the request!
export const chatRoute = {
  async fetch(request: Request): Promise<Response> {
    const { prompt } = await request.json();
    return Response.json({ answer: await askModel(prompt) });
  },
};`,
          },
          {
            path: 'src/server/model.ts',
            language: 'typescript',
            content: `// Stands for the call to your AI provider
export async function askModel(prompt: string): Promise<string> {
  return \`Answer to: \${prompt}\`;
}`,
          },
          {
            path: 'src/server/accounts.ts',
            language: 'typescript',
            content: `// Stands for the lookup of the signed-in visitor
export async function loadAccount(request: Request): Promise<{ plan: string; signedIn: boolean }> {
  return { plan: 'pro', signedIn: request.headers.has('cookie') };
}`,
          },
          {
            path: 'src/server/account-route.ts',
            language: 'typescript',
            content: `import { defineNeuralApiRoute } from '@neuralangular/angular-ssr/server';
import { loadAccount } from './accounts';

export const accountRoute = defineNeuralApiRoute({
  name: 'account',
  methods: ['GET'],
  handler: async ({ request }) => {
    const account = await loadAccount(request);
    // BUG [T12]: a CDN can give this answer to another visitor!
    return Response.json(account, {
      headers: { 'Cache-Control': 'public, s-maxage=300' },
    });
  },
});`,
          },
        ],
        solutionFiles: {
          'src/server/chat-route.ts': `import { defineNeuralApiRoute, NeuralApiError } from '@neuralangular/angular-ssr/server';
import { askModel } from './model';

export const chatRoute = defineNeuralApiRoute<{ prompt: string }>({
  name: 'ai-chat',
  methods: ['POST'],
  body: { maxBytes: 4_000, parse: parsePrompt },
  handler: async ({ body }) => ({ answer: await askModel(body.prompt) }),
});

function parsePrompt(value: unknown): { prompt: string } {
  const prompt = (value as { prompt?: unknown } | null)?.prompt;
  if (typeof prompt !== 'string') {
    throw new NeuralApiError(400, 'invalid_prompt', 'Send a prompt.');
  }
  return { prompt };
}`,
          'src/server/account-route.ts': `import { defineNeuralApiRoute } from '@neuralangular/angular-ssr/server';
import { loadAccount } from './accounts';

export const accountRoute = defineNeuralApiRoute({
  name: 'account',
  methods: ['GET'],
  // Without a Cache-Control header, the route answers private, no-store
  handler: async ({ request }) => loadAccount(request),
});`,
        },
        checks: [
          { id: 'chk-origin-fix', label: '[T9] Declare the chat endpoint with defineNeuralApiRoute()', file: 'src/server/chat-route.ts', mustMatch: 'defineNeuralApiRoute\\s*(<[^(]*>)?\\s*\\(', invariant: 'T9 · Cross-Site Request Forgery' },
          { id: 'chk-api-cache-fix', label: '[T12] Do not send a public Cache-Control header', file: 'src/server/account-route.ts', mustMatch: 'defineNeuralApiRoute\\s*\\(', mustNotMatch: 'public\\s*,|s-maxage', invariant: 'T12 · Shared Cache Isolation' },
        ],
      },
    ],
  },
];
