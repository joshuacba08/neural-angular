import { computed, signal, type Signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export interface TraceStep {
  readonly id: string;
  readonly kind: 'plan' | 'tool' | 'llm';
  readonly name: string;
  readonly icon: NIconName;
  readonly durationMs: number;
  readonly tokens: number;
  readonly status: 'ok' | 'warning';
  readonly input: string;
  readonly output: string;
}

export class AgentTraceStore {
  private readonly selectedId = signal<string | null>(null);
  readonly replaying = signal(false);

  readonly activeStep = computed(() => {
    const list = this.steps();
    const id = this.selectedId();
    return list.find((s) => s.id === id) ?? list[0] ?? null;
  });

  readonly totalDurationMs = computed(() =>
    this.steps().reduce((sum, s) => sum + s.durationMs, 0),
  );

  readonly totalTokens = computed(() =>
    this.steps().reduce((sum, s) => sum + s.tokens, 0),
  );

  readonly maxDurationMs = computed(() =>
    Math.max(1, ...this.steps().map((s) => s.durationMs)),
  );

  constructor(private readonly steps: Signal<readonly TraceStep[]>) {}

  select(id: string) {
    this.selectedId.set(id);
  }

  replay() {
    if (this.replaying()) return;
    this.replaying.set(true);
    const list = this.steps();
    list.forEach((step, idx) => {
      setTimeout(() => {
        this.selectedId.set(step.id);
        if (idx === list.length - 1) {
          this.replaying.set(false);
        }
      }, idx * 260);
    });
  }
}
