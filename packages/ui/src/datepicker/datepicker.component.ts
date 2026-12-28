import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
} from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  APP_ID,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  InjectionToken,
  Injector,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';
import { FIELD_PANEL_POSITIONS } from '../forms/panel-positions.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { logicalKey, provideHostDirection } from '../overlay/direction.js';
import type { NDatePickerDisplay, NDisabledDates } from './datepicker.types.js';

type DatePickerRange = [Date | null, Date | null];
type DatePickerValue = Date | DatePickerRange | null;

const dayOffsets: Readonly<Partial<Record<string, number>>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

const DATEPICKER_IDS = new InjectionToken('Neural date picker IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/**
 * Selects a date or a range, in a visible calendar or in a field that opens it.
 * Works with Angular forms.
 */
@Component({
  selector: 'n-datepicker',
  standalone: true,
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    CdkTrapFocus,
    NFieldMessage,
    NgTemplateOutlet,
    NIcon,
    NRequiredMark,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NDatePicker),
      multi: true,
    },
    provideHostDirection(),
  ],
  host: {
    '[class.n-datepicker-host--popup]': 'popup()',
    '(focusout)': 'handleFocusOut($event)',
  },
  template: `
    @if (popup()) {
      @if (label()) {
        <label class="n-datepicker__label" [id]="labelId" [for]="triggerId"
          >{{ label() }}@if (required()) {<n-required-mark />}</label
        >
      }
      <div
        class="n-datepicker__field"
        [class.n-datepicker__field--open]="open()"
        [class.n-datepicker__field--invalid]="!!fieldError()"
        [class.n-datepicker__field--clearable]="canClear()"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
      >
        <button
          #trigger
          type="button"
          class="n-datepicker__trigger"
          [id]="triggerId"
          role="combobox"
          aria-haspopup="dialog"
          [disabled]="isDisabled()"
          [attr.aria-readonly]="readonly() ? 'true' : null"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="open() ? panelId : null"
          [attr.aria-labelledby]="label() ? labelId : null"
          [attr.aria-label]="label() ? null : placeholderText()"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-describedby]="descriptionId()"
          (click)="openCalendar()"
          (keydown)="handleTriggerKeydown($event)"
        >
          <span
            class="n-datepicker__value"
            [class.n-datepicker__value--placeholder]="!displayValue()"
            >{{ displayValue() || placeholderText() }}</span
          >
          <n-icon name="calendar" size="sm" aria-hidden="true" />
        </button>
        @if (canClear()) {
          <button
            type="button"
            class="n-datepicker__clear"
            [attr.aria-label]="t.clearSelection"
            (click)="clear()"
          >
            <n-icon name="x" size="xs" aria-hidden="true" />
          </button>
        }
      </div>

      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="open()"
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayHasBackdrop]="true"
        [cdkConnectedOverlayBackdropClass]="'cdk-overlay-transparent-backdrop'"
        [cdkConnectedOverlayPositions]="overlayPositions"
        [cdkConnectedOverlayPush]="true"
        (backdropClick)="closeCalendar()"
        (detach)="closeCalendar()"
      >
        <div
          #panel
          class="n-datepicker__panel"
          [id]="panelId"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="label() || placeholderText()"
          cdkTrapFocus
          (keydown.escape)="handleEscape($event)"
          (focusout)="handleFocusOut($event)"
        >
          <ng-container [ngTemplateOutlet]="calendar" />
        </div>
      </ng-template>
    } @else {
      <ng-container [ngTemplateOutlet]="calendar" />
    }
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }

    <ng-template #calendar>
      <div class="n-datepicker" [class.n-datepicker--invalid]="!!fieldError() && !popup()">
        @if (label() && !popup()) {
          <div class="n-datepicker__label" [id]="labelId"
            >{{ label() }}@if (required()) {<n-required-mark spoken />}</div
          >
        }
        <!-- Calendar Header -->
        <div class="n-datepicker__header">
          <button
            type="button"
            class="n-datepicker__nav-btn"
            [attr.aria-label]="t.previousMonth"
            [disabled]="isDisabled()"
            [attr.aria-disabled]="canGoBack() ? null : 'true'"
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
            [disabled]="isDisabled()"
            [attr.aria-disabled]="canGoForward() ? null : 'true'"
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
          [attr.aria-describedby]="
            helpId + ' ' + statusId + (descriptionId() ? ' ' + messageId : '')
          "
          [attr.aria-disabled]="isDisabled() ? 'true' : null"
          [attr.aria-readonly]="readonly() ? 'true' : null"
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
                @let blocked = isBlocked(cell.date);
                <div role="gridcell" [attr.aria-selected]="selected || inRange">
                  <button
                    type="button"
                    class="dp-day"
                    [class.dp-day--muted]="!cell.isCurrentMonth"
                    [class.dp-sel]="selected"
                    [class.dp-range]="inRange"
                    [class.dp-day--blocked]="blocked"
                    [attr.aria-label]="formatDate(cell.date)"
                    [attr.aria-current]="isToday(cell.date) ? 'date' : null"
                    [attr.aria-describedby]="
                      rangeDescriptionId(cell.date, inRange)
                    "
                    [attr.data-date]="cell.date.getTime()"
                    [disabled]="isDisabled() || isOutside(cell.date)"
                    [attr.aria-disabled]="blocked ? 'true' : null"
                    [tabIndex]="
                      !isDisabled() && cell.date.getTime() === tabStop()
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
            [disabled]="isLocked() || isUnavailable(today)"
            (click)="selectToday()"
          >
            {{ t.today }}
          </button>
          <button
            type="button"
            class="nn-btn nn-btn-f nn-btn-sm"
            [disabled]="isLocked()"
            (click)="applySelection()"
          >
            {{ t.applyDate }}
          </button>
        </div>
      </div>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        min-width: 252px;
        box-sizing: border-box;
      }

      :host(.n-datepicker-host--popup) {
        display: block;
        min-width: 0;
      }

      .n-datepicker__field {
        position: relative;
      }

      .n-datepicker__trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--n-space-3);
        box-sizing: border-box;
        width: 100%;
        min-height: 44px;
        padding: 0 14px;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: var(--n-font-size-14);
        text-align: start;
        cursor: pointer;
        outline: none;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-datepicker__trigger:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-datepicker__field--invalid .n-datepicker__trigger {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-datepicker__field--open .n-datepicker__trigger,
      .n-datepicker__trigger:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-datepicker__value {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .n-datepicker__value--placeholder {
        color: var(--n-text-2);
      }

      .n-datepicker__field--clearable .n-datepicker__value {
        padding-inline-end: max(28px, var(--n-touch-target, 0px));
      }

      .n-datepicker__clear {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 40px;
        display: grid;
        place-items: center;
        width: max(28px, var(--n-touch-target, 0px));
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-sm);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
      }

      .n-datepicker__clear:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      .n-datepicker__panel {
        box-sizing: border-box;
        width: 280px;
        max-width: calc(100vw - 16px);
        color: var(--n-text-1);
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
        display: block;
        margin-bottom: var(--n-space-2);
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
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
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-datepicker__nav-btn:hover:not(:disabled, [aria-disabled='true']) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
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
        min-height: var(--n-touch-target, auto);
      }

      .dp-day[aria-current='date']:not(.dp-sel) {
        box-shadow: inset 0 0 0 1px var(--n-color-primary);
        color: var(--n-text-1);
      }

      .dp-day:focus-visible,
      .n-datepicker__nav-btn:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: -2px;
      }

      @media (hover: hover) {
        .dp-day:hover:not(:disabled, .dp-day--blocked) {
          background: rgb(var(--n-ink) / 0.07);
          color: var(--n-text-1);
        }
      }

      .dp-day--muted {
        color: var(--n-text-3);
        opacity: 0.5;
      }

      .dp-day--blocked {
        text-decoration: line-through;
        cursor: not-allowed;
        opacity: 0.45;
      }

      .dp-range {
        background: color-mix(in srgb, var(--n-color-primary) 6%, transparent);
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
        min-height: var(--n-touch-target, auto);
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

      @media (hover: hover) {
        .nn-btn-f:hover:not(:disabled) {
          background: var(--n-surface-4);
          color: var(--n-text-1);
        }
      }

      button:disabled,
      .n-datepicker__nav-btn[aria-disabled='true'] {
        cursor: not-allowed;
        opacity: 0.45;
      }

      .n-datepicker--invalid {
        border-color: var(--n-color-danger);
      }

      @media (forced-colors: active) {
        .dp-day[aria-current='date']:not(.dp-sel) {
          outline: 1px solid CanvasText;
          outline-offset: -2px;
        }

        .dp-day.dp-sel {
          color: HighlightText !important;
        }

        .dp-range {
          outline: 1px dashed Highlight;
          outline-offset: -1px;
        }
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
  private readonly fieldFormat = new Intl.DateTimeFormat(this.locale, {
    dateStyle: 'medium',
  });
  protected readonly today = startOfDay(new Date());
  private readonly calendarId = `n-datepicker-${inject(APP_ID)}-${++inject(DATEPICKER_IDS).next}`;
  protected readonly triggerId = `${this.calendarId}-trigger`;
  protected readonly panelId = `${this.calendarId}-panel`;
  protected readonly labelId = `${this.calendarId}-label`;
  protected readonly monthId = `${this.calendarId}-month`;
  protected readonly helpId = `${this.calendarId}-help`;
  protected readonly statusId = `${this.calendarId}-status`;
  protected readonly messageId = `${this.calendarId}-message`;
  protected readonly rangeStartId = `${this.calendarId}-start`;
  protected readonly rangeEndId = `${this.calendarId}-end`;
  protected readonly rangeInteriorId = `${this.calendarId}-interior`;
  private pendingDayFocus: number | null = null;
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected readonly overlayPositions = FIELD_PANEL_POSITIONS;

  /** Visible field label. */
  readonly label = input('');
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Needs `label`. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Shows the calendar all the time, or a field that opens it. */
  readonly display = input<NDatePickerDisplay>('inline');
  /** Text of the field while it is empty. Only used with `display="popup"`. */
  readonly placeholder = input<string | undefined>(undefined);
  /**
   * Shows a button that empties the field. Only used with `display="popup"`,
   * and never in required fields.
   */
  readonly clearable = input(true, { transform: booleanAttribute });
  /** First day that can be selected. */
  readonly min = input<Date | null | undefined>(undefined);
  /** Last day that can be selected. */
  readonly max = input<Date | null | undefined>(undefined);
  /**
   * Days that cannot be selected: a list, or a function that returns `true` for
   * them. A range can contain blocked days but not start or end on one.
   */
  readonly disabledDates = input<NDisabledDates>([]);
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

  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly formValue = signal<DatePickerValue | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private readonly currentSelection = computed(() => {
    const value = this.formValue();
    return value === undefined ? this.value() : value;
  });
  private onChange: (value: DatePickerValue) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly minTime = computed(() => this.dayTime(this.min()));
  private readonly maxTime = computed(() => this.dayTime(this.max()));
  private readonly blockedDay = computed(() => {
    const days = this.disabledDates();
    if (typeof days === 'function') {
      return days;
    }
    const times = new Set(days.map((day) => this.dayTime(day)));
    return (date: Date) => times.has(date.getTime());
  });
  private readonly selectedMonth = computed(() => {
    const date = this.selectionStart();
    return date ? startOfMonth(date).getTime() : null;
  });
  /** First day of the visible month. Follows the value and the limits. */
  private readonly visibleMonth = linkedSignal<
    readonly [number | null, number | null, number | null],
    Date
  >({
    source: () => [this.selectedMonth(), this.minTime(), this.maxTime()],
    computation: ([month], previous) =>
      this.monthWithinLimits(
        month !== null && month !== previous?.source[0]
          ? new Date(month)
          : (previous?.value ?? this.today),
      ),
  });
  readonly currentMonth = computed(() => this.visibleMonth().getMonth());
  readonly currentYear = computed(() => this.visibleMonth().getFullYear());
  protected readonly canGoBack = computed(() => {
    const min = this.minTime();
    return min === null || this.visibleMonth().getTime() > min;
  });
  protected readonly canGoForward = computed(() => {
    const max = this.maxTime();
    return max === null || this.monthFromVisible(1).getTime() <= max;
  });

  protected readonly popup = computed(() => this.display() === 'popup');
  private readonly openState = linkedSignal({
    source: () => this.popup() && !this.isLocked(),
    computation: () => false,
  });
  protected readonly open = this.openState.asReadonly();
  protected readonly placeholderText = computed(
    () =>
      this.placeholder() ??
      (this.selectionMode() === 'range'
        ? this.t.dateRangePlaceholder
        : this.t.datePlaceholder),
  );
  protected readonly displayValue = computed(() => {
    const selection = this.currentSelection();
    const start = this.selectionStart();
    if (!start) {
      return '';
    }
    if (this.selectionMode() === 'single' || !Array.isArray(selection)) {
      return this.fieldFormat.format(start);
    }
    const end = this.validDate(selection[1]);
    return end
      ? this.fieldFormat.formatRange(start, end)
      : `${this.fieldFormat.format(start)} – …`;
  });
  protected readonly canClear = computed(
    () =>
      this.clearable() &&
      !this.required() &&
      !this.isLocked() &&
      !!this.displayValue(),
  );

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
      currentMonth.find(
        ({ date }) => this.isSelected(date) && !this.isOutside(date),
      ) ??
      currentMonth.find(
        ({ date }) =>
          this.isSameDate(date, this.today) && !this.isOutside(date),
      ) ??
      currentMonth.find(({ date }) => !this.isOutside(date)) ??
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

    this.showSelectedMonth();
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
    const target = event.relatedTarget as Node | null;
    if (
      this.host.nativeElement.contains(target) ||
      // The focus trap adds its anchors next to the panel.
      this.panel()?.nativeElement.parentElement?.contains(target)
    ) {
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
      this.isDisabled() ||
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
    this.moveDayFocus(this.dayWithinLimits(target));
  }

  protected openCalendar(): void {
    if (this.isLocked() || this.open()) {
      return;
    }
    this.showSelectedMonth();
    this.focusedDate.set(null);
    this.openState.set(true);
    afterNextRender(
      () =>
        this.panel()
          ?.nativeElement.querySelector<HTMLElement>(
            '[data-date][tabindex="0"]',
          )
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  protected closeCalendar(): void {
    if (this.open()) {
      // Before the panel goes away, so the focus never leaves the field.
      this.trigger()?.nativeElement.focus({ preventScroll: true });
      this.openState.set(false);
    }
  }

  protected handleTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.openCalendar();
    }
  }

  protected handleEscape(event: Event): void {
    // A dialog that contains the field must stay open.
    event.preventDefault();
    event.stopPropagation();
    this.closeCalendar();
  }

  protected clear(): void {
    this.trigger()?.nativeElement.focus();
    this.commit(null);
  }

  /** Whether a day is before `min` or after `max`. */
  protected isOutside(date: Date): boolean {
    const time = date.getTime();
    const min = this.minTime();
    const max = this.maxTime();
    return (min !== null && time < min) || (max !== null && time > max);
  }

  protected isBlocked(date: Date): boolean {
    return this.blockedDay()(date);
  }

  protected isUnavailable(date: Date): boolean {
    return this.isOutside(date) || this.isBlocked(date);
  }

  private dayWithinLimits(date: Date): Date {
    const time = date.getTime();
    const min = this.minTime();
    const max = this.maxTime();
    if (min !== null && time < min) {
      return new Date(min);
    }
    return max !== null && time > max ? new Date(max) : date;
  }

  private monthWithinLimits(date: Date): Date {
    return startOfMonth(this.dayWithinLimits(date));
  }

  private monthFromVisible(offset: number): Date {
    const month = this.visibleMonth();
    return new Date(month.getFullYear(), month.getMonth() + offset, 1);
  }

  private selectionStart(): Date | null {
    const selection = this.currentSelection();
    return Array.isArray(selection)
      ? (this.validDate(selection[0]) ?? this.validDate(selection[1]))
      : this.validDate(selection);
  }

  private showSelectedMonth(): void {
    const start = this.selectionStart();
    if (start) {
      this.visibleMonth.set(this.monthWithinLimits(start));
    }
  }

  private dayTime(date: Date | null | undefined): number | null {
    const valid = this.validDate(date);
    return valid ? startOfDay(valid).getTime() : null;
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
    let offset = dayOffsets[logicalKey(event, event.target as Element)];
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
    const calendar = this.panel()?.nativeElement ?? this.host.nativeElement;
    const owner = calendar.ownerDocument;
    const source = owner.activeElement;
    const timestamp = target.getTime();
    this.pendingDayFocus = timestamp;
    this.visibleMonth.set(startOfMonth(target));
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
    if (this.canGoBack()) {
      this.focusedDate.set(null);
      this.visibleMonth.set(this.monthFromVisible(-1));
    }
  }

  nextMonth(): void {
    if (this.canGoForward()) {
      this.focusedDate.set(null);
      this.visibleMonth.set(this.monthFromVisible(1));
    }
  }

  onDayClick(date: Date): void {
    if (this.isLocked()) {
      return;
    }
    const clicked = startOfDay(date);
    if (this.isUnavailable(clicked)) {
      return;
    }
    if (this.selectionMode() === 'single') {
      this.commit(clicked);
      this.closeCalendar();
      return;
    }

    const range = this.currentSelection();
    if (!Array.isArray(range) || (range[0] && range[1])) {
      this.commit([clicked, null]);
      return;
    }

    const start = range[0];
    if (start && clicked < start) {
      this.commit([clicked, null]);
      return;
    }
    this.commit([start, clicked]);
    this.closeCalendar();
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
    // The ends can have a time, which does not make their day part of the inside.
    return date > startOfDay(start) && date < startOfDay(end);
  }

  selectToday(): void {
    if (this.isLocked()) {
      return;
    }
    const today = startOfDay(new Date());
    if (this.isUnavailable(today)) {
      return;
    }
    this.visibleMonth.set(startOfMonth(today));
    this.focusedDate.set(today.getTime());

    if (this.selectionMode() === 'single') {
      this.commit(today);
      this.closeCalendar();
    } else {
      this.commit([today, null]);
    }
  }

  applySelection(): void {
    if (!this.isLocked()) {
      this.apply.emit(this.currentSelection());
      this.closeCalendar();
    }
  }

  private commit(value: DatePickerValue): void {
    // Selecting a day of another month must not move the calendar.
    const month = this.visibleMonth();
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
    this.visibleMonth.set(month);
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
