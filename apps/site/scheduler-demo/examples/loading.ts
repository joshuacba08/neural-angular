import {
  ChangeDetectionStrategy,
  Component,
  computed,
  resource,
  signal,
} from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
  type NSchedulerRangeChange,
} from '@neuralangular/angular-scheduler';

const DAY = 24 * 60 * 60 * 1000;

/** Takes the place of your server. It answers after a moment. */
async function loadEvents(from: Date, to: Date): Promise<NSchedulerEvent[]> {
  await new Promise((done) => setTimeout(done, 700));
  const days = Math.round((to.getTime() - from.getTime()) / DAY);
  return Array.from({ length: days }, (_, index) => {
    const day = Math.floor(from.getTime() / DAY) + index;
    const start = new Date(day * DAY + (9 + (day % 6)) * 3_600_000);
    return {
      id: `event-${day}`,
      title: `Event ${day % 100}`,
      start,
      end: new Date(start.getTime() + 3_600_000),
    };
  }).filter((_, index) => index % 3 !== 1);
}

@Component({
  selector: 'app-loaded-calendar',
  imports: [NScheduler],
  template: `
    <n-scheduler
      date="2027-01-13"
      timeZone="UTC"
      [views]="['month', 'week', 'day']"
      [events]="events.value() ?? []"
      (visibleRangeChange)="visible.set($event)"
    />
    <p class="log" role="status">{{ status() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadedCalendar {
  protected readonly visible = signal<NSchedulerRangeChange | undefined>(
    undefined,
  );

  protected readonly events = resource({
    params: () => this.visible(),
    loader: ({ params }) => loadEvents(params.from, params.to),
  });

  protected readonly status = computed(() => {
    const range = this.visible();
    if (!range) return '';
    const request = `GET /events?from=${range.start}&to=${range.end}`;
    return this.events.isLoading()
      ? `${request} · loading…`
      : `${request} · ${this.events.value()?.length ?? 0} events`;
  });
}
