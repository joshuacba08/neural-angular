import { computed, Injectable, signal } from '@angular/core';

export type ComparisonCell = boolean | string;

export interface ComparisonRow {
  readonly id: string;
  readonly category: string;
  readonly feature: string;
  readonly note?: string;
  readonly neural: ComparisonCell;
  readonly legacy: ComparisonCell;
  readonly diy: ComparisonCell;
}

@Injectable()
export class ComparisonPresenter {
  readonly rows = signal<readonly ComparisonRow[]>([]);
  readonly category = signal('All');
  readonly differencesOnly = signal(false);

  readonly categories = computed(() => {
    const seen = new Set<string>();
    for (const row of this.rows()) {
      seen.add(row.category);
    }
    return ['All', ...seen];
  });

  readonly visibleRows = computed(() => {
    const activeCat = this.category();
    const diffOnly = this.differencesOnly();
    return this.rows().filter((row) => {
      if (activeCat !== 'All' && row.category !== activeCat) return false;
      if (diffOnly && row.neural === row.legacy && row.neural === row.diy) {
        return false;
      }
      return true;
    });
  });

  readonly neuralWins = computed(
    () =>
      this.rows().filter(
        (row) => row.neural === true && (row.legacy === false || row.diy === false),
      ).length,
  );

  load(rows: readonly ComparisonRow[]) {
    this.rows.set(rows);
  }

  selectCategory(cat: string) {
    this.category.set(cat);
  }

  setDifferencesOnly(value: boolean) {
    this.differencesOnly.set(value);
  }
}
