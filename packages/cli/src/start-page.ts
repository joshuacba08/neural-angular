import type { UiStyle } from '../../schematics/src/index.ts';
import { BLOCKS } from './blocks.ts';
import { CLI } from './session.ts';

const SITE = 'https://neuralangular.oroyajs.com';
const GITHUB = 'https://github.com/joshuacba08/neural-angular';

export interface StartPageOptions {
  name: string;
  style: UiStyle;
  /** The app has the page of the server. */
  ssr: boolean;
  /** What the app has, such as its theme and its packages. */
  stack: readonly string[];
}

/**
 * The first page of a new app. It has a folder and a lazy route of its own, so
 * the person can delete it, and it does not count in the first load of the app.
 */
export function startPage({
  name,
  style,
  ssr,
  stack,
}: StartPageOptions): Record<string, string> {
  return {
    '/src/app/app.ts': `import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.${style}',
  templateUrl: './app.html',
})
export class App {}
`,
    '/src/app/app.html': `<router-outlet />
`,
    '/src/app/app.routes.ts': `import { Routes } from '@angular/router';

export const routes: Routes = [
  // Put your first page here, and delete the folder of this one.
  {
    path: '',
    loadComponent: () => import('./welcome/welcome').then((m) => m.Welcome),
  },
${
  ssr
    ? `  {
    path: 'server',
    loadComponent: () => import('./server-demo/server-demo').then((m) => m.ServerDemo),
  },
`
    : ''
}];
`,
    '/src/app/app.spec.ts': `import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
`,
    '/src/app/welcome/welcome.spec.ts': `import { TestBed } from '@angular/core/testing';
import { provideNeuralIcons } from '@neuralangular/angular-ui';
import { Welcome } from './welcome';

describe('Welcome', () => {
  it('should render the name of the app', async () => {
    TestBed.configureTestingModule({ providers: [provideNeuralIcons()] });
    const fixture = TestBed.createComponent(Welcome);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Hello, ${name}');
  });
});
`,
    '/src/app/welcome/welcome.ts': `import { Clipboard } from '@angular/cdk/clipboard';
import { Component, inject, signal } from '@angular/core';
import {
  NAvatar,
  NAvatarGroup,
  NBadge,
  NButton,
  NCard,
  NIcon,
  NProgressRing,
  NSlider,
  NStatCard,
  NSwitch,
} from '@neuralangular/angular-ui';

/** The first page of the app. To use your own, change src/app/app.routes.ts. */
@Component({
  imports: [
    NAvatar,
    NAvatarGroup,
    NBadge,
    NButton,
    NCard,
    NIcon,
    NProgressRing,
    NSlider,
    NStatCard,
    NSwitch,
  ],
  selector: 'app-welcome',
  styleUrl: './welcome.${style}',
  templateUrl: './welcome.html',
})
export class Welcome {
  private readonly clipboard = inject(Clipboard);

  protected readonly name = '${name}';
  protected readonly stack = [
${stack.map((item) => `    '${item.replace(/['\\]/g, '\\$&')}',`).join('\n')}
  ];
  protected readonly steps = [
    {
      icon: 'component',
      title: 'Add a screen',
      text: 'Copy one of ${BLOCKS.length} blocks: sign in, dashboard, chat, checkout and more.',
      command: '${CLI} block',
    },
    {
      icon: 'palette',
      title: 'Change the theme',
      text: 'Choose a preset, or create a theme with the colors of your brand.',
      command: '${CLI} theme',
    },
    {
      icon: 'zap',
      title: 'Add a package',
      text: 'Charts, node diagrams, a rich text editor, a calendar, or native mobile features.',
      command: '${CLI} add',
    },
  ];

  protected readonly visits = [18, 24, 21, 33, 30, 42, 39, 52, 58, 64];
  protected readonly progress = signal(72);
  protected readonly live = signal(true);
  protected readonly copied = signal('');

  protected copy(command: string): void {
    if (this.clipboard.copy(command)) this.copied.set(command);
  }
}
`,
    '/src/app/welcome/welcome.html': `<div class="page">
  <header class="bar">
    <span class="brand">
      <span class="mark"><n-icon name="sparkles" size="sm" /></span>
      {{ name }}
    </span>
    <nav class="links" aria-label="Neural Angular">
${ssr ? '      <a href="/server">Server example</a>\n' : ''}      <a href="${SITE}/get-started">Docs</a>
      <a href="${GITHUB}">GitHub</a>
    </nav>
  </header>

  <main>
    <section class="hero">
      <div class="intro">
        <n-badge variant="success" [dot]="true">Your app is running</n-badge>
        <h1>Hello, <span class="name">{{ name }}</span></h1>
        <p class="lead">
          Everything is ready to build. To put your own page here, change the
          route in <code>src/app/app.routes.ts</code>.
        </p>
        <div class="actions">
          <n-button variant="primary" size="lg" href="${SITE}/components">
            Explore the components
          </n-button>
          <n-button variant="outline" size="lg" href="${SITE}/blocks">
            See the blocks
          </n-button>
        </div>
        <ul class="stack" aria-label="What this app has">
          @for (item of stack; track item) {
            <li><n-icon name="check" size="xs" /> {{ item }}</li>
          }
        </ul>
      </div>

      <section class="demo" aria-label="Component demo">
        <n-card>
          <div class="demo-head">
            <div>
              <h2>Launch plan</h2>
              <p>Real components with sample data. Try them.</p>
            </div>
            <n-badge [variant]="live() ? 'success' : 'neutral'" [dot]="true">
              {{ live() ? 'Live' : 'Paused' }}
            </n-badge>
          </div>
          <div class="demo-progress">
            <n-progress-ring [value]="progress()" label="Progress" />
            <div class="demo-controls">
              <n-slider label="Progress" [(value)]="progress" />
              <n-switch label="Live updates" [(checked)]="live" />
            </div>
          </div>
          <div class="demo-team">
            <n-avatar-group ariaLabel="Team" [max]="3">
              <n-avatar name="Ana Gil" />
              <n-avatar name="Bo Li" />
              <n-avatar name="Cid Paz" />
              <n-avatar name="Dora Sanz" />
            </n-avatar-group>
            <span>4 people work on this</span>
          </div>
        </n-card>
        <n-stat-card
          label="Visits this week"
          value="12,480"
          valueTone="primary"
          trend="up"
          trendValue="8%"
          [sparkline]="visits"
        />
      </section>
    </section>

    <section class="next" aria-labelledby="next-title">
      <h2 id="next-title">Next steps</h2>
      <p>Run these commands in the folder of the app.</p>
      <ul class="steps">
        @for (step of steps; track step.command) {
          <li class="step">
            <span class="step-icon"><n-icon [name]="step.icon" /></span>
            <h3>{{ step.title }}</h3>
            <p>{{ step.text }}</p>
            <div class="command">
              <code>{{ step.command }}</code>
              <n-button
                variant="ghost"
                size="sm"
                [ariaLabel]="'Copy ' + step.command"
                (click)="copy(step.command)"
              >
                {{ copied() === step.command ? 'Copied' : 'Copy' }}
              </n-button>
            </div>
          </li>
        }
      </ul>
    </section>
  </main>
</div>
`,
    [`/src/app/welcome/welcome.${style}`]: `/* The colors come from the theme, so the page changes with it. */
.page {
  background:
    radial-gradient(
      60rem 36rem at 88% -12%,
      color-mix(in srgb, var(--n-color-secondary) 24%, transparent),
      transparent 70%
    ),
    radial-gradient(
      48rem 32rem at -8% 8%,
      color-mix(in srgb, var(--n-color-primary) 20%, transparent),
      transparent 70%
    );
  box-sizing: border-box;
  color: var(--n-text-1);
  min-height: 100dvh;
  padding: 1.25rem clamp(1.25rem, 5vw, 4rem) 4rem;
}

.bar,
main {
  margin-inline: auto;
  max-width: 74rem;
}

.bar {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.brand {
  align-items: center;
  display: flex;
  font-weight: 650;
  gap: 0.625rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.mark,
.step-icon {
  align-items: center;
  border-radius: var(--n-radius-md);
  display: inline-flex;
  flex: none;
  justify-content: center;
}

.mark {
  background: var(--n-gradient-primary-secondary);
  color: var(--n-color-on-primary, #fff);
  height: 2rem;
  width: 2rem;
}

.links {
  display: flex;
  gap: 1.25rem;
}

.links a {
  color: var(--n-text-2);
  font-size: 0.9375rem;
  padding-block: 0.375rem;
  text-decoration: none;
}

.links a:hover {
  color: var(--n-text-1);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.hero {
  align-items: center;
  display: grid;
  gap: 3rem clamp(2rem, 6vw, 5rem);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 25rem), 1fr));
  padding-block: clamp(3rem, 9vh, 6.5rem) clamp(3rem, 8vh, 5.5rem);
}

h1,
h2,
h3,
p,
ul {
  margin: 0;
}

ul {
  list-style: none;
  padding: 0;
}

h1 {
  font-size: clamp(2.5rem, 6vw, 4.25rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.04;
  margin-block: 1.25rem 1.25rem;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.name {
  background: var(--n-gradient-primary-secondary);
  background-clip: text;
  color: transparent;
}

.lead {
  color: var(--n-text-2);
  font-size: 1.125rem;
  line-height: 1.65;
  max-width: 34rem;
}

code {
  font-family: var(--n-font-mono);
  font-size: 0.875em;
}

.lead code {
  color: var(--n-text-1);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-block: 2rem;
}

.stack {
  color: var(--n-text-2);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.875rem;
  gap: 0.5rem 1.25rem;
}

.stack li {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}

.stack n-icon {
  color: var(--n-color-success);
}

.demo {
  display: grid;
  gap: 1rem;
  min-width: 0;
}

.demo-head {
  align-items: flex-start;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

h2 {
  font-size: 1.25rem;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.demo-head p,
.next > p {
  color: var(--n-text-2);
  font-size: 0.9375rem;
  margin-block-start: 0.25rem;
}

.demo-progress {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem 2rem;
  margin-block: 1.5rem;
}

.demo-controls {
  display: grid;
  flex: 1 1 12rem;
  gap: 1.25rem;
  min-width: 0;
}

.demo-team {
  align-items: center;
  border-block-start: 1px solid var(--n-border-1);
  color: var(--n-text-2);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.875rem;
  gap: 0.75rem;
  padding-block-start: 1.25rem;
}

.next h2 {
  font-size: 1.5rem;
}

.steps {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
  margin-block-start: 1.5rem;
}

.step {
  background: color-mix(in srgb, var(--n-surface-2) 80%, transparent);
  border: 1px solid var(--n-border-1);
  border-radius: var(--n-radius-lg);
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 1.5rem;
}

.step-icon {
  background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
  color: var(--n-color-primary);
  height: 2.5rem;
  width: 2.5rem;
}

h3 {
  font-size: 1.0625rem;
  font-weight: 650;
  margin-block: 1rem 0.375rem;
}

.step p {
  color: var(--n-text-2);
  font-size: 0.9375rem;
  line-height: 1.55;
  margin-block-end: 1.25rem;
}

.command {
  align-items: center;
  background: var(--n-surface-1);
  border: 1px solid var(--n-border-1);
  border-radius: var(--n-radius-md);
  display: flex;
  gap: 0.5rem;
  justify-content: space-between;
  margin-block-start: auto;
  padding: 0.375rem 0.375rem 0.375rem 0.875rem;
}

.command code {
  min-width: 0;
  overflow-wrap: break-word;
}
`,
  };
}
