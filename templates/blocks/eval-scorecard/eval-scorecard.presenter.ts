import { computed, signal, type Signal } from '@angular/core';

export interface EvalCase {
  readonly id: string;
  readonly prompt: string;
  readonly category: 'Accuracy' | 'Groundedness' | 'Safety';
  readonly baselinePass: boolean;
  readonly candidatePass: boolean;
  readonly latencyMs: number;
  readonly note: string;
}

/** A regression is a case that the baseline passes and the candidate does not. */
export type EvalOutcome = 'Passed' | 'Fixed' | 'Regressed' | 'Failed';
export type EvalFilter = 'All' | EvalOutcome;

function outcome(item: EvalCase): EvalOutcome {
  if (item.candidatePass) return item.baselinePass ? 'Passed' : 'Fixed';
  return item.baselinePass ? 'Regressed' : 'Failed';
}

function rate(list: readonly EvalCase[], passed: (item: EvalCase) => boolean) {
  return list.length
    ? Math.round((100 * list.filter(passed).length) / list.length)
    : 0;
}

export class EvalScorecardPresenter {
  private readonly filterState = signal<EvalFilter>('All');
  private readonly openedState = signal<string | null>(null);
  readonly filter = this.filterState.asReadonly();
  readonly opened = this.openedState.asReadonly();

  readonly results = computed(() =>
    this.cases().map((item) => ({ ...item, outcome: outcome(item) })),
  );
  readonly passRate = computed(() =>
    rate(this.cases(), (item) => item.candidatePass),
  );
  readonly baselineRate = computed(() =>
    rate(this.cases(), (item) => item.baselinePass),
  );
  readonly delta = computed(() => this.passRate() - this.baselineRate());
  readonly regressions = computed(
    () => this.results().filter((item) => item.outcome === 'Regressed').length,
  );
  readonly avgLatencyMs = computed(() => {
    const list = this.cases();
    const total = list.reduce((sum, item) => sum + item.latencyMs, 0);
    return list.length ? Math.round(total / list.length) : 0;
  });
  /** Only the outcomes that exist in this run. */
  readonly filters = computed<readonly EvalFilter[]>(() => {
    const found = new Set(this.results().map((item) => item.outcome));
    const order: readonly EvalOutcome[] = [
      'Passed',
      'Fixed',
      'Regressed',
      'Failed',
    ];
    return ['All', ...order.filter((name) => found.has(name))];
  });
  readonly visible = computed(() => {
    const filter = this.filter();
    return this.results().filter(
      (item) => filter === 'All' || item.outcome === filter,
    );
  });

  constructor(private readonly cases: Signal<readonly EvalCase[]>) {}

  show(filter: EvalFilter) {
    this.filterState.set(filter);
  }

  toggle(id: string) {
    this.openedState.update((current) => (current === id ? null : id));
  }
}
