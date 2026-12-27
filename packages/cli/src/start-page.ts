import type { UiStyle } from '../../schematics/src/index.ts';

const SITE = 'https://neuralangular.oroyajs.com';

/** The first page of a new app. It keeps the title that its test expects. */
export function startPage(
  name: string,
  style: UiStyle,
): Record<string, string> {
  return {
    '/src/app/app.ts': `import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NButton, NCard } from '@neuralangular/angular-ui';

@Component({
  imports: [NButton, NCard, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.${style}',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('${name}');
}
`,
    '/src/app/app.html': `<main>
  <n-card>
    <h1>Hello, {{ title() }}</h1>
    <p>To change this page, edit <code>src/app/app.html</code>.</p>
    <div class="actions">
      <n-button variant="primary" href="${SITE}/components">Components</n-button>
      <n-button variant="outline" href="${SITE}/blocks">Blocks</n-button>
    </div>
  </n-card>
</main>

<router-outlet />
`,
    [`/src/app/app.${style}`]: `main {
  display: grid;
  min-height: 100dvh;
  padding: 1.5rem;
  place-items: center;
}

h1 {
  margin: 0;
}

p {
  color: var(--n-text-2);
  margin: 0.75rem 0 1.5rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
`,
  };
}
