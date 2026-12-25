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

export class EvalScorecardPresenter {
  readonly filter = signal<'All' | 'Passed' | 'Regressed'>('All');
  readonly selectedId = signal<string | null>(null);

  readonly passRate = computed(() => {
    const list = this.cases();
    if (!list.length) return 0;
    const passed = list.filter((c) => c.candidatePass).length;
    return Math.round((passed / list.length) * 100);
  });

  readonly baselineRate = computed(() => {
    const list = this.cases();
    if (!list.length) return 0;
    const passed = list.filter((c) => c.baselinePass).length;
    return Math.round((passed / list.length) * 100);
  });

  readonly delta = computed(() => this.passRate() - this.baselineRate());

  readonly avgLatencyMs = computed(() => {
    const list = this.cases();
    if (!list.length) return 0;
    return Math.round(
      list.reduce((sum, c) => sum + c.latencyMs, 0) / list.length,
    );
  });

  readonly visible = computed(() => {
    const f = this.filter();
    if (f === 'Passed') return this.cases().filter((c) => c.candidatePass);
    if (f === 'Regressed') return this.cases().filter((c) => !c.candidatePass);
    return this.cases();
  });

  readonly activeCase = computed(() => {
    const list = this.visible();
    const id = this.selectedId();
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });

  constructor(private readonly cases: Signal<readonly EvalCase[]>) {}
}
