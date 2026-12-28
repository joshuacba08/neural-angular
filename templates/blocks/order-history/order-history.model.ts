import { computed, signal, type Signal } from '@angular/core';

export type OrderStatus = 'Delivered' | 'In transit' | 'Processing';

export interface CustomerOrder {
  readonly id: string;
  readonly date: string;
  readonly status: OrderStatus;
  readonly total: number;
  readonly items: readonly string[];
  /** Tracking number, if the order already has one. */
  readonly tracking?: string;
}

export class OrderHistoryModel {
  private readonly filterState = signal<'All' | OrderStatus>('All');
  private readonly expandedState = signal<string | null>(null);
  readonly statusFilter = this.filterState.asReadonly();
  readonly expandedId = this.expandedState.asReadonly();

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
    this.filterState.set(status);
  }

  toggleDetails(id: string) {
    this.expandedState.update((current) => (current === id ? null : id));
  }
}
