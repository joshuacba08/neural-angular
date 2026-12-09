import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  input,
  makeStateKey,
  RESPONSE_INIT,
  signal,
  TemplateRef,
  TransferState,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectNeuralRequestContext } from '@neural/angular-ssr';
import {
  NBadge,
  NButton,
  NCard,
  NCardContent,
  NCardDescription,
  NCardFooter,
  NCardHeader,
  NCardTitle,
  NChat,
  NDialogService,
  NDrawerService,
  NIcon,
  NMediaPreview,
  NPromptInput,
  NTable,
  NToastService,
  type NAIMessage,
  type NTableColumn,
} from '@neural/angular-ui';

interface RouteDiagnostic {
  label: string;
  value: string;
}

const catalogContextKey = makeStateKey<{ origin: string; locale: string }>(
  'catalog-context',
);

@Component({
  selector: 'example-route-shell',
  standalone: true,
  imports: [NBadge, NCard, NCardContent],
  template: `
    <main class="page">
      <section class="hero">
        <n-badge variant="info">{{ mode() }}</n-badge>
        <h1>{{ title() }}</h1>
        <p>{{ description() }}</p>
      </section>

      <section class="diagnostics" aria-label="Render diagnostics">
        @for (item of diagnostics(); track item.label) {
          <n-card variant="outlined">
            <n-card-content>
              <span>{{ item.label }}</span>
              <strong>{{ item.value }}</strong>
            </n-card-content>
          </n-card>
        }
      </section>

      <ng-content />
    </main>
  `,
})
export class RouteShell {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly mode = input.required<string>();
  readonly cache = input.required<string>();
  readonly request = input('generated per request by server middleware');

  private readonly hydratedAt = signal('waiting for hydration');
  readonly renderedAt = new Date().toISOString();
  readonly diagnostics = computed<readonly RouteDiagnostic[]>(() => [
    { label: 'Render mode', value: this.mode() },
    { label: 'SSR timestamp', value: this.renderedAt },
    { label: 'Hydration timestamp', value: this.hydratedAt() },
    { label: 'Cache policy', value: this.cache() },
    { label: 'Request ID', value: this.request() },
  ]);

  constructor() {
    afterNextRender(() => {
      this.hydratedAt.set(new Date().toISOString());
    });
  }
}

@Component({
  selector: 'example-home-page',
  standalone: true,
  imports: [
    RouteShell,
    RouterLink,
    NButton,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardTitle,
    NIcon,
    NMediaPreview,
  ],
  template: `
    <example-route-shell
      title="Hybrid rendering for Angular 22"
      description="A canonical validation app for Neural Angular SSR, SSG, CSR, hydration and cache headers."
      mode="SSG / prerender"
      cache="public, s-maxage=86400, stale-while-revalidate=604800"
    >
      <section class="grid two">
        <n-card variant="gradient" [interactive]="true">
          <n-card-header>
            <n-card-title>
              <n-icon name="sparkles" size="sm" />
              Production path
            </n-card-title>
            <n-card-description>Official Angular SSR with Neural conventions on top.</n-card-description>
          </n-card-header>
          <n-card-content>
            The package composes Angular route rendering and hydration APIs without creating a new router or server runtime.
          </n-card-content>
          <n-card-footer>
            <a routerLink="/docs"><n-button variant="primary">Read docs</n-button></a>
            <a routerLink="/product/vision-kit"><n-button variant="ghost">SSR route</n-button></a>
          </n-card-footer>
        </n-card>

        <n-media-preview
          title="Stable SSR placeholder"
          description="Media components render deterministic markup before hydration."
          kind="file"
          icon="image"
          ratio="wide"
        />
      </section>
    </example-route-shell>
  `,
})
export class HomePage {}

@Component({
  selector: 'example-docs-page',
  standalone: true,
  imports: [RouteShell, NTable],
  template: `
    <example-route-shell
      title="SSR contract"
      description="The public API stays close to Angular: ServerRoute[], RenderMode, hydration features and HTTP headers."
      mode="SSG / prerender"
      cache="public-static"
    >
      <section class="grid">
        <n-table [columns]="columns" [data]="rows" variant="surface" />
      </section>
    </example-route-shell>
  `,
})
export class DocsPage {
  readonly columns: NTableColumn[] = [
    { key: 'api', label: 'API' },
    { key: 'purpose', label: 'Purpose' },
    { key: 'status', label: 'Status' },
  ];
  readonly rows = [
    { api: 'defineNeuralServerRoutes', purpose: 'Validate and return Angular ServerRoute[]', status: 'MVP' },
    { api: 'provideNeuralHydration', purpose: 'Compose hydration, event replay and transfer cache', status: 'MVP' },
    { api: 'neuralCache.publicSwr', purpose: 'Serialize CDN-friendly cache headers', status: 'MVP' },
  ];
}

@Component({
  selector: 'example-product-page',
  standalone: true,
  imports: [
    RouteShell,
    NButton,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardTitle,
    NChat,
  ],
  template: `
    <example-route-shell
      title="Vision Kit"
      description="A dynamic public page rendered on every request with CDN SWR headers."
      mode="SSR / per request"
      cache="public, s-maxage=300, stale-while-revalidate=3600"
    >
      <section class="grid two">
        <n-card>
          <n-card-header>
            <n-card-title>Request-aware catalog route</n-card-title>
            <n-card-description>Slug: vision-kit</n-card-description>
          </n-card-header>
          <n-card-content>
            <p [attr.lang]="locale">
              {{ locale.startsWith('es') ? 'Catálogo de productos' : 'Product catalog' }}
            </p>
            <p>{{ origin }}</p>
          </n-card-content>
          <n-card-footer>
            <n-button variant="secondary" (click)="showToast()">Replay hydrated action</n-button>
            <n-button variant="ghost" (click)="openDialog()">Open dialog</n-button>
          </n-card-footer>
        </n-card>

        <n-chat [messages]="messages" surface="card" />
      </section>

      <ng-template #dialogContent>
        <p class="overlay-copy">This dialog is activated only after hydration and uses the UI overlay provider.</p>
      </ng-template>
    </example-route-shell>
  `,
})
export class ProductPage {
  private readonly injector = inject(Injector);
  readonly origin: string;
  readonly locale: string;
  readonly dialogContent = viewChild.required<TemplateRef<unknown>>('dialogContent');
  readonly messages: readonly NAIMessage[] = [
    {
      id: 'm1',
      role: 'assistant',
      content: 'SSR delivered the initial catalog shell. Hydration owns interaction from here.',
    },
  ];

  constructor() {
    const context = injectNeuralRequestContext();
    const state = inject(TransferState);
    const response = inject(RESPONSE_INIT);
    const catalog = context
      ? { origin: context.origin, locale: context.locale ?? 'en-US' }
      : state.get(catalogContextKey, { origin: '', locale: 'en-US' });
    this.origin = catalog.origin;
    this.locale = catalog.locale;

    if (response) {
      const headers = new Headers(response.headers);
      headers.set('Content-Language', this.locale);
      response.headers = headers;
      state.set(catalogContextKey, catalog);
    }
  }

  showToast(): void {
    this.injector.get<NToastService>(NToastService).success('Hydrated event replay is active.');
  }

  openDialog(): void {
    this.injector.get<NDialogService>(NDialogService).open(this.dialogContent(), {
      title: 'Hydrated dialog',
      description: 'Rendered through @neural/angular-ui after client activation.',
    });
  }
}

@Component({
  selector: 'example-account-page',
  standalone: true,
  imports: [
    RouteShell,
    NButton,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      title="Private account"
      description="Sensitive pages default to private no-store cache policy."
      mode="SSR / private"
      cache="private, no-store"
    >
      <section class="grid two">
        <n-card>
          <n-card-header>
            <n-card-title>Authenticated shell</n-card-title>
            <n-card-description>No personalized data is transferred by default.</n-card-description>
          </n-card-header>
          <n-card-content>
            The transfer cache configuration excludes authenticated requests unless explicitly opted in.
          </n-card-content>
          <n-card-footer>
            <n-button variant="primary" (click)="openDrawer()">Open account drawer</n-button>
          </n-card-footer>
        </n-card>
      </section>

      <ng-template #drawerContent>
        <p class="overlay-copy">Private panels stay interactive and client-owned after hydration.</p>
      </ng-template>
    </example-route-shell>
  `,
})
export class AccountPage {
  private readonly injector = inject(Injector);
  readonly drawerContent = viewChild.required<TemplateRef<unknown>>('drawerContent');

  openDrawer(): void {
    this.injector.get<NDrawerService>(NDrawerService).open(this.drawerContent(), {
      title: 'Account controls',
      description: 'Private no-store route.',
      position: 'right',
    });
  }
}

@Component({
  selector: 'example-studio-page',
  standalone: true,
  imports: [RouteShell, NPromptInput],
  template: `
    <example-route-shell
      title="Interactive studio"
      description="A client-rendered island for highly interactive tools."
      mode="CSR"
      cache="private, no-store"
    >
      <section class="grid">
        <n-prompt-input
          placeholder="Describe a render workflow..."
          submitLabel="Queue"
          [showCounter]="true"
          [maxLength]="240"
        />
      </section>
    </example-route-shell>
  `,
})
export class StudioPage {}

@Component({
  selector: 'example-not-found-page',
  standalone: true,
  imports: [RouteShell, RouterLink, NButton],
  template: `
    <example-route-shell
      title="Not found"
      description="The server route responds with an actual 404 status for this page."
      mode="SSR / 404"
      cache="public-short"
    >
      <a routerLink="/"><n-button variant="primary">Return home</n-button></a>
    </example-route-shell>
  `,
})
export class NotFoundPage {}
