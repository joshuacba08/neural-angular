import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerCategory,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';
import { NSelect, NSwitch } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-calendar-look',
  imports: [NScheduler, NSelect, NSwitch],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="eventStyle"
        [options]="styles"
        [value]="style()"
        (valueChange)="style.set($any($event))"
      />
      <n-switch
        label="secondTimeZone"
        [checked]="second()"
        (checkedChange)="second.set($event)"
      />
      <n-switch
        label="sidebar"
        [checked]="sidebar()"
        (checkedChange)="sidebar.set($event)"
      />
    </div>
    <n-scheduler
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['day', 'week', 'month']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [sidebar]="sidebar()"
      [eventStyle]="style()"
      [secondTimeZone]="second() ? 'Asia/Tokyo' : undefined"
      [categories]="categories"
      [events]="events()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarLook {
  protected readonly style = signal<'solid' | 'soft' | 'outline'>('soft');
  protected readonly styles = ['solid', 'soft', 'outline'].map((value) => ({
    value,
    label: value,
  }));
  protected readonly second = signal(true);
  protected readonly sidebar = signal(false);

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
