import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import {
  NChart,
  NChartReferenceLine,
  NChartSeries,
  NKpiChartCard,
  NRankedBarCard,
  type NRankedBarItem,
} from '@neuralangular/angular-charts';

export interface Analytics {
  /** Labels of the x axis, one for each value of `requests` and `errors`. */
  days: readonly string[];
  requests: readonly number[];
  errors: readonly number[];
  /** Errors per day that should not be exceeded. */
  errorLimit: number;
  regions: readonly NRankedBarItem[];
}

@Component({
  selector: 'app-analytics-dashboard',
  imports: [
    NChart,
    NChartReferenceLine,
    NChartSeries,
    NKpiChartCard,
    NRankedBarCard,
  ],
  template: `
    <div class="cards">
      <n-kpi-chart-card
        title="Requests"
        valueLabel="in this period"
        [value]="total()"
        [data]="analytics().requests"
        [labels]="analytics().days"
      />
      <n-ranked-bar-card
        title="Requests by region"
        [items]="analytics().regions"
      />
    </div>
    <n-chart
      title="Errors per day"
      height="320px"
      emptyText="No errors in this period"
      [categories]="analytics().days"
      [empty]="analytics().errors.length === 0"
    >
      <n-chart-series name="Errors" type="bar" [data]="analytics().errors" />
      <n-chart-reference-line label="Limit" [value]="analytics().errorLimit" />
    </n-chart>
  `,
  styles: `
    :host {
      display: grid;
      gap: 16px;
    }
    .cards {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalyticsDashboard {
  readonly analytics = input.required<Analytics>();

  protected readonly total = computed(() =>
    this.analytics()
      .requests.reduce((sum, value) => sum + value, 0)
      .toLocaleString('en'),
  );
}
