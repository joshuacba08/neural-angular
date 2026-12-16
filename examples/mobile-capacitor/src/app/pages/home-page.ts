import { Component } from '@angular/core';
import {
  NCard,
  NCardContent,
  NCardDescription,
  NCardHeader,
  NCardTitle,
  NKnob,
  NStatCard,
} from '@neural/angular-ui';

@Component({
  selector: 'app-home-page',
  imports: [
    NCard,
    NCardContent,
    NCardDescription,
    NCardHeader,
    NCardTitle,
    NKnob,
    NStatCard,
  ],
  template: `
    <div class="page">
      <n-stat-card
        label="Requests"
        value="12.4k"
        icon="activity"
        trend="up"
        trendValue="+8%"
        [sparkline]="requests"
      />
      <n-stat-card label="Latency" value="182" unit="ms" icon="clock" />

      <n-card>
        <n-card-header>
          <n-card-title>Touch check</n-card-title>
          <n-card-description>
            Drag the knob with a finger. It only listens to the mouse today.
          </n-card-description>
        </n-card-header>
        <n-card-content>
          <n-knob label="Volume" />
        </n-card-content>
      </n-card>
    </div>
  `,
  styles: `
    .page {
      display: grid;
      gap: var(--n-space-4);
      padding: var(--n-space-4);
    }
  `,
})
export class HomePage {
  protected readonly requests = [4, 6, 5, 8, 7, 9, 12];
}
