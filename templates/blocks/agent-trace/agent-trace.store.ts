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

/** A step with its place in the run, as percentages of the total time. */
export interface TraceSpan extends TraceStep {
  readonly start: number;
  readonly width: number;
}

export class AgentTraceStore {
  private readonly selectedId = signal<string | null>(null);
  private readonly timer = signal<ReturnType<typeof setInterval> | null>(null);
  readonly replaying = computed(() => this.timer() !== null);

  readonly totalDurationMs = computed(() =>
    this.steps().reduce((sum, step) => sum + step.durationMs, 0),
  );
  readonly totalTokens = computed(() =>
    this.steps().reduce((sum, step) => sum + step.tokens, 0),
  );
  /** The steps run one after the other, so each one starts where the last ends. */
  readonly spans = computed<readonly TraceSpan[]>(() => {
    const total = this.totalDurationMs() || 1;
    let elapsed = 0;
    return this.steps().map((step) => {
      const start = (elapsed / total) * 100;
      elapsed += step.durationMs;
      return { ...step, start, width: (step.durationMs / total) * 100 };
    });
  });
  readonly activeStep = computed(() => {
    const list = this.steps();
    const id = this.selectedId();
    return list.find((step) => step.id === id) ?? list[0] ?? null;
  });

  constructor(private readonly steps: Signal<readonly TraceStep[]>) {}

  select(id: string) {
    this.stop();
    this.selectedId.set(id);
  }

  replay() {
    if (this.replaying() || !this.steps().length) return;
    let index = 0;
    this.selectedId.set(this.steps()[0].id);
    this.timer.set(
      setInterval(() => {
        const step = this.steps()[++index];
        if (step) this.selectedId.set(step.id);
        else this.stop();
      }, 700),
    );
  }

  stop() {
    clearInterval(this.timer() ?? undefined);
    this.timer.set(null);
  }
}
