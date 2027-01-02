import { httpResource } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  applyUpdates,
  NScheduler,
  NSchedulerDetailsTemplate,
  type NSchedulerEvent,
  type NSchedulerRangeChange,
  type NSchedulerUpdates,
  type NSchedulerView,
  parseRecurrence,
} from '@neuralangular/angular-scheduler';
import { NAlert } from '@neuralangular/angular-ui';

interface Meeting {
  id: string;
  title: string;
  /** ISO 8601, in UTC. */
  start: string;
  end: string;
  room: string;
  /** Rule of iCalendar, such as `FREQ=WEEKLY;BYDAY=MO`. */
  rule?: string;
}

@Component({
  selector: 'app-team-calendar',
  imports: [NAlert, NScheduler, NSchedulerDetailsTemplate],
  template: `
    @if (meetings.error()) {
      <n-alert variant="danger" title="The events did not load" />
    }
    <n-scheduler
      ariaLabel="Team calendar"
      timeZone="Europe/Madrid"
      [(view)]="view"
      [events]="events()"
      [firstDayOfWeek]="1"
      editable
      searchable
      undoable
      [businessHours]="[
        { days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' },
      ]"
      (visibleRangeChange)="visible.set($event)"
      quickCreate
      (eventCreate)="create($event)"
      (eventChange)="change($event.updates)"
      (undo)="change($event)"
    >
      <ng-template nSchedulerDetails let-event>
        <p>Room: {{ event.data.room }}</p>
      </ng-template>
    </n-scheduler>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamCalendar {
  protected readonly view = signal<NSchedulerView>('week');
  protected readonly visible = signal<NSchedulerRangeChange | undefined>(
    undefined,
  );

  /** Loads again when the calendar shows other days. */
  protected readonly meetings = httpResource<Meeting[]>(() => {
    const range = this.visible();
    return range
      ? {
          url: '/api/events',
          params: {
            from: range.from.toISOString(),
            to: range.to.toISOString(),
          },
        }
      : undefined;
  });
  /** New events, and the ones that a person moved. */
  private readonly drafts = signal<NSchedulerEvent<{ room: string }>[]>([]);
  private readonly removed = signal<readonly string[]>([]);

  protected readonly events = computed(
    (): NSchedulerEvent<{ room: string }>[] => {
      const updates = { save: this.drafts(), remove: this.removed() };
      const saved = this.meetings.hasValue() ? this.meetings.value() : [];
      return applyUpdates(
        saved.map(({ id, title, start, end, room, rule }) => ({
          id,
          title,
          start: new Date(start),
          end: new Date(end),
          recurrence: rule ? parseRecurrence(rule) : undefined,
          data: { room },
        })),
        updates,
      );
    },
  );

  /** Send `updates` to your server here. If it fails, show the events as before. */
  protected change(updates: NSchedulerUpdates<{ room: string }>): void {
    const saved = new Set(updates.save.map(({ id }) => id));
    this.drafts.update((drafts) => applyUpdates(drafts, updates));
    this.removed.update((ids) => [
      ...ids.filter((id) => !saved.has(id)),
      ...updates.remove,
    ]);
  }

  /** A person wrote a title next to the hour. Save the event in your server. */
  protected create(event: NSchedulerEvent): void {
    const data = { room: 'To be decided' };
    this.drafts.update((drafts) => [...drafts, { ...event, data }]);
  }
}
