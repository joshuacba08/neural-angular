import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerCategory,
  type NSchedulerEvent,
  type NSchedulerRangeAction,
} from '@neuralangular/angular-scheduler';

@Component({
  selector: 'app-quick-create',
  imports: [NScheduler],
  template: `
    <n-scheduler
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      sidebar
      quickCreate
      [views]="['day', 'week', 'month', 'agenda']"
      [firstDayOfWeek]="1"
      [categories]="categories"
      [events]="events()"
      [rangeActions]="[{ id: 'details', title: 'More options' }]"
      (eventCreate)="add($event)"
      (rangeAction)="openForm($event)"
    />
    <p class="log" role="status">{{ last() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickCreate {
  protected readonly last = signal('Click an hour, or drag over several.');
  protected readonly categories: readonly NSchedulerCategory[] = [
    { id: 'team', title: 'Team', color: 'primary' },
    { id: 'product', title: 'Product', color: 'secondary' },
    { id: 'clients', title: 'Clients', color: 'success' },
  ];

  protected readonly events = signal<readonly NSchedulerEvent[]>([
    at(11, 9, 10.5, 'Planning', 'team'),
    at(12, 10, 12, 'Design review', 'product'),
    at(12, 14, 15, 'One to one', 'team'),
    at(13, 9, 9.5, 'Standup', 'team'),
    at(13, 13, 15.5, 'Client visit', 'clients'),
    at(14, 11, 12.5, 'Demo', 'clients'),
    at(15, 15, 16, 'Retrospective', 'product'),
  ]);

  protected add(event: NSchedulerEvent): void {
    this.events.update((events) => [...events, event]);
    this.last.set(`eventCreate: ${event.title}`);
  }

  /** Here your app opens its own form, with what the person wrote. */
  protected openForm({ title }: NSchedulerRangeAction): void {
    this.last.set(`rangeAction: your form opens with "${title}"`);
  }
}

function at(
  day: number,
  from: number,
  to: number,
  title: string,
  category: string,
): NSchedulerEvent {
  const time = (hour: number) => new Date(Date.UTC(2027, 0, day, 0, hour * 60));
  return {
    id: `${title}-${day}`,
    title,
    categoryIds: [category],
    start: time(from),
    end: time(to),
  };
}
