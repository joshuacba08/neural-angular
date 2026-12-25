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

export class ServiceTableModel {
  readonly query = signal('');
  readonly status = signal<'All' | ServiceStatus>('All');
  readonly sortBy = signal<'name' | 'latencyMs' | 'requestsPerMin'>('requestsPerMin');
  readonly selectedIds = signal<ReadonlySet<string>>(new Set());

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
    const key = this.sortBy();
    return [...list].sort((a, b) =>
      key === 'name' ? a.name.localeCompare(b.name) : b[key] - a[key],
    );
  });

  readonly selectedRows = computed(() => {
    const ids = this.selectedIds();
    return this.rows().filter((row) => ids.has(row.id));
  });

  constructor(private readonly rows: Signal<readonly ServiceRow[]>) {}

  toggleRow(id: string) {
    this.selectedIds.update((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  clearSelection() {
    this.selectedIds.set(new Set());
  }
}
