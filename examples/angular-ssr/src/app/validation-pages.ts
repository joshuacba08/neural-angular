import { AsyncPipe, DOCUMENT } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { afterNextRender, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  NBadge,
  NButton,
  NCard,
  NCardContent,
  NCardHeader,
  NCardTitle,
} from '@neural/angular-ui';
import { injectNeuralRequestContext } from '@neural/angular-ssr';
import { RouteShell } from './route-pages';

interface ApiPayload {
  kind: string;
  requestId: string;
  hit: number;
  tenant?: string;
  locale?: string;
  user?: string;
}

function injectApiOrigin(): string {
  return (
    injectNeuralRequestContext()?.origin ??
    inject(DOCUMENT).location?.origin ??
    ''
  );
}

@Component({
  selector: 'example-hydration-basic-page',
  standalone: true,
  imports: [RouteShell, NBadge, NCard, NCardContent],
  template: `
    <example-route-shell
      title="Basic hydration"
      description="Stable SSR HTML upgrades to an interactive client tree without changing its initial shell."
      mode="SSR / hydration"
      cache="public-short"
    >
      <n-card>
        <n-card-content>
          <n-badge data-testid="hydration-state" variant="success">{{
            state()
          }}</n-badge>
        </n-card-content>
      </n-card>
    </example-route-shell>
  `,
})
export class HydrationBasicPage {
  readonly state = signal('server-rendered');

  constructor() {
    afterNextRender(() => {
      this.state.set('hydrated');
    });
  }
}

@Component({
  selector: 'example-hydration-event-replay-page',
  standalone: true,
  imports: [RouteShell, NButton, NCard, NCardContent],
  template: `
    <example-route-shell
      title="Event replay"
      description="A button action remains stable across SSR and hydration."
      mode="SSR / event replay"
      cache="public-short"
    >
      <n-card>
        <n-card-content>
          <p data-testid="event-count">Count: {{ count() }}</p>
          <n-button
            data-testid="event-button"
            variant="primary"
            (click)="increment()"
            >Increment</n-button
          >
        </n-card-content>
      </n-card>
    </example-route-shell>
  `,
})
export class HydrationEventReplayPage {
  readonly count = signal(0);

  increment(): void {
    this.count.update((value) => value + 1);
  }
}

@Component({
  selector: 'example-hydration-interaction-page',
  standalone: true,
  imports: [RouteShell, NButton, NCard, NCardContent],
  template: `
    <example-route-shell
      title="Hydrate on interaction"
      description="The island keeps placeholder dimensions until user interaction hydrates it."
      mode="SSR / incremental hydration"
      cache="public-short"
    >
      <n-card>
        <n-card-content>
          @defer (hydrate on interaction) {
            <n-button
              data-testid="interaction-button"
              variant="primary"
              (click)="clicked.set(true)"
            >
              {{ clicked() ? 'Interaction hydrated' : 'Click to hydrate' }}
            </n-button>
          } @placeholder {
            <button
              class="stable-placeholder"
              data-testid="interaction-placeholder"
              disabled
            >
              Click to hydrate
            </button>
          }
        </n-card-content>
      </n-card>
    </example-route-shell>
  `,
})
export class HydrationInteractionPage {
  readonly clicked = signal(false);
}

@Component({
  selector: 'example-hydration-viewport-page',
  standalone: true,
  imports: [RouteShell, NCard, NCardContent],
  template: `
    <example-route-shell
      title="Hydrate on viewport"
      description="The deferred block hydrates when its placeholder enters the viewport."
      mode="SSR / incremental hydration"
      cache="public-short"
    >
      <div class="viewport-spacer"></div>
      @defer (hydrate on viewport) {
        <n-card data-testid="viewport-island">
          <n-card-content>Viewport island hydrated.</n-card-content>
        </n-card>
      } @placeholder {
        <div class="stable-placeholder tall" data-testid="viewport-placeholder">
          Viewport placeholder
        </div>
      }
    </example-route-shell>
  `,
})
export class HydrationViewportPage {}

@Component({
  selector: 'example-hydration-idle-page',
  standalone: true,
  imports: [RouteShell, NCard, NCardContent],
  template: `
    <example-route-shell
      title="Hydrate on idle"
      description="The island is eligible for idle hydration while keeping SSR HTML deterministic."
      mode="SSR / incremental hydration"
      cache="public-short"
    >
      @defer (hydrate on idle) {
        <n-card data-testid="idle-island">
          <n-card-content>Idle island hydrated.</n-card-content>
        </n-card>
      } @placeholder {
        <div class="stable-placeholder" data-testid="idle-placeholder">
          Idle placeholder
        </div>
      }
    </example-route-shell>
  `,
})
export class HydrationIdlePage {}

@Component({
  selector: 'example-hydration-client-only-page',
  standalone: true,
  imports: [RouteShell, NCard, NCardContent],
  template: `
    <example-route-shell
      title="Client-only island"
      description="Browser-only behavior renders a fixed placeholder until hydration activates it."
      mode="CSR island"
      cache="private, no-store"
    >
      <n-card>
        <n-card-content>
          @if (browserReady()) {
            <div
              class="stable-placeholder active"
              data-testid="client-only-active"
            >
              Client-only behavior active
            </div>
          } @else {
            <div
              class="stable-placeholder"
              data-testid="client-only-placeholder"
            >
              Client-only placeholder
            </div>
          }
        </n-card-content>
      </n-card>
    </example-route-shell>
  `,
})
export class HydrationClientOnlyPage {
  readonly browserReady = signal(false);

  constructor() {
    afterNextRender(() => {
      this.browserReady.set(true);
    });
  }
}

@Component({
  selector: 'example-data-public-page',
  standalone: true,
  imports: [
    AsyncPipe,
    RouteShell,
    NCard,
    NCardContent,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      title="Public data"
      description="SSR fetches public data through HttpClient and Transfer Cache prevents a duplicate browser GET."
      mode="SSR / public fetch"
      cache="public-short"
    >
      @if (payload$ | async; as payload) {
        <n-card data-testid="public-payload">
          <n-card-header>
            <n-card-title>{{ payload.kind }}</n-card-title>
          </n-card-header>
          <n-card-content>
            Request {{ payload.requestId }} / hit {{ payload.hit }}
          </n-card-content>
        </n-card>
      }
    </example-route-shell>
  `,
})
export class DataPublicPage {
  private readonly http = inject(HttpClient);
  private readonly apiOrigin = injectApiOrigin();
  readonly payload$ = this.http.get<ApiPayload>(
    `${this.apiOrigin}/api/public-profile`,
    {
      transferCache: {
        includeHeaders: ['ETag', 'Cache-Control', 'Last-Modified'],
      },
    },
  );
}

@Component({
  selector: 'example-data-private-page',
  standalone: true,
  imports: [
    AsyncPipe,
    RouteShell,
    NCard,
    NCardContent,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      title="Private data"
      description="Private requests opt out of Transfer Cache and never serialize auth-bearing payloads into HTML."
      mode="SSR / private fetch"
      cache="private, no-store"
    >
      @if (payload$ | async; as payload) {
        <n-card data-testid="private-payload">
          <n-card-header>
            <n-card-title>{{ payload.kind }}</n-card-title>
          </n-card-header>
          <n-card-content>
            User {{ payload.user }} / request {{ payload.requestId }} / hit
            {{ payload.hit }}
          </n-card-content>
        </n-card>
      }
    </example-route-shell>
  `,
})
export class DataPrivatePage {
  private readonly http = inject(HttpClient);
  private readonly apiOrigin = injectApiOrigin();
  readonly payload$ = this.http.get<ApiPayload>(
    `${this.apiOrigin}/api/private-profile`,
    {
      headers: new HttpHeaders({ Authorization: 'Bearer private-demo-token' }),
      transferCache: false,
    },
  );
}

@Component({
  selector: 'example-concurrency-page',
  standalone: true,
  imports: [
    AsyncPipe,
    RouteShell,
    RouterLink,
    NButton,
    NCard,
    NCardContent,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      title="Concurrency"
      description="Parallel requests keep tenant, locale, user and request IDs isolated."
      mode="SSR / concurrency"
      cache="private, no-store"
    >
      @if (payload$ | async; as payload) {
        <n-card data-testid="concurrency-payload">
          <n-card-header>
            <n-card-title>{{ payload.tenant }}</n-card-title>
          </n-card-header>
          <n-card-content>
            <p data-testid="concurrency-locale">Locale: {{ payload.locale }}</p>
            <p data-testid="concurrency-user">User: {{ payload.user }}</p>
            <p data-testid="concurrency-request">
              Request: {{ payload.requestId }}
            </p>
            <a routerLink="/data/public"
              ><n-button variant="ghost">Public data route</n-button></a
            >
          </n-card-content>
        </n-card>
      }
    </example-route-shell>
  `,
})
export class ConcurrencyPage {
  private readonly http = inject(HttpClient);
  private readonly apiOrigin = injectApiOrigin();
  private readonly route = inject(ActivatedRoute);
  private readonly query = this.route.snapshot.queryParamMap;
  private readonly tenant = this.query.get('tenant') ?? 'tenant-default';
  private readonly locale = this.query.get('locale') ?? 'en-US';
  private readonly user = this.query.get('user') ?? 'anonymous';
  readonly payload$ = this.http.get<ApiPayload>(
    `${this.apiOrigin}/api/concurrency?tenant=${encodeURIComponent(this.tenant)}&locale=${encodeURIComponent(this.locale)}&user=${encodeURIComponent(this.user)}`,
    { transferCache: false },
  );
}

interface AiStatusPayload {
  kind: string;
  requestId: string;
  configured: boolean;
  signature: string | null;
  redactionProbe: { text: string; json: string } | null;
}

@Component({
  selector: 'example-security-canary-page',
  standalone: true,
  imports: [
    AsyncPipe,
    RouteShell,
    NCard,
    NCardContent,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      title="Server secrets"
      description="SSR calls an endpoint that uses a server-only key. The page and its Transfer Cache receive the result, never the key."
      mode="SSR / server-only secret"
      cache="private, no-store"
    >
      @if (payload$ | async; as payload) {
        <n-card data-testid="ai-status">
          <n-card-header>
            <n-card-title>
              {{ payload.configured ? 'Key configured' : 'Key not configured' }}
            </n-card-title>
          </n-card-header>
          <n-card-content>
            <p data-testid="ai-signature">
              Signature {{ payload.signature ?? 'none' }}
            </p>
            @if (payload.redactionProbe; as probe) {
              <p data-testid="ai-redaction">
                Serialized key: {{ probe.text }} / {{ probe.json }}
              </p>
            }
          </n-card-content>
        </n-card>
      }

      <n-card>
        <n-card-header>
          <n-card-title>Ask the server</n-card-title>
        </n-card-header>
        <n-card-content>
          <form (submit)="ask($event, prompt.value)">
            <label for="ai-prompt">Prompt</label>
            <input id="ai-prompt" #prompt name="prompt" maxlength="500" />
            <button type="submit" data-testid="ai-ask">Ask</button>
          </form>
          @if (answer(); as text) {
            <p data-testid="ai-answer">{{ text }}</p>
          }
        </n-card-content>
      </n-card>
    </example-route-shell>
  `,
})
export class SecurityCanaryPage {
  private readonly http = inject(HttpClient);
  private readonly apiOrigin = injectApiOrigin();
  // The endpoint answers private, no-store, so Angular keeps it out of
  // Transfer Cache and the browser fetches it again after hydration.
  readonly payload$ = this.http.get<AiStatusPayload>(
    `${this.apiOrigin}/api/ai/status`,
  );
  readonly answer = signal<string | null>(null);

  ask(event: Event, prompt: string): void {
    event.preventDefault();
    // A same-origin POST: the browser sends Origin, the route checks it.
    this.http.post<{ answer: string }>('/api/ai/chat', { prompt }).subscribe({
      next: (result) => this.answer.set(result.answer),
      error: (error: { error?: { error?: { message?: string } } }) =>
        this.answer.set(error.error?.error?.message ?? 'Request failed.'),
    });
  }
}
