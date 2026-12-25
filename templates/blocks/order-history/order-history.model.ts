import { computed, signal, type Signal } from '@angular/core';

export type OrderStatus = 'Delivered' | 'In transit' | 'Processing';

export interface CustomerOrder {
  readonly id: string;
  readonly date: string;
  readonly status: OrderStatus;
  readonly total: number;
  readonly items: readonly string[];
  readonly tracking: string;
}

export class OrderHistoryModel {
  readonly statusFilter = signal<'All' | OrderStatus>('All');
  readonly expandedId = signal<string | null>(null);

  readonly statuses: readonly ('All' | OrderStatus)[] = [
    'All',
    'In transit',
    'Processing',
    'Delivered',
  ];

  readonly visible = computed(() => {
    const filter = this.statusFilter();
    if (filter === 'All') return this.orders();
    return this.orders().filter((order) => order.status === filter);
  });

  constructor(private readonly orders: Signal<readonly CustomerOrder[]>) {}

  setFilter(status: 'All' | OrderStatus) {
    this.statusFilter.set(status);
  }

  toggleDetails(id: string) {
    this.expandedId.update((current) => (current === id ? null : id));
  }
}
