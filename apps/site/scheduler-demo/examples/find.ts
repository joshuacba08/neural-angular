import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  applyUpdates,
  NScheduler,
  type NSchedulerAction,
  type NSchedulerEvent,
  type NSchedulerEventAction,
  type NSchedulerUpdates,
  removeEvent,
  revertUpdates,
} from '@neuralangular/angular-scheduler';

@Component({
  selector: 'app-find-and-undo',
  imports: [NScheduler],
  template: `
    <div class="bar">
      <p>
        Select two events with <kbd>Ctrl</kbd> and a click, and drag one. Then
        press <kbd>Ctrl</kbd> + <kbd>Z</kbd>. To find the workshop of March,
        press <kbd>/</kbd> in the calendar.
      </p>
    </div>
    <n-scheduler
      #calendar
      editable
      quickCreate
      eventSelection
      searchable
      undoable
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['day', 'week', 'month', 'agenda']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [events]="events()"
      [(selectedEvents)]="selected"
      [eventActions]="actions"
      (eventAction)="remove($event, calendar)"
      (eventCreate)="apply({ save: [$event], remove: [] })"
      (eventChange)="apply($event.updates)"
      (undo)="apply($event)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FindAndUndo {
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly events = signal<readonly NSchedulerEvent[]>([
    at('planning', 'Planning', '01-11', 9, 10.5),
    at('review', 'Design review', '01-12', 10, 12),
    at('lunch', 'Team lunch', '01-13', 13, 14),
    at('client', 'Client visit', '01-14', 11, 12.5),
    at('workshop', 'Workshop', '03-17', 9, 13),
  ]);
  protected readonly actions: readonly NSchedulerAction<
    readonly NSchedulerEvent[]
  >[] = [{ id: 'delete', title: 'Delete', shortcut: 'Delete', danger: true }];

  /** What your app does can also have an Undo button. */
  protected remove(
    { events }: NSchedulerEventAction,
    calendar: NScheduler,
  ): void {
    const before = this.events();
    const remove = events.flatMap(
      (event) => removeEvent(before, { event, scope: 'one' }, 'UTC').remove,
    );
    const updates = { save: [], remove };
    this.apply(updates);
    this.selected.set([]);
    calendar.offerUndo(
      events.length === 1
        ? `${events[0]!.title} deleted`
        : `${events.length} events deleted`,
      revertUpdates(before, updates),
    );
  }

  protected apply(updates: NSchedulerUpdates): void {
    this.events.update((events) => applyUpdates(events, updates));
  }
}

function at(
  id: string,
  title: string,
  day: string,
  from: number,
  to: number,
): NSchedulerEvent {
  const midnight = Date.parse(`2027-${day}T00:00:00Z`);
  const time = (hour: number) => new Date(midnight + hour * 3_600_000);
  return { id, title, start: time(from), end: time(to) };
}
