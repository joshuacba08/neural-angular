import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerCategory,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';

@Component({
  selector: 'app-categories',
  imports: [NScheduler],
  template: `
    <n-scheduler
      date="2027-01-13"
      timeZone="UTC"
      [views]="['month', 'agenda']"
      [categories]="categories"
      [(visibleCategories)]="visible"
      [events]="events"
    />
    <p class="log" role="status">
      visibleCategories: {{ visible()?.join(', ') ?? 'null (all)' }}
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categories {
  protected readonly visible = signal<readonly string[] | null>(null);

  protected readonly categories: readonly NSchedulerCategory[] = [
    { id: 'team', title: 'Team', color: 'primary' },
    { id: 'clients', title: 'Clients', color: 'success' },
    { id: 'releases', title: 'Releases', color: 'warning' },
  ];

  protected readonly events: readonly NSchedulerEvent[] = [
    day('planning', 'Planning', '2027-01-05', 'team'),
    day('visit', 'Client visit', '2027-01-07', 'clients'),
    day('beta', 'Beta', '2027-01-12', 'releases'),
    day('retro', 'Retrospective', '2027-01-15', 'team'),
    day('demo', 'Demo', '2027-01-20', 'clients'),
    day('launch', 'Launch', '2027-01-26', 'releases', '2027-01-29'),
  ];
}

function day(
  id: string,
  title: string,
  start: string,
  category: string,
  end = start,
): NSchedulerEvent {
  return {
    id,
    title,
    categoryIds: [category],
    start: new Date(`${start}T10:00:00Z`),
    end: new Date(`${end}T12:00:00Z`),
  };
}
