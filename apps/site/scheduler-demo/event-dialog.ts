import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  addDays,
  changeEvent,
  fromZonedTime,
  isOccurrence,
  type NSchedulerEvent,
  type NSchedulerRecurrence,
  type NSchedulerScope,
  type NSchedulerUpdates,
  removeEvent,
  toZonedTime,
} from '@neuralangular/angular-scheduler';
import {
  NButton,
  NDatePicker,
  NDialogComponent,
  NInput,
  NSelect,
  NSelectButton,
  type NSelectOption,
  NSwitch,
} from '@neuralangular/angular-ui';

import { type Details, PEOPLE } from './events';

interface Fields {
  title: string;
  place: string;
  people: readonly string[];
  allDay: boolean;
  /** `2027-01-15`. */
  startDate: string;
  endDate: string;
  /** `09:30`. */
  startTime: string;
  endTime: string;
  repeat: Repeat;
  scope: NSchedulerScope;
}

type Repeat = 'never' | 'same' | NSchedulerRecurrence['frequency'];
const REPEATS: readonly NSelectOption[] = [
  { value: 'never', label: 'It does not repeat' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
  { value: 'yearly', label: 'Every year' },
];
const SCOPES: readonly NSelectOption[] = [
  { value: 'one', label: 'Only this event' },
  { value: 'following', label: 'This event and the following ones' },
  { value: 'all', label: 'All the events' },
];

const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');
const TIME = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' });
const QUARTERS = Array.from({ length: 96 }, (_, index) => `${pad(index / 4)}:${pad((index % 4) * 15)}`);

/** Every 15 minutes, and the time that the event has now. */
function timeOptions(current: string): NSelectOption[] {
  return [...new Set([...QUARTERS, current])].sort().map((value) => ({
    value,
    label: TIME.format(new Date(`2000-01-01T${value}:00Z`)),
  }));
}

/** Form to create, change and delete an event. */
@Component({
  selector: 'app-event-dialog',
  imports: [NButton, NDatePicker, NDialogComponent, NInput, NSelect, NSelectButton, NSwitch],
  template: `
    <n-dialog
      size="md"
      [header]="isNew() ? 'New event' : 'Edit event'"
      [(visible)]="visible"
    >
      <form class="event-form" (submit)="$event.preventDefault(); submit()">
        <n-input
          label="Title"
          placeholder="Add a title"
          maxLength="80"
          [value]="fields().title"
          (valueChange)="set({ title: $event })"
        />
        <n-input
          label="Place"
          placeholder="Room, address or video call"
          maxLength="80"
          [value]="fields().place"
          (valueChange)="set({ place: $event })"
        />
        <n-select-button
          class="event-form__wide"
          label="People"
          field="title"
          multiple
          [options]="people"
          [value]="chosen()"
          (valueChange)="choose($event)"
        />
        <n-switch
          class="event-form__wide"
          label="All day"
          [checked]="fields().allDay"
          (checkedChange)="set({ allDay: $event })"
        />
        <div class="event-form__dates" [class.event-form__dates--times]="!fields().allDay">
          <n-datepicker
            display="popup"
            firstDayOfWeek="1"
            [clearable]="false"
            [label]="fields().allDay ? 'First day' : 'Starts'"
            [value]="toPicker(fields().startDate)"
            (valueChange)="set({ startDate: fromPicker($event) })"
          />
          @if (!fields().allDay) {
            <n-select
              ariaLabel="Start time"
              [options]="startTimes()"
              [value]="fields().startTime"
              (valueChange)="set({ startTime: $event })"
            />
          }
          <n-datepicker
            display="popup"
            firstDayOfWeek="1"
            [clearable]="false"
            [label]="fields().allDay ? 'Last day' : 'Ends'"
            [value]="toPicker(fields().endDate)"
            (valueChange)="set({ endDate: fromPicker($event) })"
          />
          @if (!fields().allDay) {
            <n-select
              ariaLabel="End time"
              [options]="endTimes()"
              [value]="fields().endTime"
              (valueChange)="set({ endTime: $event })"
            />
          }
        </div>
        <n-select
          label="Repeat"
          [options]="repeatOptions()"
          [disabled]="repeats() && fields().scope === 'one'"
          [value]="fields().repeat"
          (valueChange)="set({ repeat: $any($event) })"
        />
        @if (repeats()) {
          <n-select
            label="Change or delete"
            [options]="scopeOptions"
            [value]="fields().scope"
            (valueChange)="changeScope($any($event))"
          />
        }
        <p class="event-form__error" role="alert">{{ error() }}</p>
        <footer class="event-form__actions">
          @if (!isNew()) {
            <n-button variant="ghost" (click)="remove()">Delete</n-button>
          }
          <span></span>
          <n-button variant="neutral" (click)="visible.set(false)">Cancel</n-button>
          <n-button type="submit">Save</n-button>
        </footer>
      </form>
    </n-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventDialog {
  /** Time zone of the calendar. The form uses the same one. */
  readonly zone = input.required<string>();
  readonly events = input.required<readonly NSchedulerEvent<Details>[]>();
  /** What to save and to delete. */
  readonly changed = output<NSchedulerUpdates<Details>>();

  protected readonly people = PEOPLE.filter(({ parentId }) => parentId);
  protected readonly scopeOptions = SCOPES;
  protected readonly isNew = signal(true);
  /** Whether it is one of an event that repeats. */
  protected readonly repeats = signal(false);
  protected readonly error = signal('');
  protected readonly fields = signal<Fields>({
    title: '',
    place: '',
    people: [],
    allDay: true,
    startDate: '',
    endDate: '',
    startTime: '09:00',
    endTime: '10:00',
    repeat: 'never',
    scope: 'one',
  });
  protected readonly visible = signal(false);
  protected readonly repeatOptions = computed(() =>
    this.repeats() ? [{ value: 'same', label: 'As now' }, ...REPEATS] : REPEATS,
  );
  protected readonly startTimes = computed(() => timeOptions(this.fields().startTime));
  protected readonly endTimes = computed(() => timeOptions(this.fields().endTime));
  protected readonly chosen = computed(() =>
    this.people.filter(({ id }) => this.fields().people.includes(id)),
  );
  private event!: NSchedulerEvent<Details>;

  open(event: NSchedulerEvent<Details>, options: { isNew: boolean }): void {
    this.event = event;
    this.isNew.set(options.isNew);
    this.repeats.set(isOccurrence(event));
    this.error.set('');
    this.fields.set({
      title: event.title,
      place: event.data?.place ?? '',
      people: event.resourceIds ?? [],
      repeat: isOccurrence(event) ? 'same' : 'never',
      scope: 'one',
      ...(event.allDay
        ? // People write the last day, and the event has the day after it.
          {
            allDay: true,
            startDate: event.start,
            endDate: addDays(event.end, -1),
            startTime: '09:00',
            endTime: '10:00',
          }
        : { allDay: false, ...this.fieldsOf(event.start, event.end) }),
    });
    this.visible.set(true);
  }

  protected set(changes: Partial<Fields>): void {
    this.error.set('');
    this.fields.update((fields) => ({ ...fields, ...changes }));
  }

  protected choose(people: readonly { id: string }[] | null): void {
    this.set({ people: (people ?? []).map(({ id }) => id) });
  }

  /** The date picker uses the midnight of the browser. */
  protected toPicker(date: string): Date {
    return new Date(`${date}T00:00`);
  }

  protected fromPicker(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  /** One event alone cannot have another rule. */
  protected changeScope(scope: NSchedulerScope): void {
    this.set(scope === 'one' ? { scope, repeat: 'same' } : { scope });
  }

  protected submit(): void {
    const { title, place, people, allDay, startDate, endDate, repeat, scope } =
      this.fields();
    const start = `${startDate}T${this.fields().startTime}`;
    const end = `${endDate}T${this.fields().endTime}`;
    if (allDay ? endDate < startDate : end <= start) {
      this.error.set('The event has to end after it starts.');
      return;
    }
    const details = {
      ...this.event,
      recurrence: this.ruleOf(repeat),
      title: title.trim() || 'Event without title',
      resourceIds: people,
      data: { place },
    };
    const next: NSchedulerEvent<Details> = allDay
      ? { ...details, allDay: true, start: startDate, end: addDays(endDate, 1) }
      : {
          ...details,
          allDay: false,
          start: this.toDate(start),
          end: this.toDate(end),
        };
    this.changed.emit(
      changeEvent(
        this.events(),
        { previous: this.event, next, scope },
        this.zone(),
      ),
    );
    this.visible.set(false);
  }

  protected remove(): void {
    const { scope } = this.fields();
    this.changed.emit(
      removeEvent(this.events(), { event: this.event, scope }, this.zone()),
    );
    this.visible.set(false);
  }

  private ruleOf(repeat: Repeat): NSchedulerRecurrence | undefined {
    if (repeat === 'same') return this.event.recurrence;
    return repeat === 'never'
      ? undefined
      : { frequency: repeat, timeZone: this.zone() };
  }

  private fieldsOf(start: Date, end: Date) {
    const from = toZonedTime(start, this.zone());
    const to = toZonedTime(end, this.zone());
    const time = (minutes: number) => `${pad(minutes / 60)}:${pad(minutes % 60)}`;
    return {
      startDate: from.date,
      startTime: time(from.minutes),
      endDate: to.date,
      endTime: time(to.minutes),
    };
  }

  private toDate(field: string): Date {
    const [hours, minutes] = field.slice(11).split(':').map(Number);
    return fromZonedTime(
      field.slice(0, 10),
      hours! * 60 + minutes!,
      this.zone(),
    );
  }
}
