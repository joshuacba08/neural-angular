import { computed, Injectable, signal } from '@angular/core';

export interface ChecklistStep {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly cta: string;
  readonly done: boolean;
}

@Injectable()
export class OnboardingStore {
  private readonly stepsState = signal<readonly ChecklistStep[]>([]);
  readonly steps = this.stepsState.asReadonly();

  readonly completedCount = computed(
    () => this.steps().filter((step) => step.done).length,
  );

  readonly progressPercent = computed(() => {
    const total = this.steps().length;
    return total > 0 ? Math.round((this.completedCount() / total) * 100) : 0;
  });

  readonly allDone = computed(
    () => this.steps().length > 0 && this.completedCount() === this.steps().length,
  );

  load(steps: readonly ChecklistStep[]) {
    this.stepsState.set(steps);
  }

  toggle(id: string) {
    this.stepsState.update((list) =>
      list.map((step) =>
        step.id === id ? { ...step, done: !step.done } : step,
      ),
    );
  }
}
