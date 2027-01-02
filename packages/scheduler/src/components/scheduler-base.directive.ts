import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  contentChild,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
  model,
  NgZone,
  numberAttribute,
  output,
  type Signal,
  untracked,
} from '@angular/core';
import {
  fromZonedTime,
  type NBusinessHours,
  type NCalendarDate,
  type NSchedulerAction,
  type NSchedulerBlock,
  type NSchedulerCategory,
  type NSchedulerEditable,
  type NSchedulerEvent,
  type NSchedulerEventChange,
  type NSchedulerEventMove,
  type NSchedulerGroupBy,
  type NSchedulerOpening,
  type NSchedulerRange,
  type NSchedulerResource,
  type NSchedulerScope,
  type NSchedulerSelectionMode,
  type NSchedulerTimelineOptions,
  type NSchedulerTimeRange,
  type NSchedulerUpdates,
  type NSchedulerView,
  type NSchedulerVisibleRange,
  type NTimeOfDay,
  type NWeekday,
} from '@neuralangular/angular-scheduler/core';

import {
  NSchedulerCellTemplate,
  NSchedulerCornerTemplate,
  NSchedulerCreateTemplate,
  NSchedulerDayHeaderTemplate,
  NSchedulerDayNumberTemplate,
  NSchedulerDetailsTemplate,
  NSchedulerEmptyTemplate,
  NSchedulerEventTemplate,
  NSchedulerHourTemplate,
  NSchedulerMoreTemplate,
  NSchedulerResourceTemplate,
  NSchedulerSummaryTemplate,
  NSchedulerWeekdayTemplate,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import type { NSchedulerViewPart } from '../tokens.js';
import {
  NSchedulerPrinter,
  type NSchedulerPrintOptions,
} from '../utils/printer.js';
import { listenToSwipes } from '../utils/swipe.js';
import { letterOf } from '../utils/text.js';

/** An event that a person pressed. */
export interface NSchedulerEventActivation<TData = unknown> {
  event: NSchedulerEvent<TData>;
  /** Its button, to open your own panel next to it. */
  element: HTMLElement;
}

/** Time to book that a person pressed. */
export interface NSchedulerOpeningActivation<TData = unknown> {
  /** The opening. When it repeats, `occurrenceOf` has its day. */
  opening: NSchedulerOpening<TData>;
  /** Its button, to open your own panel next to it. */
  element: HTMLElement;
}

/** What a person chose to do with one event or more. */
export interface NSchedulerEventAction<TData = unknown> {
  /** Id of the action. */
  action: string;
  /**
   * The event of the menu, or every selected one. One that repeats is only the
   * one of its day, with `occurrenceOf`.
   */
  events: readonly NSchedulerEvent<TData>[];
  /** What the person pressed, to open your own panel next to it. */
  element: HTMLElement;
}

/** What a person chose to do with some time. */
export interface NSchedulerRangeAction {
  /** Id of the action. */
  action: string;
  /** The selected days or time. */
  range: NSchedulerRange;
  /** What the person wrote in the field of `quickCreate`. Empty in the menu. */
  title: string;
  /** Its cell, to open your own panel next to it. */
  element: HTMLElement;
}

/** What the scheduler shows now. Use it to load only those events. */
export interface NSchedulerRangeChange extends NSchedulerVisibleRange {
  view: NSchedulerView;
  /** When the first day starts, in the time zone of the scheduler. */
  from: Date;
  /** When the last day ends. */
  to: Date;
}

/** Views that each key opens. */
const VIEWS_BY_KEY: Record<string, readonly NSchedulerView[] | undefined> = {
  d: ['day', 'timeline-day'],
  w: ['week', 'timeline-week'],
  m: ['month', 'timeline-month'],
  y: ['year', 'timeline-year'],
  a: ['agenda'],
};

/** What `<n-scheduler>` and `<n-scheduler-root>` share. */
@Directive({
  host: {
    class: 'ns-scheduler',
    'data-slot': 'scheduler',
    role: 'group',
    '[attr.aria-label]': 'ariaLabel() ?? t.scheduler',
    '[attr.data-view]': 'view()',
    '[attr.data-density]': 'density()',
    '[attr.data-event-style]': 'eventStyle()',
    '[attr.data-dim-past]': "dimPast() ? '' : null",
    '[attr.data-sidebar]': "hasSidebar() ? '' : null",
    '[style.block-size]': 'height()',
    '(keydown)': 'onShortcut($event)',
  },
})
export abstract class NSchedulerBase<TData = unknown> {
  protected readonly t = injectNSchedulerMessages();
  /** @internal */
  protected readonly store = inject(NSchedulerStore);

  /** The view that people see. */
  readonly view = model<NSchedulerView>('month');
  /** Date that the view shows, as `YYYY-MM-DD`. Without it, today. */
  readonly date = model<NCalendarDate | null>(null);
  /** Events to show. The scheduler never changes them. */
  readonly events = input<readonly NSchedulerEvent<TData>[]>([]);
  /** Time in which there cannot be events, such as lunch breaks and holidays. */
  readonly blocks = input<readonly NSchedulerBlock[]>([]);
  /** Time that people can book, next to the events. */
  readonly openings = input<readonly NSchedulerOpening[]>([]);
  /** Marks the events at the same time as another one in the same resource. */
  readonly showConflicts = input(false, { transform: booleanAttribute });
  /** Kinds of events, with their colors. The legend shows or hides each one. */
  readonly categories = input<readonly NSchedulerCategory[]>([]);
  /** Ids of the categories that people see. With `null`, all of them. */
  readonly visibleCategories = model<readonly string[] | null>(null);
  /**
   * Lets people select events with Ctrl or Shift and a click, with the X key or
   * from the menu.
   */
  readonly eventSelection = input(false, { transform: booleanAttribute });
  /** Ids of the selected events. */
  readonly selectedEvents = model<readonly string[]>([]);
  /**
   * What people can do with events, such as to delete them. It is in the
   * details, in the menu of the right button and next to the selected events.
   */
  readonly eventActions = input<
    readonly NSchedulerAction<readonly NSchedulerEvent<TData>[]>[]
  >([]);
  /** What people can do with days or time, in the menu of the right button. */
  readonly rangeActions = input<readonly NSchedulerAction<NSchedulerRange>[]>(
    [],
  );
  /** Lets people change the title of an event with F2 or from its menu. */
  readonly renamable = input(false, { transform: booleanAttribute });
  /** Rooms, people or machines. The events say theirs in `resourceIds`. */
  readonly resources = input<readonly NSchedulerResource[]>([]);
  /**
   * Gives each resource its columns in the month, week and day views: with its
   * days together (`resource`), or inside each day (`date`). The timelines
   * always have a row for each resource.
   */
  readonly groupBy = input<NSchedulerGroupBy>('none');
  /** Ids of the resources that people see. With `null`, all of them. */
  readonly visibleResources = model<readonly string[] | null>(null);
  /** Ids of the groups that hide their resources. */
  readonly collapsedResources = model<readonly string[]>([]);
  /** Days and columns of the day and week timelines. */
  readonly timeline = input<NSchedulerTimelineOptions>({});
  /** Selected days or time. */
  readonly selection = model<readonly NSchedulerRange[]>([]);
  /** What people can select: nothing, one cell, several cells, or a range. */
  readonly selectionMode = input<NSchedulerSelectionMode>('range');
  /** IANA name of the time zone, such as `America/Lima`. Without it, the one of the browser. */
  readonly timeZone = input<string | undefined>(undefined);
  /** Language of the dates, such as `es-PE`. It is `LOCALE_ID` by default. */
  readonly locale = input<string>(inject(LOCALE_ID));
  /** Clock of 12 hours (`h12`) or 24 hours (`h23`). Without it, the one of the language. */
  readonly hourCycle = input<'h12' | 'h23' | undefined>(undefined);
  /**
   * Calendar of the dates that people read, such as `persian`, `japanese` or
   * `islamic-umalqura`. The weeks and the months of the grid do not change.
   */
  readonly calendar = input<string>('gregory');
  /** Digits of the dates, such as `arab` or `deva`. Without it, the ones of the language. */
  readonly numberingSystem = input<string | undefined>(undefined);
  /** First day of the week, from 0 (Sunday) to 6 (Saturday). */
  readonly firstDayOfWeek = input<NWeekday>(0);
  /** Days of the week that the month, week and day views show. */
  readonly weekdays = input<readonly NWeekday[]>([0, 1, 2, 3, 4, 5, 6]);
  /** Shows the ISO number of each week. */
  readonly weekNumbers = input(false, { transform: booleanAttribute });
  /** Days that the day view shows. */
  readonly dayCount = input(1, { transform: numberAttribute });
  /** Days that the agenda shows. */
  readonly agendaDays = input(30, { transform: numberAttribute });
  /** Shows also the days without events in the agenda. */
  readonly agendaEmptyDays = input(false, { transform: booleanAttribute });
  /** Minutes of each slot in the week and day views. */
  readonly slotDuration = input(30, { transform: numberAttribute });
  /** Hours that the week and day views show. */
  readonly timeRange = input<NSchedulerTimeRange>({
    start: '00:00',
    end: '24:00',
  });
  /** Time at the top when a week or a day opens. */
  readonly scrollTime = input<NTimeOfDay>('08:00');
  /** Hours in which the business is open. The others have another background. */
  readonly businessHours = input<readonly NBusinessHours[]>([]);
  /** Lines of events in each day of the month and in the all-day row. */
  readonly maxEventsPerDay = input(3, { transform: numberAttribute });
  /**
   * Lets people move events and change their duration. Use `move` or `resize`
   * for only one of them. Each event can say something else.
   */
  readonly editable = input<
    NSchedulerEditable,
    NSchedulerEditable | '' | undefined
  >(false, { transform: (value) => (value === '' ? true : (value ?? false)) });
  /** Minutes between the times that an event can take. It is `slotDuration` by default. */
  readonly snapDuration = input<number | undefined, unknown>(undefined, {
    transform: (value) =>
      value === undefined ? undefined : numberAttribute(value),
  });
  /** First day that people can select or move an event to, as `YYYY-MM-DD`. */
  readonly min = input<NCalendarDate | undefined>(undefined);
  /** Last day that people can select or move an event to, as `YYYY-MM-DD`. */
  readonly max = input<NCalendarDate | undefined>(undefined);
  /** Lets people put an event at the same time as another one. */
  readonly allowOverlap = input(true, { transform: booleanAttribute });
  /** Decides if an event can be in a place, while a person moves or resizes it. */
  readonly canChange = input<
    ((change: NSchedulerEventMove<TData>) => boolean) | undefined
  >(undefined);
  /**
   * Which events change when a person moves or resizes one that repeats. By
   * default, the scheduler asks.
   */
  readonly recurrenceScope = input<NSchedulerScope | 'ask'>('ask');
  /** Opens the details of an event when a person presses it. */
  readonly details = input(true, { transform: booleanAttribute });
  /** Shows the details of an event when the mouse waits on it. */
  readonly hoverDetails = input(false, { transform: booleanAttribute });
  /**
   * Opens a field next to the selected days or time, to write the title of a
   * new event. What people save is in `eventCreate`.
   */
  readonly quickCreate = input(false, { transform: booleanAttribute });
  /**
   * Minutes of a new event when a person presses an hour with `quickCreate`,
   * instead of dragging over several.
   */
  readonly createDuration = input(60, { transform: numberAttribute });
  /**
   * Offers to undo what people do with the events: to move, resize, rename or
   * create them. What to save is in `undo`.
   */
  readonly undoable = input(false, { transform: booleanAttribute });
  /** Adds a button to the toolbar to find events by their title, category or resource. */
  readonly searchable = input(false, { transform: booleanAttribute });
  /**
   * How the events look: with all their color (`solid`), with a light
   * background (`soft`), or only with their border (`outline`).
   */
  readonly eventStyle = input<'solid' | 'soft' | 'outline' | 'none'>('solid');
  /** Gives less color to the events that already ended. */
  readonly dimPast = input(false, { transform: booleanAttribute });
  /** IANA name of another time zone, for a second column of hours in the week and day views. */
  readonly secondTimeZone = input<string | undefined>(undefined);
  /** Space between the lines. */
  readonly density = input<'comfortable' | 'compact'>('comfortable');
  /** CSS height. With `auto`, it grows with its content. */
  readonly height = input<string>('40rem');
  /** Name for screen readers, such as `Team calendar`. */
  readonly ariaLabel = input<string | undefined>(undefined);

  /** A person pressed an event. */
  readonly eventActivate = output<NSchedulerEventActivation<TData>>();
  /**
   * A person moved, resized or renamed an event. Apply `updates` to your data, for
   * example with `applyUpdates()`. If you do not, it goes back to its place.
   */
  readonly eventChange = output<NSchedulerEventChange<TData>>();
  /**
   * A person undid the last change, with `undoable` or `offerUndo()`. Apply the
   * updates to your data, for example with `applyUpdates()`.
   */
  readonly undo = output<NSchedulerUpdates<TData>>();
  /** A person pressed some time to book that still has places. */
  readonly openingActivate = output<NSchedulerOpeningActivation>();
  /** A person chose one of the `eventActions`. */
  readonly eventAction = output<NSchedulerEventAction<TData>>();
  /** A person chose one of the `rangeActions`. */
  readonly rangeAction = output<NSchedulerRangeAction>();
  /**
   * A person wrote a new event with `quickCreate`. It has an id, the title, and
   * the days or time. Add it to your data.
   */
  readonly eventCreate = output<NSchedulerEvent<TData>>();
  /** A person finished a selection. Use it to open your own form. */
  readonly rangeSelect = output<NSchedulerRange>();
  /** The view shows other days. It also emits at the start. */
  readonly visibleRangeChange = output<NSchedulerRangeChange>();

  // Only the templates of the scheduler itself. Each view has its own.
  private readonly cellTemplate = contentChild(NSchedulerCellTemplate, {
    descendants: false,
  });
  private readonly cornerTemplate = contentChild(NSchedulerCornerTemplate, {
    descendants: false,
  });
  private readonly dayHeaderTemplate = contentChild(
    NSchedulerDayHeaderTemplate,
    { descendants: false },
  );
  private readonly dayNumberTemplate = contentChild(
    NSchedulerDayNumberTemplate,
    { descendants: false },
  );
  private readonly emptyTemplate = contentChild(NSchedulerEmptyTemplate, {
    descendants: false,
  });
  private readonly eventTemplate = contentChild(NSchedulerEventTemplate, {
    descendants: false,
  });
  private readonly hourTemplate = contentChild(NSchedulerHourTemplate, {
    descendants: false,
  });
  private readonly moreTemplate = contentChild(NSchedulerMoreTemplate, {
    descendants: false,
  });
  private readonly summaryTemplate = contentChild(NSchedulerSummaryTemplate, {
    descendants: false,
  });
  private readonly weekdayTemplate = contentChild(NSchedulerWeekdayTemplate, {
    descendants: false,
  });
  private readonly createTemplate = contentChild(NSchedulerCreateTemplate);
  private readonly detailsTemplate = contentChild(NSchedulerDetailsTemplate);
  private readonly resourceTemplate = contentChild(NSchedulerResourceTemplate);

  private readonly printer: NSchedulerPrinter;
  private readonly zone = inject(NgZone);

  /** @internal */
  protected abstract readonly viewParts: Signal<readonly NSchedulerViewPart[]>;
  /** @internal */
  protected abstract readonly hasSidebar: Signal<boolean>;

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    this.printer = new NSchedulerPrinter(host, this.store, inject(Injector));
    this.store.connect({
      view: this.view,
      date: this.date,
      selection: this.selection,
      events: this.events,
      blocks: this.blocks,
      openings: this.openings,
      showConflicts: this.showConflicts,
      categories: this.categories,
      visibleCategories: this.visibleCategories,
      calendar: this.calendar,
      numberingSystem: this.numberingSystem,
      eventSelection: this.eventSelection,
      selectedEvents: this.selectedEvents,
      eventActions: this.eventActions,
      rangeActions: this.rangeActions,
      renamable: this.renamable,
      hoverDetails: this.hoverDetails,
      recurrenceScope: this.recurrenceScope,
      resources: this.resources,
      groupBy: this.groupBy,
      visibleResources: this.visibleResources,
      collapsedResources: this.collapsedResources,
      timeline: this.timeline,
      timeZone: this.timeZone,
      locale: this.locale,
      hourCycle: this.hourCycle,
      firstDayOfWeek: this.firstDayOfWeek,
      weekdays: this.weekdays,
      weekNumbers: this.weekNumbers,
      dayCount: this.dayCount,
      agendaDays: this.agendaDays,
      agendaEmptyDays: this.agendaEmptyDays,
      slotDuration: this.slotDuration,
      timeRange: this.timeRange,
      scrollTime: this.scrollTime,
      businessHours: this.businessHours,
      maxEventsPerDay: this.maxEventsPerDay,
      selectionMode: this.selectionMode,
      details: this.details,
      editable: this.editable,
      snapDuration: this.snapDuration,
      min: this.min,
      max: this.max,
      allowOverlap: this.allowOverlap,
      canChange: this.canChange,
      quickCreate: this.quickCreate,
      createDuration: this.createDuration,
      undoable: this.undoable,
      searchable: this.searchable,
      undone: (updates) => this.undo.emit(updates as NSchedulerUpdates<TData>),
      secondTimeZone: this.secondTimeZone,
      views: () => this.viewParts(),
      hasSidebar: () => this.hasSidebar(),
      created: (event) =>
        this.eventCreate.emit(event as NSchedulerEvent<TData>),
      templates: {
        cell: this.cellTemplate,
        corner: this.cornerTemplate,
        create: this.createTemplate,
        dayHeader: this.dayHeaderTemplate,
        dayNumber: this.dayNumberTemplate,
        details: this.detailsTemplate,
        empty: this.emptyTemplate,
        event: this.eventTemplate,
        hour: this.hourTemplate,
        more: this.moreTemplate,
        resource: this.resourceTemplate,
        summary: this.summaryTemplate,
        weekday: this.weekdayTemplate,
      },
      activated: (event, element) =>
        this.eventActivate.emit({
          event: event as NSchedulerEvent<TData>,
          element,
        }),
      opened: (opening, element) =>
        this.openingActivate.emit({ opening, element }),
      selected: (range) => this.rangeSelect.emit(range),
      changed: (change) =>
        this.eventChange.emit(change as NSchedulerEventChange<TData>),
      acted: (action, events, element) =>
        this.eventAction.emit({
          action,
          events: events as readonly NSchedulerEvent<TData>[],
          element,
        }),
      rangeActed: (action, range, element, title) =>
        this.rangeAction.emit({ action, range, element, title }),
      print: (options) => this.print(options),
    });
    const destroyRef = inject(DestroyRef);
    this.followKeyboard(host);
    afterNextRender(() => {
      listenToSwipes(host, destroyRef, (direction) => {
        if (this.store.edit() || this.store.layout() === 'timeline') return;
        this.zone.run(() =>
          direction === 1 ? this.store.next() : this.store.previous(),
        );
      });
      const observer = new ResizeObserver(() =>
        this.store.setWidth(host.clientWidth),
      );
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    effect(() => {
      const range = this.store.range();
      const view = this.store.view();
      const timeZone = this.store.timeZone();
      untracked(() =>
        this.visibleRangeChange.emit({
          ...range,
          view,
          from: fromZonedTime(range.start, 0, timeZone),
          to: fromZonedTime(range.end, 0, timeZone),
        }),
      );
    });
  }

  /**
   * Shows a message with a button to undo something that your app did, such as
   * to delete an event. Get the updates with `revertUpdates()`. If the person
   * presses it, they come in `undo`.
   */
  offerUndo(text: string, updates: NSchedulerUpdates<TData>): void {
    this.store.offerUndo(text, updates);
  }

  /** Shows an event: goes to its days and puts the keyboard on it. */
  showEvent(event: NSchedulerEvent<TData>): void {
    this.store.showEvent(event);
  }

  /** Keys that work in the whole scheduler, while the focus is in it. */
  protected onShortcut(key: KeyboardEvent): void {
    const target = key.target as HTMLElement;
    if (
      key.defaultPrevented ||
      key.altKey ||
      this.store.edit() ||
      target.closest('input, textarea, select, [contenteditable]')
    ) {
      return;
    }
    const letter = letterOf(key);
    if (key.ctrlKey || key.metaKey) {
      if (letter === 'z' && !key.shiftKey && this.store.undoLast()) {
        key.preventDefault();
      }
      return;
    }
    const host = key.currentTarget as HTMLElement;
    if (key.key === '/') {
      const search = host.querySelector<HTMLElement>('[data-ns-search]');
      if (!search) return;
      key.preventDefault();
      search.focus();
      if (this.store.panel()?.origin !== search) search.click();
      return;
    }
    if (key.shiftKey) return;
    const inView = target.closest('.ns-view') !== null;
    const date = inView ? this.store.cursor().date : this.store.date();
    const views = VIEWS_BY_KEY[letter]?.filter((view) =>
      this.store.hasView(view),
    );
    if (views) {
      // The same key goes from a view to the timeline of the same days.
      const view = views[(views.indexOf(this.store.view()) + 1) % views.length];
      if (!view || view === this.store.view()) return;
      key.preventDefault();
      if (inView) this.store.openView(view, date);
      else this.store.setView(view);
      return;
    }
    const inCell = target.closest('.ns-grid') !== null;
    switch (letter) {
      case 't':
        this.store.goToToday();
        if (inCell) this.store.focusCell(this.store.cursor());
        break;
      case 'j':
      case 'n':
      case 'k':
      case 'p': {
        const direction = letter === 'j' || letter === 'n' ? 1 : -1;
        if (inCell) this.store.shiftFocus(direction);
        else if (direction === 1) this.store.next();
        else this.store.previous();
        break;
      }
      case 'c': {
        const cell = host.querySelector<HTMLElement>(
          '[data-ns-cell][tabindex="0"]',
        );
        if (!this.quickCreate() || key.repeat || !cell) return;
        this.store.commit(this.store.cursor(), cell);
        break;
      }
      default:
        return;
    }
    key.preventDefault();
  }

  /** Puts the focus where the keyboard goes: in another view or in an event. */
  private followKeyboard(host: HTMLElement): void {
    const injector = inject(Injector);
    const document = inject(DOCUMENT);
    const later = (read: () => void) => afterNextRender({ read }, { injector });
    effect(() => {
      if (this.store.viewRequest() === 0) return;
      later(() => {
        const { activeElement, body } = document;
        // A button of the toolbar keeps it.
        if (activeElement && activeElement !== body) return;
        host
          .querySelector<HTMLElement>(
            '[data-ns-cell][tabindex="0"], .ns-agenda',
          )
          ?.focus({ preventScroll: true });
      });
    });
    effect(() => {
      const request = this.store.eventRequest();
      if (!request) return;
      later(() => {
        host
          .querySelector<HTMLElement>('[data-ns-cell][tabindex="0"]')
          ?.focus();
        // The timelines render what is in sight after they scroll to the day,
        // and each browser says that it scrolled in a different moment. They
        // can render the row again, and then the event loses the focus.
        let frames = 0;
        let focused = false;
        const focus = () => {
          if (untracked(this.store.eventRequest) !== request) return;
          const { activeElement, body } = document;
          const lost = !activeElement || activeElement === body;
          const event = [
            ...host.querySelectorAll<HTMLElement>('[data-event-id]'),
          ].find(({ dataset }) => dataset['eventId'] === request.id);
          // The person already went to another place.
          if (focused && !lost && activeElement !== event) return;
          if (event && frames > 1 && (!focused || lost)) {
            event.scrollIntoView({ block: 'center', inline: 'nearest' });
            event.focus({ preventScroll: true });
            focused = true;
          }
          frames += 1;
          if (frames < 30) requestAnimationFrame(focus);
        };
        focus();
      });
    });
  }

  /**
   * Opens the window to print only the scheduler, in light colors and with
   * everything that its view has, also what people would have to scroll. The
   * options choose the page and a title for it.
   */
  print(options: NSchedulerPrintOptions = {}): void {
    this.printer.print(options);
  }
}
