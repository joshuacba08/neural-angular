import { computed, Injectable, signal } from '@angular/core';

@Injectable()
export class PromptPlaygroundStore {
  readonly models = ['Gemini 2.5 Pro', 'Gemini 2.5 Flash', 'GPT-4.1'] as const;
  readonly model = signal<(typeof this.models)[number]>('Gemini 2.5 Pro');
  readonly temperature = signal(0.3);
  readonly systemPrompt = signal(
    'You are a senior Angular 22 architect. Answer concisely with standalone code and SSR-safe patterns.',
  );
  readonly userTemplate = signal(
    'Design a {{pattern}} state manager for a {{feature}} workflow with {{constraint}}.',
  );
  readonly variables = signal<Record<string, string>>({
    pattern: 'Signal reducer',
    feature: 'shopping cart',
    constraint: 'zero browser globals',
  });
  readonly running = signal(false);
  readonly outputText = signal(
    'Create an injectable CartStore holding items in signal<readonly CartItem[]>([]), expose computed() totals, and dispatch pure CartAction updates without reading window or localStorage.',
  );
  readonly lastLatencyMs = signal(380);
  readonly lastTokens = signal(112);

  readonly detectedVars = computed(() => {
    const matches = this.userTemplate().matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g);
    return Array.from(new Set(Array.from(matches, (m) => m[1])));
  });

  readonly renderedPrompt = computed(() => {
    const vars = this.variables();
    return this.userTemplate().replace(
      /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
      (_, key: string) => vars[key] || `{{${key}}}`,
    );
  });

  setVar(key: string, value: string) {
    this.variables.update((prev) => ({ ...prev, [key]: value }));
  }

  run(): Promise<string> {
    this.running.set(true);
    const prompt = this.renderedPrompt();
    return new Promise((resolve) => {
      setTimeout(() => {
        const result = `[${this.model()} · temp ${this.temperature()}]\nPrompt: "${prompt}"\n\nRecommended architecture:\n1. Isolate pure state transitions in a dedicated .store.ts file.\n2. Expose readonly computed() view-models to the template.\n3. Keep host navigation and HTTP adapters injected via DI tokens.`;
        this.outputText.set(result);
        this.lastLatencyMs.set(290 + Math.round(this.temperature() * 240));
        this.lastTokens.set(96 + Math.round(prompt.length / 2));
        this.running.set(false);
        resolve(result);
      }, 350);
    });
  }
}
