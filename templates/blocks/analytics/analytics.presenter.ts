import { computed, signal, type Signal } from '@angular/core';

export interface DailySales {
  orders: number;
  revenue: number;
  visitors: number;
}

export type Period = 7 | 14 | 30;

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function change(current: number, previous: number) {
  if (!previous) return undefined;
  const percent = (100 * (current - previous)) / previous;
  const text = percent.toFixed(1);
  return (Number(text) > 0 ? '+' : '') + text + '%';
}

export class SalesPresenter {
  private readonly daysState = signal<Period>(7);
  readonly days = this.daysState.asReadonly();
  readonly periods: readonly { days: Period; label: string }[] = [
    { days: 7, label: '7 days' },
    { days: 14, label: '14 days' },
    { days: 30, label: '30 days' },
  ];
  readonly period = computed(() =>
    this.periods.find((period) => period.days === this.days()),
  );
  readonly series = computed(() => this.sales().slice(-this.days()));
  readonly totals = computed(() => {
    const rows = this.series();
    const orders = rows.map((row) => row.orders);
    const revenue = rows.map((row) => row.revenue);
    const visitors = rows.map((row) => row.visitors);
    const previous = this.sales().slice(-2 * this.days(), -this.days());
    const comparison =
      previous.length === this.days()
        ? {
            orders: change(sum(orders), sum(previous.map((row) => row.orders))),
            revenue: change(
              sum(revenue),
              sum(previous.map((row) => row.revenue)),
            ),
            traffic: change(
              sum(visitors),
              sum(previous.map((row) => row.visitors)),
            ),
          }
        : undefined;
    return {
      orders,
      revenue,
      visitors,
      comparison,
      orderCount: sum(orders),
      gross: sum(revenue),
      traffic: sum(visitors),
      conversion: sum(visitors) ? (100 * sum(orders)) / sum(visitors) : 0,
      average: sum(orders) ? sum(revenue) / sum(orders) : 0,
    };
  });
  constructor(private readonly sales: Signal<readonly DailySales[]>) {}
  selectPeriod(days: Period) {
    this.daysState.set(days);
  }
}
