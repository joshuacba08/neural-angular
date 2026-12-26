import { ChangeDetectionStrategy, Component, InjectionToken, input } from '@angular/core';

let nextSyncGroupId = 0;

/**
 * Internal token provided by `<n-synced-charts>` so descendant `<n-chart>`
 * components automatically share an ECharts sync group.
 */
export const NEURAL_CHART_SYNC_GROUP = new InjectionToken<() => string>(
  'NEURAL_CHART_SYNC_GROUP',
);

/**
 * Coordinates tooltips, crosshairs, and dataZoom across all descendant `<n-chart>`
 * instances using ECharts `connect(group)`.
 */
@Component({
  selector: 'n-synced-charts',
  standalone: true,
  providers: [
    {
      provide: NEURAL_CHART_SYNC_GROUP,
      useFactory: () => {
        const fallback = `n-chart-sync-${++nextSyncGroupId}`;
        return () => fallback;
      },
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  styles: [
    `
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: var(--n-space-4, 16px);
        width: 100%;
      }
    `,
  ],
})
export class NSyncedCharts {
  /** Explicit sync group identifier. Defaults to an auto-generated unique group ID. */
  readonly group = input<string>(`n-chart-sync-${++nextSyncGroupId}`);
}
