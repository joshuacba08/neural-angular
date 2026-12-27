import { Component } from '@angular/core';
import {
  NCarousel,
  NCarouselItemTemplate,
  NStatCard,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'n-activity-panel',
  imports: [NCarousel, NCarouselItemTemplate, NStatCard],
  styleUrl: '../shared/feature.css',
  template: `
    <aside data-n-theme="dark">
      <h2>Workspace activity</h2>
      <n-carousel
        [value]="reports"
        [numVisible]="1"
        [showNavigators]="false"
        ariaLabel="Workspace reports"
      >
        <ng-template nCarouselItem let-report>
          <h3>{{ report.period }}</h3>
          <div class="metrics">
            @for (metric of report.metrics; track metric.title) {
              <n-stat-card
                [label]="metric.title"
                [value]="metric.value"
                [progress]="metric.progress"
                [sparkline]="metric.history ?? []"
                [sparklineVariant]="$even ? 'primary' : 'accent'"
                [valueTone]="$even ? 'primary' : 'accent'"
                [description]="
                  metric.progress ? metric.progress + '% of tasks' : undefined
                "
              />
            }
          </div>
        </ng-template>
      </n-carousel>
    </aside>
  `,
})
export class ActivityPanel {
  readonly reports = [
    {
      period: 'This week',
      metrics: [
        {
          title: 'Tasks',
          value: 425,
          history: [350, 364, 361, 382, 385, 407, 425],
        },
        {
          title: 'Completed',
          value: 318,
          history: [280, 283, 295, 296, 311, 313, 318],
        },
        { title: 'In progress', value: 87, progress: 20 },
        { title: 'In review', value: 20, progress: 5 },
      ],
    },
    {
      period: 'Last week',
      metrics: [
        {
          title: 'Tasks',
          value: 350,
          history: [281, 310, 297, 321, 342, 333, 350],
        },
        {
          title: 'Completed',
          value: 280,
          history: [237, 241, 259, 260, 267, 272, 280],
        },
        { title: 'In progress', value: 35, progress: 10 },
        { title: 'In review', value: 35, progress: 10 },
      ],
    },
  ];
}
