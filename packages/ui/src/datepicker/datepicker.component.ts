import {
  APP_ID,
  Component,
  ElementRef,
  InjectionToken,
  Injector,
  LOCALE_ID,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';

type DatePickerRange = [Date | null, Date | null];
type DatePickerValue = Date | DatePickerRange | null;

const dayOffsets: Readonly<Partial<Record<string, number>>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};
const DATEPICKER_IDS = new InjectionToken('Neural date picker IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/** Calendar that selects a date or a range. Works with Angular forms. */
@Component({
  selector: 'n-datepicker',
  standalone: true,
  imports: [NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NDatePicker),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div class="n-datepicker">
      @if (label()) {
        <div class="n-datepicker__label" [id]="labelId">{{ label() }}</div>
      }
      <!-- Calendar Header -->
      <div class="n-datepicker__header">
        <button
          type="button"
          class="n-datepicker__nav-btn"
          [attr.aria-label]="t.previousMonth"
          [disabled]="formDisabled()"
          (click)="prevMonth()"
        >
          <n-icon name="chevron-left" size="sm" aria-hidden="true" />
        </button>
        <span
          class="n-datepicker__title"
          [id]="monthId"
          aria-live="polite"
          aria-atomic="true"
          >{{ monthLabel() }}</span
        >
        <button
          type="button"
          class="n-datepicker__nav-btn"
          [attr.aria-label]="t.nextMonth"
          [disabled]="formDisabled()"
          (click)="nextMonth()"
        >
          <n-icon name="chevron-right" size="sm" aria-hidden="true" />
        </button>
      </div>

      <span class="n-datepicker__sr-only" [id]="helpId">
        {{ t.calendarHelp }}
      </span>
      <span class="n-datepicker__sr-only" [id]="statusId" role="status">{{
        selectionStatus()
      }}</span>
      @if (selectionMode() === 'range') {
        <span class="n-datepicker__sr-only" [id]="rangeStartId"
          >{{ t.rangeStart }}</span
        >
        <span class="n-datepicker__sr-only" [id]="rangeEndId">{{ t.rangeEnd }}</span>
        <span class="n-datepicker__sr-only" [id]="rangeInteriorId"
          >{{ t.insideRange }}</span
        >
      }

      <!-- Calendar Grid -->
      <div
        class="n-datepicker__grid"
        role="grid"
        [attr.aria-labelledby]="label() ? labelId + ' ' + monthId : monthId"
        [attr.aria-describedby]="helpId + ' ' + statusId"
        [attr.aria-disabled]="formDisabled() ? 'true' : null"
        [attr.aria-multiselectable]="
          selectionMode() === 'range' ? 'true' : null
        "
      >
        <div class="n-datepicker__week" role="row">
          @for (name of weekdayNames(); track name; let i = $index) {
            <div
              class="n-datepicker__grid-label"
              role="columnheader"
              [attr.aria-label]="name"
            >
              {{ weekdayLabels()[i] }}
            </div>
          }
        </div>
        @for (week of weeks(); track $index) {
          <div class="n-datepicker__week" role="row">
            @for (cell of week; track cell.date.getTime()) {
              @let selected = isSelected(cell.date);
              @let inRange = isRange(cell.date);
              <div role="gridcell" [attr.aria-selected]="selected || inRange">
                <button
                  type="button"
                  class="dp-day"
                  [class.dp-day--muted]="!cell.isCurrentMonth"
                  [class.dp-sel]="selected"
                  [class.dp-range]="inRange"
                  [attr.aria-label]="formatDate(cell.date)"
                  [attr.aria-current]="isToday(cell.date) ? 'date' : null"
                  [attr.aria-describedby]="
                    rangeDescriptionId(cell.date, inRange)
                  "
                  [attr.data-date]="cell.date.getTime()"
                  [disabled]="formDisabled()"
                  [tabIndex]="
                    !formDisabled() && cell.date.getTime() === tabStop()
                      ? 0
                      : -1
                  "
                  (focus)="focusedDate.set(cell.date.getTime())"
                  (keydown)="onDayKeydown($event, cell.date)"
                  (click)="onDayClick(cell.date)"
                >
                  {{ cell.day }}
                </button>
              </div>
            }
          </div>
        }
      </div>

      <!-- Action Footer -->
      <div class="n-datepicker__footer">
        <button
          type="button"
          class="nn-btn nn-btn-gm nn-btn-sm"
          [disabled]="formDisabled()"
          (click)="selectToday()"
        >
          {{ t.today }}
        </button>
        <button
          type="button"
          class="nn-btn nn-btn-f nn-btn-sm"
          [disabled]="formDisabled()"
          (click)="applySelection()"
        >
          {{ t.applyDate }}
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        min-width: 252px;
        box-sizing: border-box;
      }

      .n-datepicker {
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-primary, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        border-radius: var(--n-radius-lg);
        padding: 16px;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.62));
      }

      .n-datepicker__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }

      .n-datepicker__label {
        margin-bottom: var(--n-space-2);
        color: var(--n-text-1);
        font-size: var(--n-font-size-14);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-datepicker__sr-only {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .n-datepicker__nav-btn {
        background: transparent;
        border: none;
        color: var(--n-text-3);
        cursor: pointer;
        padding: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--n-radius-sm);
        transition: background var(--n-transition-fast);
      }

      .n-datepicker__nav-btn:hover {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
      }

      .n-datepicker__title {
        font-size: 13px;
        font-weight: var(--n-font-weight-semibold, 600);
        color: var(--n-text-1);
      }

      .n-datepicker__grid {
        display: grid;
        gap: 1px;
        text-align: center;
        margin-bottom: 12px;
      }

      .n-datepicker__week {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 1px;
      }

      .n-datepicker__grid-label {
        font-size: 9px;
        color: var(--n-text-3);
        padding: 3px 0;
        font-family: var(--n-font-mono);
        text-transform: uppercase;
        font-weight: 700;
      }

      .dp-day {
        width: 100%;
        background: transparent;
        border: 0;
        font: inherit;
        font-size: 11.5px;
        padding: 6px 0;
        border-radius: 5px;
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          background var(--n-transition-fast),
          color var(--n-transition-fast);
        text-align: center;
        user-select: none;
      }

      .dp-day:focus-visible,
      .n-datepicker__nav-btn:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      .dp-day:hover {
        background: rgb(var(--n-ink) / 0.07);
        color: var(--n-text-1);
      }

      .dp-day--muted {
        color: var(--n-text-3);
        opacity: 0.5;
      }

      .dp-range {
        background: rgba(66, 133, 244, 0.06);
        color: var(--n-text-2);
        border-radius: 0;
      }

      .dp-sel {
        background: var(
          --n-gradient-primary-secondary,
          var(--n-gradient-gemini)
        );
        color: #fff !important;
        font-weight: 700;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
      }

      .n-datepicker__footer {
        display: flex;
        gap: 6px;
      }

      /* Native prototype style replicas */
      .nn-btn {
        flex: 1;
        height: 32px;
        border-radius: var(--n-radius-sm, 6px);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        transition: all 150ms;
        box-sizing: border-box;
      }

      .nn-btn-gm {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        color: #fff;
      }

      .nn-btn-f {
        background: var(--n-surface-3);
        border: 1px solid var(--n-border-2);
        color: var(--n-text-2);
      }

      .nn-btn-f:hover {
        background: var(--n-surface-4);
        color: var(--n-text-1);
      }

      button:disabled {
        cursor: not-allowed;
      }
    `,
  ],
})
export class NDatePicker implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  private readonly dateFormat = new Intl.DateTimeFormat(this.locale, {
    dateStyle: 'full',
  });
  private readonly today = new Date();
  private readonly calendarId = `n-datepicker-${inject(APP_ID)}-${++inject(DATEPICKER_IDS).next}`;
  protected readonly labelId = `${this.calendarId}-label`;
  protected readonly monthId = `${this.calendarId}-month`;
  protected readonly helpId = `${this.calendarId}-help`;
  protected readonly statusId = `${this.calendarId}-status`;
  protected readonly rangeStartId = `${this.calendarId}-start`;
  protected readonly rangeEndId = `${this.calendarId}-end`;
  protected readonly rangeInteriorId = `${this.calendarId}-interior`;
  private pendingDayFocus: number | null = null;

  /** Visible field label. */
  readonly label = input('');
  /** Selects one date or a start and end date. */
  readonly selectionMode = input<'single' | 'range'>('single');
  /** First column of the calendar: 0 is Sunday and 1 is Monday. */
  readonly firstDayOfWeek = input(0, { transform: numberAttribute });

  /** Selected date or range. */
  readonly value = model<any>(null);
  /** Emitted when the selection changes. */
  readonly select = output<any>();
  /** Emitted with the selection when the user presses the apply button. */
  readonly apply = output<any>();

  private readonly formValue = signal<DatePickerValue | undefined>(undefined);
  protected readonly formDisabled = signal(false);
  private readonly currentSelection = computed(() => {
    const value = this.formValue();
    return value === undefined ? this.value() : value;
  });
  private onChange: (value: DatePickerValue) => void = () => {};
  private onTouched: () => void = () => {};

  readonly currentMonth = signal(this.today.getMonth());
  readonly currentYear = signal(this.today.getFullYear());

  readonly weekdayLabels = computed(() => this.weekdays('narrow'));
  protected readonly weekdayNames = computed(() => this.weekdays('long'));
  readonly monthNames = Array.from({ length: 12 }, (_, month) =>
    new Intl.DateTimeFormat(this.locale, { month: 'long' }).format(
      new Date(2000, month, 1),
    ),
  );

  protected readonly monthLabel = computed(
    () => `${this.monthNames[this.currentMonth()]} ${this.currentYear()}`,
  );
  protected readonly selectionStatus = computed(() => {
    const selection = this.currentSelection();
    if (this.selectionMode() === 'single') {
      const date = this.validDate(selection);
      return date
        ? this.t.selectedDate(this.formatDate(date))
        : this.t.chooseDate;
    }

    const start = this.validDate(
      Array.isArray(selection) ? selection[0] : null,
    );
    const end = this.validDate(Array.isArray(selection) ? selection[1] : null);
    if (start && end) {
      return this.t.selectedRange(
        this.formatDate(start),
        this.formatDate(end),
      );
    }
    if (start) {
      return this.t.selectedStart(this.formatDate(start));
    }
    return end ? this.t.selectedEnd(this.formatDate(end)) : this.t.chooseStartDate;
  });
  protected readonly focusedDate = signal<number | null>(null);
  protected readonly weeks = computed(() => {
    const days = this.days();
    return Array.from({ length: 6 }, (_, week) =>
      days.slice(week * 7, (week + 1) * 7),
    );
  });
  protected readonly tabStop = computed(() => {
    const days = this.weeks().flat();
    const focusedDate = this.focusedDate();
    if (
      focusedDate !== null &&
      days.some(({ date }) => date.getTime() === focusedDate)
    ) {
      return focusedDate;
    }
    const currentMonth = days.filter((day) => day.isCurrentMonth);
    const day =
      currentMonth.find(({ date }) => this.isSelected(date)) ??
      currentMonth.find(({ date }) => this.isSameDate(date, this.today)) ??
      currentMonth[0];
    return day.date.getTime();
  });

  protected formatDate(date: Date): string {
    return this.dateFormat.format(date);
  }

  protected isToday(date: Date): boolean {
    return this.isSameDate(date, this.today);
  }

  protected rangeDescriptionId(date: Date, inRange: boolean): string | null {
    const selection = this.currentSelection();
    if (this.selectionMode() !== 'range' || !Array.isArray(selection)) {
      return null;
    }
    const [start, end] = selection;
    const isStart = start instanceof Date && this.isSameDate(date, start);
    const isEnd = end instanceof Date && this.isSameDate(date, end);
    if (isStart && isEnd) {
      return `${this.rangeStartId} ${this.rangeEndId}`;
    }
    if (isStart) {
      return this.rangeStartId;
    }
    if (isEnd) {
      return this.rangeEndId;
    }
    return inRange ? this.rangeInteriorId : null;
  }

  writeValue(value: unknown): void {
    const selection: DatePickerValue = Array.isArray(value)
      ? [this.validDate(value[0]), this.validDate(value[1])]
      : this.validDate(value);
    this.formValue.set(selection);

    const anchor = Array.isArray(selection)
      ? (selection[0] ?? selection[1])
      : selection;
    if (anchor) {
      this.currentYear.set(anchor.getFullYear());
      this.currentMonth.set(anchor.getMonth());
    }
    this.pendingDayFocus = null;
    this.focusedDate.set(null);
  }

  registerOnChange(onChange: (value: DatePickerValue) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.pendingDayFocus = null;
    }
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      return;
    }
    // Rebuilding the month can remove the focused day before its replacement renders.
    if (this.pendingDayFocus !== null && event.relatedTarget === null) {
      return;
    }
    this.pendingDayFocus = null;
    this.onTouched();
  }

  protected onDayKeydown(event: KeyboardEvent, date: Date): void {
    if (
      this.formDisabled() ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing
    ) {
      return;
    }
    const target = this.dateForKey(event, date);
    if (!target) {
      return;
    }
    event.preventDefault();
    this.moveDayFocus(target);
  }

  /** Column of a date, counted from the first day of the week. */
  private weekdayIndex(date: Date): number {
    return (date.getDay() - this.firstDayOfWeek() + 7) % 7;
  }

  private weekdays(weekday: 'long' | 'narrow'): string[] {
    const format = new Intl.DateTimeFormat(this.locale, { weekday });
    // 2 January 2000 was a Sunday.
    return Array.from({ length: 7 }, (_, day) =>
      format.format(new Date(2000, 0, 2 + day + this.firstDayOfWeek())),
    );
  }

  private dateForKey(event: KeyboardEvent, date: Date): Date | undefined {
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      const target = new Date(date);
      const offset =
        (event.shiftKey ? 12 : 1) * (event.key === 'PageUp' ? -1 : 1);
      target.setMonth(target.getMonth() + offset, 1);
      const end = new Date(target);
      end.setMonth(end.getMonth() + 1, 0);
      target.setDate(Math.min(date.getDate(), end.getDate()));
      return target;
    }
    let offset = dayOffsets[event.key];
    if (event.key === 'Home') {
      offset = -this.weekdayIndex(date);
    } else if (event.key === 'End') {
      offset = 6 - this.weekdayIndex(date);
    }
    if (offset === undefined) {
      return;
    }
    const target = new Date(date);
    target.setDate(target.getDate() + offset);
    return target;
  }

  private moveDayFocus(target: Date): void {
    const calendar = this.host.nativeElement;
    const owner = calendar.ownerDocument;
    const source = owner.activeElement;
    const timestamp = target.getTime();
    this.pendingDayFocus = timestamp;
    this.currentYear.set(target.getFullYear());
    this.currentMonth.set(target.getMonth());
    this.focusedDate.set(timestamp);
    afterNextRender(
      () => {
        if (this.pendingDayFocus !== timestamp) {
          return;
        }
        this.pendingDayFocus = null;
        const focused = owner.activeElement;
        if (
          this.focusedDate() === timestamp &&
          (focused === source || !focused || focused === owner.body)
        ) {
          calendar
            .querySelector<HTMLButtonElement>(`[data-date="${timestamp}"]`)
            ?.focus();
        }
      },
      { injector: this.injector },
    );
  }

  days() {
    const year = this.currentYear();
    const month = this.currentMonth();

    const firstDayIndex = this.weekdayIndex(new Date(year, month, 1));
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    const result: { day: number; date: Date; isCurrentMonth: boolean }[] = [];

    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      result.push({
        day: prevMonthTotalDays - i,
        date: new Date(year, month - 1, prevMonthTotalDays - i),
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      result.push({
        day: i,
        date: new Date(year, month, i),
        isCurrentMonth: true,
      });
    }

    // Next month padding to keep 42 grid cells
    const remaining = 42 - result.length;
    for (let i = 1; i <= remaining; i++) {
      result.push({
        day: i,
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
      });
    }

    return result;
  }

  prevMonth(): void {
    this.focusedDate.set(null);
    if (this.currentMonth() === 0) {
      this.currentMonth.set(11);
      this.currentYear.set(this.currentYear() - 1);
    } else {
      this.currentMonth.set(this.currentMonth() - 1);
    }
  }

  nextMonth(): void {
    this.focusedDate.set(null);
    if (this.currentMonth() === 11) {
      this.currentMonth.set(0);
      this.currentYear.set(this.currentYear() + 1);
    } else {
      this.currentMonth.set(this.currentMonth() + 1);
    }
  }

  onDayClick(date: Date): void {
    if (this.formDisabled()) {
      return;
    }
    const clicked = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );
    if (this.selectionMode() === 'single') {
      this.commit(clicked);
      return;
    }

    const range = this.currentSelection();
    if (!Array.isArray(range) || (range[0] && range[1])) {
      this.commit([clicked, null]);
      return;
    }

    const start = range[0];
    this.commit(start && clicked < start ? [clicked, null] : [start, clicked]);
  }

  isSelected(date: Date): boolean {
    const val = this.currentSelection();
    if (!val) return false;

    if (this.selectionMode() === 'range' && Array.isArray(val)) {
      const [start, end] = val;
      return (
        (start && this.isSameDate(date, start)) ||
        (end && this.isSameDate(date, end))
      );
    }

    return val instanceof Date && this.isSameDate(date, val);
  }

  isRange(date: Date): boolean {
    const val = this.currentSelection();
    if (this.selectionMode() !== 'range' || !Array.isArray(val)) return false;
    const [start, end] = val;
    if (!start || !end) return false;
    return date > start && date < end;
  }

  selectToday(): void {
    if (this.formDisabled()) {
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.currentMonth.set(today.getMonth());
    this.currentYear.set(today.getFullYear());
    this.focusedDate.set(today.getTime());

    this.commit(this.selectionMode() === 'single' ? today : [today, null]);
  }

  applySelection(): void {
    if (!this.formDisabled()) {
      this.apply.emit(this.currentSelection());
    }
  }

  private commit(value: DatePickerValue): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
    this.select.emit(value);
  }

  private validDate(value: unknown): Date | null {
    return value instanceof Date && Number.isFinite(value.getTime())
      ? value
      : null;
  }

  private isSameDate(d1: Date, d2: Date): boolean {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }
}
