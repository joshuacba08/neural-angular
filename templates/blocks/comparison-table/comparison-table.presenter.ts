import { computed, signal, type Signal } from '@angular/core';

/** Yes, no, or a short text such as "Partial". */
export type ComparisonCell = boolean | string;

export interface ComparisonColumn {
  readonly id: string;
  readonly label: string;
}

export interface ComparisonRow {
  readonly id: string;
  readonly category: string;
  readonly feature: string;
  readonly note?: string;
  /** One value for each column, by the id of the column. */
  readonly values: Readonly<Record<string, ComparisonCell>>;
}

export class ComparisonPresenter {
  private readonly categoryState = signal('All');
  private readonly differencesState = signal(false);
  readonly category = this.categoryState.asReadonly();
  readonly differencesOnly = this.differencesState.asReadonly();

  readonly categories = computed(() => [
    'All',
    ...new Set(this.rows().map((row) => row.category)),
  ]);
  readonly visibleRows = computed(() => {
    const category = this.category();
    return this.rows().filter(
      (row) =>
        (category === 'All' || row.category === category) &&
        (!this.differencesOnly() || this.isDifferent(row)),
    );
  });

  constructor(
    private readonly rows: Signal<readonly ComparisonRow[]>,
    private readonly columns: Signal<readonly ComparisonColumn[]>,
  ) {}

  selectCategory(category: string) {
    this.categoryState.set(category);
  }

  setDifferencesOnly(value: boolean) {
    this.differencesState.set(value);
  }

  private isDifferent(row: ComparisonRow) {
    const values = this.columns().map((column) => row.values[column.id]);
    return new Set(values).size > 1;
  }
}
