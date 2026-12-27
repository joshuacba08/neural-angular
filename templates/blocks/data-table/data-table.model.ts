import { computed, signal, type Signal } from '@angular/core';

export type ServiceStatus = 'Active' | 'Degraded' | 'Paused';

export interface ServiceRow {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly status: ServiceStatus;
  readonly latencyMs: number;
  readonly requestsPerMin: number;
}

export type ServiceSortKey = Exclude<keyof ServiceRow, 'id'>;

export interface ServiceSort {
  readonly key: ServiceSortKey;
  readonly direction: 'ascending' | 'descending';
}

export class ServiceTableModel {
  private readonly queryState = signal('');
  private readonly statusState = signal<'All' | ServiceStatus>('All');
  private readonly sortState = signal<ServiceSort>({
    key: 'requestsPerMin',
    direction: 'descending',
  });
  private readonly selectedState = signal<ReadonlySet<string>>(new Set());

  readonly query = this.queryState.asReadonly();
  readonly status = this.statusState.asReadonly();
  readonly sort = this.sortState.asReadonly();

  readonly statuses: readonly ('All' | ServiceStatus)[] = [
    'All',
    'Active',
    'Degraded',
    'Paused',
  ];

  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.status();
    const list = this.rows().filter((row) => {
      const matchStatus = status === 'All' || row.status === status;
      const matchQuery =
        !q || `${row.name} ${row.region}`.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
    const { key, direction } = this.sort();
    const sign = direction === 'ascending' ? 1 : -1;
    return list.sort((a, b) => {
      const x = a[key];
      const y = b[key];
      const order =
        typeof x === 'number' && typeof y === 'number'
          ? x - y
          : String(x).localeCompare(String(y));
      return sign * order;
    });
  });

  /** Only rows on the screen, so no action touches a row that a filter hides. */
  readonly selectedRows = computed(() =>
    this.visible().filter((row) => this.isSelected(row.id)),
  );
  readonly allSelected = computed(
    () =>
      this.visible().length > 0 &&
      this.selectedRows().length === this.visible().length,
  );

  constructor(private readonly rows: Signal<readonly ServiceRow[]>) {}

  search(query: string) {
    this.queryState.set(query);
  }

  filter(status: 'All' | ServiceStatus) {
    this.statusState.set(status);
  }

  /** Numbers start with the largest and text with the A. */
  sortBy(key: ServiceSortKey) {
    const numeric = key === 'latencyMs' || key === 'requestsPerMin';
    this.sortState.update((current) => {
      if (current.key !== key)
        return { key, direction: numeric ? 'descending' : 'ascending' };
      const up = current.direction === 'ascending';
      return { key, direction: up ? 'descending' : 'ascending' };
    });
  }

  isSelected(id: string) {
    return this.selectedState().has(id);
  }

  toggleRow(id: string) {
    this.selectedState.update((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  toggleAll() {
    const ids = this.visible().map((row) => row.id);
    this.selectedState.set(new Set(this.allSelected() ? [] : ids));
  }

  clearSelection() {
    this.selectedState.set(new Set());
  }
}
