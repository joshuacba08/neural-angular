import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  computed,
  DestroyRef,
  inject,
  Injectable,
  linkedSignal,
  makeStateKey,
  NgZone,
  PLATFORM_ID,
  type Signal,
  signal,
  TransferState,
  type WritableSignal,
} from '@angular/core';
import {
  addDays,
  changeEvent,
  coversDay,
  coveredMinutes,
  createSchedulerFormatter,
  daysBetween,
  expandEvents,
  findConflicts,
  fitsLimits,
  fromZonedTime,
  isBlocked,
  isCalendarDate,
  isOccurrence,
  isSeries,
  moveEvent,
  minutesOf,
  type NBusinessHours,
  type NCalendarDate,
  type NSchedulerAction,
  type NSchedulerAxis,
  type NSchedulerBlock,
  type NSchedulerCategory,
  type NSchedulerColor,
  type NSchedulerEditable,
  type NSchedulerEvent,
  type NSchedulerEventChange,
  type NSchedulerEventMove,
  type NSchedulerGroupBy,
  type NSchedulerMinutes,
  type NSchedulerOpening,
  type NSchedulerRange,
  type NSchedulerResource,
  type NSchedulerResourceRow,
  type NSchedulerScope,
  type NSchedulerSelectionMode,
  type NSchedulerSpan,
  type NSchedulerTimelineOptions,
  type NSchedulerTimeRange,
  type NSchedulerView,
  type NWeekday,
  type NSchedulerUpdates,
  occurrencesBetween,
  reassignEvent,
  revertUpdates,
  resourceRows,
  sameResources,
  sameTime,
  shiftDate,
  spanOf,
  toCalendarDate,
  toZonedTime,
  visibleRange,
  weekdayOf,
  weeksOf,
} from '@neuralangular/angular-scheduler/core';

import { describeRecurrence } from '../i18n/recurrence-text.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import type { NSchedulerCellContext } from '../directives/scheduler-templates.directive.js';
import type { NSchedulerTemplates, NSchedulerViewPart } from '../tokens.js';
import type { NSchedulerPrintOptions } from '../utils/printer.js';
import { foldText } from '../utils/text.js';

/** A cell of the grid: a whole day, or a slot of the day when it has minutes. */
export interface NSchedulerCell {
  /** Its day. */
  date: NCalendarDate;
  /** Minutes from the start of the day, or `null` for the whole day. */
  minutes: number | null;
  /** Id of its resource, or `null` when it has none. */
  resource: string | null;
}

/** A column of the month, week and day views. */
export interface NSchedulerColumn {
  key: string;
  date: NCalendarDate;
  resource: string | null;
}

/** An event that a person is moving or resizing. */
export interface NSchedulerEdit {
  /** The event as it is. */
  event: NSchedulerEvent;
  /** The other selected events, which move with it. */
  others: readonly NSchedulerEvent[];
  /** The event where it would go. */
  next: NSchedulerEvent;
  /** What the person is doing. */
  reason: NSchedulerEventChange['reason'];
  /** Id of the resource in which it was. */
  from: string | null;
  /** Id of the resource in which it would be. */
  resource: string | null;
  /** Whether the person still has to say which events change. */
  waiting: boolean;
}

/** @internal Where an event would go, or the new one that a person draws. */
export interface NSchedulerPreview {
  key: string;
  span: NSchedulerSpan;
  resource: string | null;
  allowed: boolean;
  /** Whether it is the one that the person holds. */
  lead: boolean;
}

/** An event that a search found. */
export interface NSchedulerFound {
  event: NSchedulerEvent;
  when: string;
  color: NSchedulerColor | undefined;
}

/** @internal Moves the events of a list to the grid of the view. */
export interface NSchedulerMover {
  /** The mouse or a finger is on an event of the list of a cell. */
  carry: (pointer: PointerEvent, id: string, from: NSchedulerCell) => void;
  /** Returns whether the event can move. */
  carryWithKeys: (id: string, from: NSchedulerCell) => boolean;
}

/** What is open over the scheduler. */
export type NSchedulerPanel =
  | { kind: 'details'; event: NSchedulerEvent; origin: HTMLElement }
  | {
      kind: 'more';
      date: NCalendarDate;
      resource: string | null;
      origin: HTMLElement;
    }
  | { kind: 'resources'; origin: HTMLElement }
  | { kind: 'scope'; origin: HTMLElement }
  | { kind: 'search'; origin: HTMLElement }
  | { kind: 'create'; range: NSchedulerRange; origin: HTMLElement }
  | {
      kind: 'menu';
      title: string;
      items: readonly NSchedulerItem[];
      origin: HTMLElement;
      /** Where the pointer is. Without it, the menu opens next to `origin`. */
      at: { x: number; y: number } | null;
    }
  | {
      kind: 'rename';
      event: NSchedulerEvent;
      resource: string | null;
      origin: HTMLElement;
    };

/** Something to do in the menu or in the details of an event. */
export interface NSchedulerItem {
  id: string;
  title: string;
  danger: boolean;
  shortcut: string;
  /** In a menu to choose one of several, whether it is the current one. */
  checked?: boolean;
  run: (origin: HTMLElement) => void;
}

/** The inputs of the root. The store reads them and only writes the models. */
export interface NSchedulerSource {
  view: WritableSignal<NSchedulerView>;
  date: WritableSignal<NCalendarDate | null>;
  selection: WritableSignal<readonly NSchedulerRange[]>;
  events: Signal<readonly NSchedulerEvent<any>[]>;
  blocks: Signal<readonly NSchedulerBlock[]>;
  openings: Signal<readonly NSchedulerOpening<any>[]>;
  showConflicts: Signal<boolean>;
  categories: Signal<readonly NSchedulerCategory[]>;
  visibleCategories: WritableSignal<readonly string[] | null>;
  calendar: Signal<string>;
  numberingSystem: Signal<string | undefined>;
  eventSelection: Signal<boolean>;
  selectedEvents: WritableSignal<readonly string[]>;
  eventActions: Signal<
    readonly NSchedulerAction<readonly NSchedulerEvent<any>[]>[]
  >;
  rangeActions: Signal<readonly NSchedulerAction<NSchedulerRange>[]>;
  renamable: Signal<boolean>;
  hoverDetails: Signal<boolean>;
  recurrenceScope: Signal<NSchedulerScope | 'ask'>;
  resources: Signal<readonly NSchedulerResource<any>[]>;
  groupBy: Signal<NSchedulerGroupBy>;
  visibleResources: WritableSignal<readonly string[] | null>;
  collapsedResources: WritableSignal<readonly string[]>;
  timeline: Signal<NSchedulerTimelineOptions>;
  timeZone: Signal<string | undefined>;
  locale: Signal<string>;
  hourCycle: Signal<'h12' | 'h23' | undefined>;
  firstDayOfWeek: Signal<NWeekday>;
  weekdays: Signal<readonly NWeekday[]>;
  weekNumbers: Signal<boolean>;
  dayCount: Signal<number>;
  agendaDays: Signal<number>;
  agendaEmptyDays: Signal<boolean>;
  slotDuration: Signal<number>;
  timeRange: Signal<NSchedulerTimeRange>;
  scrollTime: Signal<string>;
  businessHours: Signal<readonly NBusinessHours[]>;
  maxEventsPerDay: Signal<number>;
  selectionMode: Signal<NSchedulerSelectionMode>;
  details: Signal<boolean>;
  editable: Signal<NSchedulerEditable>;
  snapDuration: Signal<number | undefined>;
  min: Signal<NCalendarDate | undefined>;
  max: Signal<NCalendarDate | undefined>;
  allowOverlap: Signal<boolean>;
  canChange: Signal<
    ((change: NSchedulerEventMove<any>) => boolean) | undefined
  >;
  quickCreate: Signal<boolean>;
  createDuration: Signal<number>;
  undoable: Signal<boolean>;
  searchable: Signal<boolean>;
  undone: (updates: NSchedulerUpdates) => void;
  secondTimeZone: Signal<string | undefined>;
  views: () => readonly NSchedulerViewPart[];
  hasSidebar: () => boolean;
  created: (event: NSchedulerEvent) => void;
  templates: NSchedulerTemplates;
  activated: (event: NSchedulerEvent, element: HTMLElement) => void;
  opened: (opening: NSchedulerOpening, element: HTMLElement) => void;
  selected: (range: NSchedulerRange) => void;
  changed: (change: NSchedulerEventChange) => void;
  acted: (
    action: string,
    events: readonly NSchedulerEvent[],
    element: HTMLElement,
  ) => void;
  rangeActed: (
    action: string,
    range: NSchedulerRange,
    element: HTMLElement,
    title: string,
  ) => void;
  print: (options?: NSchedulerPrintOptions) => void;
}

const RENDERED_AT = makeStateKey<number>('n-scheduler-rendered-at');
const MINUTE = 60_000;
/** How far the search looks for the next time of an event that repeats. */
const DAYS_TO_SEARCH = 400;
/** In a narrower scheduler, only the columns of one resource fit. */
const NARROW = 640;
/** In a narrower scheduler, the panel at the side goes over the view. */
const DRAWER = 880;
const TIMELINE_WEEK_SLOT = 240;
/** How long the mouse waits on an event to show its details, in milliseconds. */
const HOVER_IN = 400;
/** Time to go from the event to its details. */
const HOVER_OUT = 200;

/**
 * State of one scheduler. The parts of the scheduler share it, and your own
 * parts can read it with `injectNScheduler()`.
 */
@Injectable()
export class NSchedulerStore {
  private readonly messages = injectNSchedulerMessages();
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly transferState = inject(TransferState);
  private readonly zone = inject(NgZone);

  /** Time of the server render. The first render of the browser repeats it. */
  private readonly renderedAt = this.browser
    ? this.transferState.get(RENDERED_AT, null)
    : null;
  private readonly nowState = signal(new Date(this.renderedAt ?? Date.now()));
  private readonly localTimeZone = signal(
    this.browser && this.renderedAt === null ? browserTimeZone() : 'UTC',
  );
  private readonly liveState = signal(false);
  private readonly panelState = signal<NSchedulerPanel | null>(null);
  private readonly draftState = signal<NSchedulerRange | null>(null);
  private readonly announcementState = signal('');
  private readonly editState = signal<NSchedulerEdit | null>(null);
  private readonly focusRequestState = signal(0);
  private readonly widthState = signal(Infinity);
  private readonly activeResourceState = signal<string | null>(null);
  private readonly hoverState = signal<{
    event: NSchedulerEvent;
    origin: HTMLElement;
  } | null>(null);
  private readonly sidebarChoice = signal<boolean | null>(null);
  private readonly undoState = signal<{
    text: string;
    updates: NSchedulerUpdates;
  } | null>(null);
  private readonly viewRequestState = signal(0);
  private readonly eventRequestState = signal<{ id: string } | null>(null);
  private readonly printingState = signal(false);
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;
  private anchor: NSchedulerCell | null = null;
  private source!: NSchedulerSource;
  /** @internal The grid of the view, when its events can move. */
  mover: NSchedulerMover | null = null;

  /** The current time. It changes every minute in the browser. */
  readonly now = this.nowState.asReadonly();
  /** @internal Whether the page is already running in the browser. */
  readonly live = this.liveState.asReadonly();
  /** @internal */
  readonly panel = this.panelState.asReadonly();
  /** @internal The event whose details show because the mouse is on it. */
  readonly hover = this.hoverState.asReadonly();
  /** @internal Whether everything has to be in the page, to print it. */
  readonly printing = this.printingState.asReadonly();
  /** @internal */
  readonly announcement = this.announcementState.asReadonly();
  /** @internal Changes when the keyboard moves the focus to another cell. */
  readonly focusRequest = this.focusRequestState.asReadonly();

  /** @internal What people can undo now. */
  readonly undoOffer = this.undoState.asReadonly();
  /** @internal Changes when a person opens another view from the one they use. */
  readonly viewRequest = this.viewRequestState.asReadonly();
  /** @internal The event that has to get the focus. */
  readonly eventRequest = this.eventRequestState.asReadonly();

  /** The view that people see. */
  readonly view = computed(() => this.source.view());
  /** @internal What the cells of the view are. */
  readonly layout = computed(
    (): 'weeks' | 'months' | 'hours' | 'timeline' | 'list' => {
      const view = this.view();
      if (view.startsWith('timeline')) return 'timeline';
      switch (view) {
        case 'month':
          return 'weeks';
        case 'year':
          return 'months';
        case 'agenda':
          return 'list';
        default:
          return 'hours';
      }
    },
  );
  /** @internal Whether people can search for events. */
  readonly searchable = computed(() => this.source.searchable());
  /** Views that the scheduler has, in order. */
  readonly views = computed(() => this.source.views().map(({ name }) => name));
  /** Time zone of the dates and the times. */
  readonly timeZone = computed(
    () => this.source.timeZone() ?? this.localTimeZone(),
  );
  /** Today, in the time zone of the scheduler. */
  readonly today = computed(() => toCalendarDate(this.now(), this.timeZone()));
  /** The date that decides what the view shows. */
  readonly date = computed(() => this.source.date() ?? this.today());
  /** Days or time that are selected. */
  readonly selection = computed(() => this.source.selection());
  /** Writes dates and times in the language and the time zone of the scheduler. */
  readonly format = computed(() =>
    createSchedulerFormatter({
      locale: this.source.locale(),
      timeZone: this.timeZone(),
      hourCycle: this.source.hourCycle(),
      calendar: this.source.calendar(),
      numberingSystem: this.source.numberingSystem(),
    }),
  );
  /** @internal Writes times in the second time zone, if there is one. */
  readonly secondFormat = computed(() => {
    const timeZone = this.source.secondTimeZone();
    return timeZone
      ? createSchedulerFormatter({
          locale: this.source.locale(),
          timeZone,
          hourCycle: this.source.hourCycle(),
          numberingSystem: this.source.numberingSystem(),
        })
      : null;
  });
  private readonly rangeOptions = computed(() => ({
    firstDayOfWeek: this.source.firstDayOfWeek(),
    weekdays: this.source.weekdays(),
    dayCount: this.source.dayCount(),
    agendaDays: this.source.agendaDays(),
    timelineDays: this.source.timeline().days,
  }));
  /** Days that the view shows. */
  readonly range = computed(
    () => visibleRange(this.view(), this.date(), this.rangeOptions()),
    {
      equal: (a, b) =>
        a.start === b.start &&
        a.end === b.end &&
        a.days.length === b.days.length &&
        a.days.every((day, index) => day === b.days[index]),
    },
  );
  /** Name of the days that the view shows, such as `January 2027`. */
  readonly title = computed(() => {
    const format = this.format();
    const { days } = this.range();
    if (this.view() === 'month' || this.view() === 'timeline-month') {
      return format.month(this.date());
    }
    if (this.view() === 'year' || this.view() === 'timeline-year') {
      return format.year(this.date());
    }
    return days.length === 1
      ? format.fullDate(days[0]!)
      : format.dateRange(days[0]!, days.at(-1)!);
  });

  private readonly singleSpans = computed(() => {
    const timeZone = this.timeZone();
    return this.source
      .events()
      .filter((event) => !isSeries(event))
      .map((event) => spanOf(event, timeZone));
  });
  /**
   * @internal Every event, with its days in this time zone. The ones that
   * repeat are here once for each time in the days that the view shows.
   */
  readonly spans = computed((): readonly NSchedulerSpan[] => {
    const timeZone = this.timeZone();
    const occurrences = occurrencesBetween(
      this.source.events(),
      this.range(),
      timeZone,
    );
    return [
      ...this.singleSpans(),
      ...occurrences.map((event) => spanOf(event, timeZone)),
    ];
  });
  /** What people can book in these days. The views place it like the events. */
  private readonly openingsByEvent = computed(() => {
    const timeZone = this.timeZone();
    const events = this.source.openings().map(
      (opening): NSchedulerEvent<NSchedulerOpening> => ({
        id: `opening ${opening.id}`,
        title: opening.title ?? this.messages.available,
        start: opening.start,
        end: opening.end,
        color: opening.color ?? 'success',
        resourceIds: opening.resourceIds,
        recurrence: opening.recurrence,
        editable: false,
        data: opening,
      }),
    );
    return new Map(
      expandEvents(events, this.range(), timeZone).map((event) => {
        const opening = event.data!;
        return [
          event as NSchedulerEvent,
          event.occurrenceOf && !event.allDay
            ? {
                ...opening,
                id: `${opening.id}@${event.occurrenceOf.date}`,
                start: event.start,
                end: event.end,
                occurrenceOf: {
                  id: opening.id,
                  date: event.occurrenceOf.date,
                },
              }
            : opening,
        ];
      }),
    );
  });
  /** @internal Events and openings of the days that the view shows. */
  readonly visibleSpans = computed(() => {
    const { start, end } = this.range();
    const shown = this.source.visibleResources();
    const timeZone = this.timeZone();
    const openings = [...this.openingsByEvent().keys()].map((event) =>
      spanOf(event, timeZone),
    );
    return [...this.spans(), ...openings].filter(
      ({ event, startDate, lastDate }) =>
        startDate < end &&
        lastDate >= start &&
        this.hasVisibleCategory(event) &&
        (!shown ||
          this.resources().length === 0 ||
          event.resourceIds?.some((id) => shown.includes(id))),
    );
  });
  /** Events of the days that the view shows. */
  readonly visibleEvents = computed(() =>
    this.visibleSpans()
      .map(({ event }) => event)
      .filter((event) => !this.openingOf(event)),
  );
  /** @internal What each day of the view has, for the year. */
  readonly spansByDay = computed(() => {
    const { start, end } = this.range();
    const byDay = new Map<NCalendarDate, NSchedulerSpan[]>();
    for (const span of this.visibleSpans()) {
      let day = span.startDate < start ? start : span.startDate;
      while (day <= span.lastDate && day < end) {
        const found = byDay.get(day);
        if (found) found.push(span);
        else byDay.set(day, [span]);
        day = addDays(day, 1);
      }
    }
    return byDay;
  });
  private readonly conflicts = computed(() =>
    this.source.showConflicts()
      ? findConflicts(this.visibleEvents())
      : new Map<string, NSchedulerEvent[]>(),
  );

  /** Categories of the events. */
  readonly categories = computed(() => this.source.categories());
  private readonly categoryById = computed(
    () => new Map(this.categories().map((category) => [category.id, category])),
  );
  /** Ids of the categories that people see, or `null` for all. */
  readonly visibleCategories = computed(() => this.source.visibleCategories());
  /** @internal Whether people can select events. */
  readonly selectsEvents = computed(() => this.source.eventSelection());
  private readonly selectedIds = computed(
    () => new Set(this.source.selectedEvents()),
  );
  /** Events that people selected. Some can be out of the days of the view. */
  readonly selectedEvents = computed((): readonly NSchedulerEvent[] =>
    this.source.selectedEvents().flatMap((id) => this.eventById(id) ?? []),
  );
  /** @internal */
  readonly hasRangeActions = computed(
    () => this.source.rangeActions().length > 0,
  );

  /** Resources of the scheduler. */
  readonly resources = computed(() => this.source.resources());
  /** @internal */
  readonly resourceById = computed(
    () => new Map(this.resources().map((resource) => [resource.id, resource])),
  );
  /** Ids of the resources that people see, or `null` for all. */
  readonly visibleResources = computed(() => this.source.visibleResources());
  /** @internal */
  readonly groupBy = computed(() => this.source.groupBy());
  /** @internal Whether the view shows each resource in its place. */
  readonly grouped = computed(
    () =>
      this.resources().length > 0 &&
      (this.layout() === 'timeline' ||
        (this.layout() !== 'list' &&
          this.layout() !== 'months' &&
          this.source.groupBy() !== 'none')),
  );
  /** Ids of the resources that have some event. `null` is for events without one. */
  private readonly usedResources = computed(() => {
    const byId = this.resourceById();
    return new Set(
      [...this.source.events(), ...this.source.openings()].flatMap(
        ({ resourceIds }): (string | null)[] => {
          const ids = (resourceIds ?? []).filter((id) => byId.has(id));
          return ids.length > 0 ? ids : [null];
        },
      ),
    );
  });
  /** Resources that the view shows, in order. There is always one at least. */
  readonly resourceRows = computed((): readonly NSchedulerResourceRow[] => {
    const visible = this.visibleResources();
    const rows = resourceRows(this.resources(), {
      visible,
      collapsed: this.source.collapsedResources(),
    });
    // An event without a resource is still in sight.
    if (rows.length === 0 || (!visible && this.usedResources().has(null))) {
      rows.push({
        id: null,
        resource: null,
        depth: 0,
        root: null,
        group: false,
        collapsed: false,
        assignable: true,
        members: [],
      });
    }
    return rows;
  });
  private readonly assignableRows = computed(
    () =>
      new Set(
        this.resourceRows()
          .filter(({ assignable }) => assignable)
          .map(({ id }) => id),
      ),
  );
  /** @internal Resources that can have a column. A group is a header. */
  readonly columnRows = computed(() =>
    this.resourceRows().filter(
      ({ id, group, collapsed, assignable }) =>
        !group || collapsed || assignable || this.usedResources().has(id),
    ),
  );
  /** @internal Whether people choose one resource, because the others do not fit. */
  readonly picksResource = computed(
    () =>
      this.grouped() &&
      this.layout() !== 'timeline' &&
      this.widthState() < NARROW &&
      this.columnRows().length > 1,
  );
  /** @internal The resource that a narrow scheduler shows. */
  readonly activeResource = computed(() => {
    const ids = this.columnRows().map(({ id }) => id);
    const active = this.activeResourceState();
    return ids.includes(active) ? active : ids[0]!;
  });
  /** @internal Resources that have columns now. */
  readonly shownColumnRows = computed(() =>
    this.picksResource()
      ? this.columnRows().filter(({ id }) => id === this.activeResource())
      : this.columnRows(),
  );
  private readonly spansByRow = computed(() => {
    const byId = this.resourceById();
    const byResource = new Map<string | null, NSchedulerSpan[]>();
    const add = (id: string | null, span: NSchedulerSpan) => {
      const spans = byResource.get(id);
      if (spans) spans.push(span);
      else byResource.set(id, [span]);
    };
    for (const span of this.visibleSpans()) {
      const ids = new Set(
        (span.event.resourceIds ?? []).filter((id) => byId.has(id)),
      );
      if (ids.size === 0) add(null, span);
      else ids.forEach((id) => add(id, span));
    }
    return new Map(
      this.resourceRows().map(({ id, collapsed, members }) => [
        id,
        collapsed
          ? [
              ...new Set(
                members.flatMap((member) => byResource.get(member) ?? []),
              ),
            ]
          : (byResource.get(id) ?? []),
      ]),
    );
  });
  /** @internal The columns of a timeline. */
  readonly axis = computed((): NSchedulerAxis => {
    const { slotDuration } = this.source.timeline();
    const view = this.view();
    const minutes =
      view === 'timeline-month' || view === 'timeline-year'
        ? 1440
        : (slotDuration ??
          (view === 'timeline-week'
            ? TIMELINE_WEEK_SLOT
            : this.source.slotDuration()));
    const slotMinutes = clampSlot(minutes);
    return {
      days: this.range().days,
      slotMinutes,
      slots: slotMinutes === 1440 ? [0] : this.slotsOf(slotMinutes),
    };
  });
  /** @internal Whether the cells of the view have a time. */
  readonly hasHours = computed(
    () =>
      this.layout() === 'hours' ||
      (this.layout() === 'timeline' && this.axis().slotMinutes < 1440),
  );

  /** @internal */
  readonly hasSidebar = computed(() => this.source.hasSidebar());
  /** @internal Until a person decides, the width does. */
  readonly sidebarState = computed((): 'auto' | 'open' | 'closed' => {
    const choice = this.sidebarChoice();
    return choice === null ? 'auto' : choice ? 'open' : 'closed';
  });
  /** Whether the panel at the side is in sight. */
  readonly sidebarOpen = computed(
    () => this.sidebarChoice() ?? this.widthState() >= DRAWER,
  );
  /** @internal */
  readonly firstDayOfWeek = computed(() => this.source.firstDayOfWeek());
  /** @internal */
  readonly weekNumbers = computed(() => this.source.weekNumbers());
  /** @internal */
  readonly maxEventsPerDay = computed(() =>
    this.printing() ? Infinity : this.source.maxEventsPerDay(),
  );
  /** @internal */
  readonly selectionMode = computed(() => this.source.selectionMode());
  /** @internal */
  readonly opensDetails = computed(() => this.source.details());
  /** @internal Minutes of each slot. */
  readonly slotMinutes = computed(() =>
    this.layout() === 'timeline'
      ? this.axis().slotMinutes
      : clampSlot(this.source.slotDuration()),
  );
  /** @internal Where each slot starts, in minutes. */
  readonly slots = computed(() =>
    this.layout() === 'timeline'
      ? this.axis().slots
      : this.slotsOf(this.slotMinutes()),
  );
  /** @internal */
  readonly scrollMinutes = computed(() => minutesOf(this.source.scrollTime()));
  /** @internal Minutes between the times that an event can take. */
  readonly stepMinutes = computed(() =>
    Math.min(
      1440,
      Math.max(
        1,
        this.source.snapDuration() || clampSlot(this.source.slotDuration()),
      ),
    ),
  );
  /** @internal Whether some event can change, to say how with the keyboard. */
  readonly editable = computed(
    () =>
      Boolean(this.source.editable()) ||
      this.source.events().some((event) => event.editable),
  );
  /** The event that a person is moving or resizing, if there is one. */
  readonly edit = this.editState.asReadonly();
  /** @internal The event where it would go, and whether it can be there. */
  readonly preview = computed(() => {
    const edit = this.editState();
    return (
      edit && {
        ...edit,
        span: spanOf(edit.next, this.timeZone()),
        allowed:
          this.isAllowed(edit) &&
          this.companions().every((companion) =>
            this.isAllowed({ ...edit, ...companion }),
          ),
      }
    );
  });
  /** The other selected events, as far from the one that the person moves. */
  private readonly companions = computed(() => {
    const edit = this.editState();
    if (!edit || edit.others.length === 0) return [];
    const timeZone = this.timeZone();
    const from = spanOf(edit.event, timeZone);
    const to = spanOf(edit.next, timeZone);
    const shift = {
      days: daysBetween(from.startDate, to.startDate),
      minutes:
        edit.event.allDay || edit.next.allDay
          ? 0
          : to.startMinutes - from.startMinutes,
    };
    return edit.others.map((event) => {
      const moved = moveEvent(event, shift, {
        timeZone,
        step: 1,
        acrossDays: true,
      });
      const ids = event.resourceIds ?? [];
      const together =
        edit.from === null ? ids.length === 0 : ids.includes(edit.from);
      return {
        event,
        next: together ? reassignEvent(moved, edit.from, edit.resource) : moved,
      };
    });
  });
  /** @internal Ids of the events that a person is moving or resizing. */
  readonly movingIds = computed(() => {
    const edit = this.editState();
    return new Set(
      edit ? [edit.event, ...edit.others].map(({ id }) => id) : [],
    );
  });
  /** @internal Every event that shows where it would go. */
  readonly previews = computed((): readonly NSchedulerPreview[] => {
    const preview = this.preview();
    const timeZone = this.timeZone();
    if (preview) {
      const { span, allowed, resource } = preview;
      const rows = new Set(this.resourceRows().map(({ id }) => id));
      return [
        { key: 'lead', span, resource, allowed, lead: true },
        ...this.companions().flatMap(({ next }) => {
          const ids = (next.resourceIds ?? []).filter((id) => rows.has(id));
          const places = !this.grouped() || ids.length === 0 ? [null] : ids;
          return places.map((place) => ({
            key: `${next.id} ${place ?? ''}`,
            span: spanOf(next, timeZone),
            resource: place,
            allowed,
            lead: false,
          }));
        }),
      ];
    }
    if (!this.source.quickCreate()) return [];
    const panel = this.panelState();
    const range =
      this.draftState() ?? (panel?.kind === 'create' ? panel.range : null);
    if (!range) return [];
    const event: NSchedulerEvent = {
      id: '',
      title: this.messages.untitled,
      ...range,
    };
    return [
      {
        key: 'new',
        span: spanOf(event, timeZone),
        resource: this.grouped() ? (range.resourceIds?.[0] ?? null) : null,
        allowed: true,
        lead: true,
      },
    ];
  });
  private readonly hoursByWeekday = computed(() => {
    const hours = this.source.businessHours();
    return hours.length === 0 ? null : hoursByWeekday(hours);
  });
  /** Hours of the resources that have their own, or that take them from a group. */
  private readonly hoursOfResources = computed(() => {
    const byId = this.resourceById();
    const found = new Map<string | null, ReturnType<typeof hoursByWeekday>>();
    for (const id of byId.keys()) {
      const hours = this.lineage(id)
        .map((other) => byId.get(other)!.businessHours)
        .find(Boolean);
      if (hours) found.set(id, hoursByWeekday(hours));
    }
    return found;
  });
  /** Blocked time of these days, for each resource and day that asks for it. */
  private readonly blocked = computed(() => {
    const timeZone = this.timeZone();
    const spans = expandEvents(
      this.source.blocks().map(blockEvent),
      this.range(),
      timeZone,
    ).map((event) => spanOf(event, timeZone));
    const byResource = new Map<string | null, readonly NSchedulerSpan[]>();
    const byDay = new Map<string, readonly NSchedulerMinutes[]>();
    const inResource = (resource: string | null) => {
      let found = byResource.get(resource);
      if (!found) {
        const lineage = this.lineage(resource);
        found = spans.filter(({ event }) => affects(event, lineage));
        byResource.set(resource, found);
      }
      return found;
    };
    return {
      inResource,
      minutes: (date: NCalendarDate, resource: string | null) => {
        const key = `${date} ${resource ?? ''}`;
        let found = byDay.get(key);
        if (!found) {
          found = coveredMinutes(inResource(resource), date);
          byDay.set(key, found);
        }
        return found;
      },
    };
  });

  /** @internal The cell that the keyboard is on. */
  readonly cursor = linkedSignal<
    {
      view: NSchedulerView;
      days: readonly NCalendarDate[];
      date: NCalendarDate;
      slots: readonly number[];
      resources: readonly NSchedulerResourceRow[];
    },
    NSchedulerCell
  >({
    source: () => ({
      view: this.view(),
      days: this.range().days,
      date: this.date(),
      slots: this.hasHours() ? this.slots() : [],
      resources: !this.grouped()
        ? []
        : this.layout() === 'timeline'
          ? this.resourceRows()
          : this.shownColumnRows(),
    }),
    computation: ({ view, days, date, slots, resources }, previous) => {
      const same = previous?.source.view === view;
      // A view of days starts on a whole day, and a view of hours on a slot.
      const minutes =
        slots.length > 0
          ? same &&
            (previous.value.minutes === null
              ? !view.startsWith('timeline')
              : slots.includes(previous.value.minutes))
            ? previous.value.minutes
            : this.firstSlotToShow()
          : null;
      const resource =
        resources.find(({ id }) => id === previous?.value.resource) ??
        resources.find(({ assignable }) => assignable) ??
        resources[0];
      return {
        date:
          same && days.includes(previous.value.date)
            ? previous.value.date
            : (days.find((day) => day >= date) ?? days.at(-1)!),
        minutes,
        resource: resource?.id ?? null,
      };
    },
  });

  private readonly selectedCells = computed(() => {
    const timeZone = this.timeZone();
    const draft = this.draftState();
    const ranges =
      draft === null
        ? this.selection()
        : this.selectionMode() === 'multiple'
          ? [...this.selection(), draft]
          : [draft];
    return ranges.map((range) =>
      range.allDay
        ? {
            allDay: true,
            resource: range.resourceIds?.[0] ?? null,
            start: range.start,
            end: range.end,
          }
        : {
            allDay: false,
            resource: range.resourceIds?.[0] ?? null,
            start: clockKey(toZonedTime(range.start, timeZone)),
            end: clockKey(toZonedTime(range.end, timeZone)),
          },
    );
  });

  constructor() {
    if (!this.browser) {
      this.transferState.set(RENDERED_AT, this.nowState().getTime());
    }
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearTimeout(this.hoverTimer));
    afterNextRender({
      read: () => {
        this.transferState.remove(RENDERED_AT);
        this.localTimeZone.set(browserTimeZone());
        this.nowState.set(new Date());
        this.liveState.set(true);
        // A timer in the Angular zone would keep the app from being stable.
        this.zone.runOutsideAngular(() => {
          let timer: ReturnType<typeof setTimeout>;
          const wait = () => {
            timer = setTimeout(
              () => {
                this.nowState.set(new Date());
                wait();
              },
              MINUTE - (Date.now() % MINUTE),
            );
          };
          wait();
          destroyRef.onDestroy(() => clearTimeout(timer));
        });
      },
    });
  }

  /** @internal Connects the inputs of the root. */
  connect(source: NSchedulerSource): void {
    this.source = source;
  }

  /** @internal */
  get templates(): NSchedulerTemplates {
    return this.source.templates;
  }

  /** Changes the view. */
  setView(view: NSchedulerView): void {
    this.closePanel();
    this.source.view.set(view);
  }

  /** @internal Whether the scheduler has a view. */
  hasView(view: NSchedulerView): boolean {
    return this.views().includes(view);
  }

  /** Shows a date in a view. The keyboard goes to it. */
  openView(view: NSchedulerView, date: NCalendarDate): void {
    this.goTo(date);
    this.setView(view);
    if (this.range().days.includes(date)) {
      this.cursor.update((cell) => ({ ...cell, date }));
    }
    this.viewRequestState.update((count) => count + 1);
  }

  /** Shows an event: its days, and the keyboard on it. */
  showEvent(event: NSchedulerEvent): void {
    this.closePanel();
    const timeZone = this.timeZone();
    if (isSeries(event) && !isOccurrence(event)) {
      event = this.nextOf(event) ?? event;
    }
    const span = spanOf(event, timeZone);
    this.reveal(span.startDate);
    const row = this.resourceRows().find(
      ({ id }) => id !== null && event.resourceIds?.includes(id),
    );
    this.moveCursorTo(span, this.grouped() ? (row?.id ?? null) : null);
    this.eventRequestState.set({ id: event.id });
  }

  /** @internal Opens the search, or closes it. */
  openSearch(origin: HTMLElement): void {
    if (this.panelState()?.origin === origin) this.closePanel();
    else this.openPanel({ kind: 'search', origin });
  }

  /**
   * Finds the events that have every word of a text in their title, their
   * categories or their resources. First the next ones, and then the last ones.
   * Of an event that repeats, only the next time.
   */
  search(text: string): readonly NSchedulerFound[] {
    const words = foldText(text).split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const now = this.now();
    const timeZone = this.timeZone();
    const shown = this.source.visibleResources();
    return this.source
      .events()
      .filter((event) => {
        const content = foldText(
          [
            event.title,
            this.categoryNames(event),
            this.resourceNames(event),
          ].join(' '),
        );
        return (
          words.every((word) => content.includes(word)) &&
          this.hasVisibleCategory(event) &&
          (!shown ||
            this.resources().length === 0 ||
            event.resourceIds?.some((id) => shown.includes(id)))
        );
      })
      .flatMap((event) =>
        isSeries(event) ? (this.nextOf(event) ?? []) : event,
      )
      .map((event) => {
        const [start, end] = event.allDay
          ? [
              fromZonedTime(event.start, 0, timeZone),
              fromZonedTime(event.end, 0, timeZone),
            ]
          : [event.start, event.end];
        return { event, start: start.getTime(), past: end <= now };
      })
      .sort((a, b) =>
        a.past !== b.past
          ? Number(a.past) - Number(b.past)
          : a.past
            ? b.start - a.start
            : a.start - b.start,
      )
      .map(({ event }) => ({
        event,
        when: this.format().event(event),
        color: this.colorOf(event),
      }));
  }

  /** The next time of an event that repeats, or its first one. */
  private nextOf(series: NSchedulerEvent): NSchedulerEvent | undefined {
    const timeZone = this.timeZone();
    const own = this.source
      .events()
      .filter(
        ({ id, occurrenceOf }) =>
          id === series.id || occurrenceOf?.id === series.id,
      );
    const from = (start: NCalendarDate) =>
      occurrencesBetween(
        own,
        { start, end: addDays(start, DAYS_TO_SEARCH) },
        timeZone,
      ).find(({ occurrenceOf }) => occurrenceOf?.id === series.id);
    return from(this.today()) ?? from(spanOf(series, timeZone).startDate);
  }

  /**
   * Offers to undo something that your app did, such as to delete an event. Get
   * the updates with `revertUpdates()`. If the person wants, they come in
   * `(undo)`.
   */
  offerUndo(text: string, updates: NSchedulerUpdates): void {
    this.undoState.set({ text, updates });
  }

  /** @internal */
  dismissUndo(): void {
    this.undoState.set(null);
  }

  /** Undoes the last change, while the scheduler offers it. Returns whether it did. */
  undoLast(): boolean {
    const offer = this.undoState();
    if (!offer || this.editState()) return false;
    this.undoState.set(null);
    this.closePanel();
    this.source.undone(offer.updates);
    this.announce(this.messages.undone);
    return true;
  }

  /** Shows a date. */
  goTo(date: NCalendarDate): void {
    this.closePanel();
    this.source.date.set(date);
  }

  /** Shows or hides the panel at the side. */
  toggleSidebar(): void {
    this.sidebarChoice.set(!this.sidebarOpen());
  }

  /** @internal Hides the panel when it covers the view. */
  closeDrawer(): void {
    if (this.widthState() < DRAWER) this.sidebarChoice.set(null);
  }

  /** Shows today. */
  goToToday(): void {
    this.goTo(this.today());
    this.cursor.update((cell) => ({ ...cell, date: this.today() }));
  }

  /** Shows the next days, weeks or month. */
  next(): void {
    this.shift(1);
  }

  /** Shows the previous days, weeks or month. */
  previous(): void {
    this.shift(-1);
  }

  /** Changes the selection, without telling the app that a person chose it. */
  setSelection(selection: readonly NSchedulerRange[]): void {
    this.cancelDraft();
    this.source.selection.set(selection);
  }

  /** @internal */
  activateEvent(event: NSchedulerEvent, element: HTMLElement): void {
    this.hideHover();
    this.source.activated(event, element);
    if (this.opensDetails()) {
      // The list of hidden events closes, so the details open where it was.
      const panel = this.panelState();
      const origin = panel?.kind === 'more' ? panel.origin : element;
      this.openPanel({ kind: 'details', event, origin });
    }
  }

  /** @internal */
  openMore(
    date: NCalendarDate,
    resource: string | null,
    origin: HTMLElement,
  ): void {
    this.openPanel({ kind: 'more', date, resource, origin });
  }

  /**
   * Opens the list with which people choose the resources that they see. With
   * the same button, it closes.
   */
  openResourceFilter(origin: HTMLElement): void {
    if (this.panelState()?.origin === origin) this.closePanel();
    else this.openPanel({ kind: 'resources', origin });
  }

  /** Shows only some resources, or all of them with `null`. */
  setVisibleResources(ids: readonly string[] | null): void {
    this.source.visibleResources.set(ids);
  }

  /** Hides or shows the resources of a group. */
  toggleResource(id: string): void {
    this.source.collapsedResources.update((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );
  }

  /** @internal */
  pickResource(id: string | null): void {
    this.activeResourceState.set(id);
  }

  /** @internal */
  setWidth(width: number): void {
    this.widthState.set(width);
  }

  /** @internal What people can book in this place, if it is not an event. */
  openingOf(event: NSchedulerEvent): NSchedulerOpening | undefined {
    return this.openingsByEvent().get(event);
  }

  /** @internal */
  activateOpening(opening: NSchedulerOpening, element: HTMLElement): void {
    this.closePanel();
    this.source.opened(opening, element);
  }

  /** @internal How many events there are, without what people can book. */
  countEvents(spans: readonly NSchedulerSpan[]): number {
    return spans.filter(({ event }) => !this.openingOf(event)).length;
  }

  /** Events at the same time as another one, in the same resource. */
  conflictsOf(event: NSchedulerEvent): readonly NSchedulerEvent[] {
    return this.conflicts().get(event.id) ?? [];
  }

  /** Says when an event repeats. It is empty when it does not. */
  describeRecurrence(event: NSchedulerEvent): string {
    const { recurrence, occurrenceOf } = event;
    if (!recurrence) return '';
    const timeZone = recurrence.timeZone ?? this.timeZone();
    return describeRecurrence(
      recurrence,
      occurrenceOf?.date ?? spanOf(event, timeZone).startDate,
      {
        messages: this.messages.recurrence,
        locale: this.source.locale(),
        timeZone,
        calendar: this.source.calendar(),
        numberingSystem: this.source.numberingSystem(),
      },
    );
  }

  /** Shows only some categories, or all of them with `null`. */
  setVisibleCategories(ids: readonly string[] | null): void {
    this.source.visibleCategories.set(ids);
  }

  /** Hides or shows the events of a category. */
  toggleCategory(id: string): void {
    const all = this.categories().map((category) => category.id);
    const shown = this.visibleCategories() ?? all;
    const ids = all.filter((other) => shown.includes(other) !== (other === id));
    this.setVisibleCategories(ids.length === all.length ? null : ids);
  }

  /** Whether people see the events of a category. */
  isCategoryVisible(id: string): boolean {
    return this.visibleCategories()?.includes(id) ?? true;
  }

  /** An event without a known category has no switch, so it is always there. */
  private hasVisibleCategory({ categoryIds = [] }: NSchedulerEvent): boolean {
    if (!this.visibleCategories()) return true;
    const known = categoryIds.filter((id) => this.categoryById().has(id));
    return known.length === 0 || known.some((id) => this.isCategoryVisible(id));
  }

  /** @internal Names of the categories of an event. */
  categoryNames({ categoryIds = [] }: NSchedulerEvent): string {
    const byId = this.categoryById();
    return categoryIds.flatMap((id) => byId.get(id)?.title ?? []).join(', ');
  }

  /** Prints the scheduler alone, with everything that its view has. */
  print(options?: NSchedulerPrintOptions): void {
    this.source.print(options);
  }

  /** @internal */
  setPrinting(printing: boolean): void {
    this.closePanel();
    this.hideHover();
    this.printingState.set(printing);
  }

  // ── Selected events, actions and details over the mouse ──

  /** Whether an event is selected. */
  isEventSelected(event: NSchedulerEvent): boolean {
    return this.selectedIds().has(event.id);
  }

  /** Selects an event, or removes it from the selection. */
  toggleEvent({ id }: NSchedulerEvent): void {
    this.selectEvents(
      this.selectedIds().has(id)
        ? this.source.selectedEvents().filter((other) => other !== id)
        : [...this.source.selectedEvents(), id],
    );
  }

  /** Selects every event of the days that the view shows. */
  selectAllEvents(): void {
    this.selectEvents([
      ...new Set([
        ...this.source.selectedEvents(),
        ...this.visibleEvents().map(({ id }) => id),
      ]),
    ]);
  }

  /** Leaves no event selected. Returns whether there was one. */
  clearSelectedEvents(): boolean {
    if (this.source.selectedEvents().length === 0) return false;
    this.selectEvents([]);
    return true;
  }

  private selectEvents(ids: readonly string[]): void {
    this.source.selectedEvents.set(ids);
    this.announce(this.messages.eventsSelected(this.selectedEvents().length));
  }

  /** @internal What people can do with an event, or with all the selected ones. */
  itemsFor(
    event: NSchedulerEvent,
    options: { resource: string | null; withSelected: boolean },
  ): NSchedulerItem[] {
    const many =
      options.withSelected &&
      this.isEventSelected(event) &&
      this.selectedEvents().length > 1;
    const item = (
      id: string,
      title: string,
      shortcut: string,
      run: NSchedulerItem['run'],
    ) => ({ id, title, shortcut, run, danger: false });
    return [
      ...(!many && this.canRename(event)
        ? [
            item('rename', this.messages.rename, 'F2', (origin) =>
              this.openRename(event, options.resource, origin),
            ),
          ]
        : []),
      ...(this.selectsEvents()
        ? many
          ? [
              item('clear', this.messages.clearSelectedEvents, '', () =>
                this.clearSelectedEvents(),
              ),
            ]
          : [
              item(
                'select',
                this.isEventSelected(event)
                  ? this.messages.deselectEvent
                  : this.messages.selectEvent,
                'X',
                () => this.toggleEvent(event),
              ),
            ]
        : []),
      ...this.actionItems(many ? this.selectedEvents() : [event]),
    ];
  }

  /** @internal The actions of the app for some events. */
  actionItems(events: readonly NSchedulerEvent[]): NSchedulerItem[] {
    return this.source
      .eventActions()
      .filter(({ enabled }) => enabled?.(events) ?? true)
      .map(({ id, title, danger = false, shortcut = '' }) => ({
        id: `action ${id}`,
        title,
        danger,
        shortcut: shortcut.length === 1 ? shortcut.toUpperCase() : shortcut,
        run: (origin) => this.source.acted(id, events, origin),
      }));
  }

  /** @internal A button of the toolbar opens its menu, or closes it. */
  toggleMenu(
    origin: HTMLElement,
    title: string,
    items: readonly NSchedulerItem[],
  ): void {
    if (this.panelState()?.origin === origin) this.closePanel();
    else this.openPanel({ kind: 'menu', title, items, origin, at: null });
  }

  /** @internal Opens the menu of an event. Returns whether it has something. */
  openEventMenu(
    event: NSchedulerEvent,
    options: {
      resource: string | null;
      origin: HTMLElement;
      at: { x: number; y: number } | null;
    },
  ): boolean {
    const items = this.itemsFor(event, { ...options, withSelected: true });
    if (items.length === 0 || this.edit()) return false;
    // The list of hidden events closes, so the menu opens where it was.
    const panel = this.panelState();
    const origin = panel?.kind === 'more' ? panel.origin : options.origin;
    this.hideHover();
    this.openPanel({
      kind: 'menu',
      title: this.messages.actionsOf(event.title),
      items,
      origin,
      at: options.at,
    });
    return true;
  }

  /** @internal Opens the menu of a cell, or of the selected time around it. */
  openRangeMenu(
    cell: NSchedulerCell,
    options: { origin: HTMLElement; at: { x: number; y: number } | null },
  ): boolean {
    if (!this.hasRangeActions() || this.isDisabled(cell) || this.edit()) {
      return false;
    }
    this.cancelDraft();
    const index = this.selectedCells().findIndex((range) =>
      this.covers(range, cell),
    );
    const range = this.selection()[index] ?? this.rangeBetween(cell, cell);
    const items = this.source
      .rangeActions()
      .filter(({ enabled }) => enabled?.(range) ?? true)
      .map(({ id, title, danger = false }) => ({
        id,
        title,
        danger,
        shortcut: '',
        run: (origin: HTMLElement) =>
          this.source.rangeActed(id, range, origin, ''),
      }));
    if (items.length === 0) return false;
    // People see what the menu is for.
    if (index === -1 && this.selectionMode() !== 'none') {
      this.source.selection.set([range]);
    }
    this.openPanel({
      kind: 'menu',
      title: this.messages.actionsOf(this.format().range(range)),
      items,
      ...options,
    });
    return true;
  }

  /** @internal Does something of a menu. The focus goes back first. */
  runItem(item: NSchedulerItem, origin: HTMLElement): void {
    origin.focus({ preventScroll: true });
    this.closePanel();
    item.run(origin);
  }

  /** @internal */
  canRename(event: NSchedulerEvent): boolean {
    return (
      this.source.renamable() &&
      event.editable !== false &&
      !this.openingOf(event)
    );
  }

  /** @internal Lets people write another title over the event. */
  openRename(
    event: NSchedulerEvent,
    resource: string | null,
    origin: HTMLElement,
  ): void {
    this.hideHover();
    this.openPanel({ kind: 'rename', event, resource, origin });
  }

  /** @internal Saves the title. It can ask which events of the series change. */
  rename(title: string): void {
    const panel = this.panelState();
    if (panel?.kind !== 'rename') return;
    const { event, origin } = panel;
    this.panelState.set(null);
    const text = title.trim();
    if (!text || text === event.title) return;
    const resource = this.grouped() ? panel.resource : null;
    this.editState.set({
      event,
      others: [],
      next: { ...event, title: text },
      reason: 'rename',
      from: resource,
      resource,
      waiting: false,
    });
    if (!this.finishEdit()) this.editState.set(null);
    this.askScope(origin);
  }

  /** @internal The mouse goes over an event. */
  showHover(event: NSchedulerEvent, origin: HTMLElement): void {
    if (!this.source.hoverDetails()) return;
    clearTimeout(this.hoverTimer);
    const wait = this.hoverState() ? HOVER_OUT : HOVER_IN;
    this.zone.runOutsideAngular(() => {
      this.hoverTimer = setTimeout(() => {
        if (!this.panelState() && !this.editState() && origin.isConnected) {
          this.hoverState.set({ event, origin });
        }
      }, wait);
    });
  }

  /** @internal The mouse goes over the details, so they stay. */
  keepHover(): void {
    clearTimeout(this.hoverTimer);
  }

  /** @internal The mouse leaves the event or its details. */
  leaveHover(): void {
    clearTimeout(this.hoverTimer);
    if (!this.hoverState()) return;
    this.zone.runOutsideAngular(() => {
      this.hoverTimer = setTimeout(() => this.hoverState.set(null), HOVER_OUT);
    });
  }

  /** @internal */
  hideHover(): void {
    clearTimeout(this.hoverTimer);
    this.hoverState.set(null);
  }

  /** Finds an event by its id, also one that repeats and is not in the view. */
  private eventById(id: string): NSchedulerEvent | undefined {
    const found =
      this.spanById(id)?.event ??
      this.source.events().find((event) => event.id === id);
    if (found) return found;
    const split = id.lastIndexOf('@');
    const date = id.slice(split + 1);
    if (split === -1 || !isCalendarDate(date)) return undefined;
    return occurrencesBetween(
      this.source.events().filter((event) => event.id === id.slice(0, split)),
      { start: addDays(date, -1), end: addDays(date, 2) },
      this.timeZone(),
    ).find((event) => event.id === id);
  }

  /**
   * @internal Color of an event, which can be the one of its category or the
   * one of its resource.
   */
  colorOf({
    color,
    resourceIds = [],
    categoryIds = [],
  }: NSchedulerEvent): NSchedulerColor | undefined {
    if (color) return color;
    const categories = this.categoryById();
    const resources = this.resourceById();
    return [
      ...categoryIds.map((id) => categories.get(id)?.color),
      ...resourceIds.map((id) => resources.get(id)?.color),
    ].find(Boolean);
  }

  /** @internal Names of the resources of an event, such as `Room 2, Ana`. */
  resourceNames({ resourceIds = [] }: NSchedulerEvent): string {
    const byId = this.resourceById();
    return resourceIds.flatMap((id) => byId.get(id)?.title ?? []).join(', ');
  }

  /** @internal Name of a place of the view. It is empty when there are no resources. */
  resourceTitle(id: string | null): string {
    if (!this.grouped()) return '';
    return id === null
      ? this.messages.noResource
      : (this.resourceById().get(id)?.title ?? '');
  }

  /** @internal The columns for some days: one per day, or per day and resource. */
  columnsFor(days: readonly NCalendarDate[]): NSchedulerColumn[] {
    const column = (date: NCalendarDate, resource: string | null) => ({
      key: `${date} ${resource ?? ''}`,
      date,
      resource,
    });
    if (!this.grouped()) return days.map((date) => column(date, null));
    const rows = this.shownColumnRows();
    return this.source.groupBy() === 'date'
      ? days.flatMap((date) => rows.map(({ id }) => column(date, id)))
      : rows.flatMap(({ id }) => days.map((date) => column(date, id)));
  }

  /** @internal Events of a resource, or all of them when there are no resources. */
  spansIn(resource: string | null): readonly NSchedulerSpan[] {
    return this.grouped()
      ? (this.spansByRow().get(resource) ?? [])
      : this.visibleSpans();
  }

  /**
   * The focus goes back to the button that opened the panel. Safari does not
   * give it to a button that the mouse presses.
   */
  private openPanel(panel: NSchedulerPanel): void {
    panel.origin.focus({ preventScroll: true });
    this.panelState.set(panel);
  }

  /** Closes the details of an event or the list of hidden events. */
  closePanel(): void {
    const kind = this.panelState()?.kind;
    this.panelState.set(null);
    if (kind === 'scope') this.cancelEdit();
    // Without an event, its time has no reason to stay selected.
    if (kind === 'create') this.source.selection.set([]);
  }

  /** @internal */
  spansOn(date: NCalendarDate, resource: string | null): NSchedulerSpan[] {
    return this.spansIn(resource).filter((span) => coversDay(span, date));
  }

  /** @internal Whether a slot is out of the business hours. */
  isClosed({ date, minutes, resource }: NSchedulerCell): boolean {
    const hours = (this.hoursOfResources().get(resource) ??
      this.hoursByWeekday())?.[weekdayOf(date)];
    if (!hours) return false;
    return minutes === null
      ? hours.length === 0
      : !hours.some(({ start, end }) => minutes >= start && minutes < end);
  }

  /** @internal Blocked time of a resource, in the days that the view shows. */
  blocksIn(resource: string | null): readonly NSchedulerSpan[] {
    return this.blocked().inResource(resource);
  }

  /** @internal Whether all the time of a cell is blocked. */
  isBlockedCell({ date, minutes, resource }: NSchedulerCell): boolean {
    const from = minutes ?? 0;
    const to =
      minutes === null ? 1440 : Math.min(1440, minutes + this.slotMinutes());
    return this.blocked()
      .minutes(date, resource)
      .some(({ start, end }) => start <= from && end >= to);
  }

  /** @internal Why a cell is blocked, for screen readers. It can be empty. */
  blockedLabel(cell: NSchedulerCell): string {
    return this.isBlockedCell(cell)
      ? [this.messages.blocked, this.blockTitle(cell)]
          .filter(Boolean)
          .join(', ')
      : '';
  }

  /** @internal Reasons for which a cell is blocked. */
  blockTitle(cell: NSchedulerCell): string {
    const from = cell.minutes ?? 0;
    const titles = this.blocksIn(cell.resource)
      .filter(
        (span) =>
          coversDay(span, cell.date) &&
          (span.startDate < cell.date || span.startMinutes <= from) &&
          (span.lastDate > cell.date || span.endMinutes > from),
      )
      .map(({ event }) => event.title);
    return [...new Set(titles)].filter(Boolean).join(', ');
  }

  /** @internal */
  isSelected(cell: NSchedulerCell): boolean {
    return this.selectedCells().some((range) => this.covers(range, cell));
  }

  private covers(
    range: {
      allDay: boolean;
      resource: string | null;
      start: string;
      end: string;
    },
    { date, minutes, resource }: NSchedulerCell,
  ): boolean {
    const { allDay, start, end } = range;
    if (this.grouped() && range.resource !== resource) return false;
    // A timeline has no other place for whole days.
    if (minutes === null || (allDay && this.layout() === 'timeline')) {
      return allDay && date >= start && date < end;
    }
    const key = clockKey({ date, minutes });
    return !allDay && key >= start && key < end;
  }

  /** @internal Moves the keyboard to a cell, also to one out of the view. */
  focusCell(cell: NSchedulerCell): void {
    if (!this.range().days.includes(cell.date)) {
      this.source.date.set(cell.date);
    }
    this.cursor.set(cell);
    this.focusRequestState.update((count) => count + 1);
  }

  /** @internal */
  shiftFocus(direction: 1 | -1): void {
    this.cancelDraft();
    const { date, minutes, resource } = this.cursor();
    this.shift(direction);
    const target = shiftDate(this.view(), date, direction, this.rangeOptions());
    const days = this.range().days;
    this.cursor.set({
      date: days.find((day) => day >= target) ?? days.at(-1)!,
      minutes,
      resource,
    });
    this.focusRequestState.update((count) => count + 1);
  }

  /** @internal Starts a selection, or extends the one that is not finished. */
  draftTo(cell: NSchedulerCell, options: { restart: boolean }): void {
    const mode = this.selectionMode();
    if (mode === 'none' || this.isDisabled(cell)) return;
    if (options.restart || this.anchor === null || mode !== 'range') {
      this.anchor = cell;
    }
    // A selection belongs to one resource.
    if (this.anchor.resource !== cell.resource) {
      cell = { ...cell, resource: this.anchor.resource };
    }
    // A selection has whole days or time, not both.
    if ((this.anchor.minutes === null) !== (cell.minutes === null)) return;
    // It stops at the blocked time.
    if (this.isBlockedBetween(this.anchor, cell)) return;
    this.draftState.set(this.rangeFrom(this.anchor, cell));
  }

  /** @internal Extends the selection from the keyboard. */
  extendTo(cell: NSchedulerCell): void {
    if (this.anchor === null) this.draftTo(this.cursor(), { restart: true });
    this.draftTo(cell, { restart: false });
    const draft = this.draftState();
    if (draft) this.announceRange(draft);
  }

  /** @internal Returns the next (1) or previous (-1) day that the view can show. */
  neighborDay(date: NCalendarDate, step: 1 | -1): NCalendarDate {
    const shown = this.source.weekdays();
    let day = addDays(date, step);
    while (shown.length > 0 && !shown.includes(weekdayOf(day))) {
      day = addDays(day, step);
    }
    return day;
  }

  /** @internal Returns the cell at the next (1) or previous (-1) column. */
  neighborCell(cell: NSchedulerCell, step: 1 | -1): NSchedulerCell {
    let days = this.range().days;
    if (this.layout() === 'weeks' || this.layout() === 'months') {
      const weeks = weeksOf(this.range(), this.firstDayOfWeek());
      days = weeks.find((week) => week.includes(cell.date)) ?? [];
    }
    const columns = this.columnsFor(days);
    const index = columns.findIndex(
      ({ date, resource }) => date === cell.date && resource === cell.resource,
    );
    if (index === -1) {
      return { ...cell, date: this.neighborDay(cell.date, step) };
    }
    const next = columns[index + step];
    return next
      ? { ...cell, date: next.date, resource: next.resource }
      : {
          ...cell,
          date: this.neighborDay(step === 1 ? days.at(-1)! : days[0]!, step),
          resource: columns.at(step === 1 ? 0 : -1)!.resource,
        };
  }

  /** @internal Returns the cell at the next (1) or previous (-1) slot of a timeline. */
  neighborSlot(cell: NSchedulerCell, step: 1 | -1): NSchedulerCell {
    const slots = this.slots();
    const next =
      cell.minutes === null
        ? undefined
        : slots[slots.indexOf(cell.minutes) + step];
    return next !== undefined
      ? { ...cell, minutes: next }
      : {
          ...cell,
          date: this.neighborDay(cell.date, step),
          minutes:
            cell.minutes === null ? null : slots.at(step === 1 ? 0 : -1)!,
        };
  }

  /** @internal Returns the next (1) or previous (-1) resource of a timeline. */
  neighborResource(
    resource: string | null,
    step: 1 | -1,
    options: { assignable: boolean },
  ): NSchedulerResourceRow | undefined {
    const rows = this.resourceRows();
    let index = rows.findIndex(({ id }) => id === resource) + step;
    while (options.assignable && rows[index] && !rows[index]!.assignable) {
      index += step;
    }
    return rows[index];
  }

  /** @internal Whether people cannot use a cell: it is blocked, out of `min` and `max`, or its resource takes no events. */
  isDisabled(cell: NSchedulerCell): boolean {
    const { date, resource } = cell;
    const [min, max] = [this.source.min(), this.source.max()];
    return (
      Boolean((min && date < min) || (max && date > max)) ||
      !this.isAssignable(resource) ||
      this.isBlockedCell(cell)
    );
  }

  /** @internal Whether the keyboard is on a cell. */
  isCursor({ date, minutes, resource }: NSchedulerCell): boolean {
    const cursor = this.cursor();
    return (
      cursor.date === date &&
      cursor.minutes === minutes &&
      cursor.resource === resource
    );
  }

  /** @internal */
  canEdit(event: NSchedulerEvent, reason: 'move' | 'resize'): boolean {
    const editable = event.editable ?? this.source.editable();
    return editable === true || editable === reason;
  }

  /** @internal Finds an event with its days. */
  spanById(id: string | undefined): NSchedulerSpan | undefined {
    return this.spans().find(({ event }) => event.id === id);
  }

  /** @internal Starts to move or resize an event. */
  startEdit(
    event: NSchedulerEvent,
    reason: 'move' | 'resize',
    options: {
      announce: boolean;
      resource: string | null;
      /** A finger needs the element that it touched, so its panel only hides. */
      keepPanel?: boolean;
    },
  ): void {
    this.cancelDraft();
    if (!options.keepPanel) this.closePanel();
    this.hideHover();
    const from = this.grouped() ? options.resource : null;
    const others =
      reason === 'move' && this.isEventSelected(event)
        ? this.selectedEvents().filter(
            (other) => other.id !== event.id && this.canEdit(other, 'move'),
          )
        : [];
    this.editState.set({
      event,
      others,
      next: event,
      reason,
      from,
      resource: from,
      waiting: false,
    });
    if (options.announce) {
      this.announce(
        reason === 'move'
          ? this.messages.moving(this.nameOf([event, ...others]))
          : this.messages.resizing(event.title),
      );
    }
  }

  /** @internal Shows the event in another place. */
  updateEdit(
    moved: NSchedulerEvent,
    options: { announce: boolean; resource: string | null },
  ): void {
    const edit = this.editState();
    if (!edit || edit.waiting) return;
    const { resource } = options;
    if (sameTime(edit.next, moved) && edit.resource === resource) return;
    // `moved` comes from the original event, with its first resources.
    const next = reassignEvent(
      { ...moved, resourceIds: edit.event.resourceIds },
      edit.from,
      resource,
    );
    this.editState.set({ ...edit, next, resource });
    if (options.announce) {
      const when = this.place(next, resource);
      this.announce(
        this.preview()!.allowed
          ? when
          : `${when}. ${this.messages.changeNotAllowed}`,
      );
    }
  }

  /**
   * @internal Stops when the app removes the event or changes its time, so an
   * old time does not replace a new one. Returns whether it stopped.
   */
  checkEdit(): boolean {
    const edit = this.editState();
    if (!edit) return false;
    const same = [edit.event, ...edit.others].every((event) => {
      const current = this.currentOf(event);
      return current && samePlace(current, event);
    });
    if (same) return false;
    this.cancelEdit();
    return true;
  }

  /**
   * @internal Tells the app about the change. Returns whether it was possible.
   * When `edit().waiting` is true, the person has to say which events change.
   */
  finishEdit(): boolean {
    const preview = this.preview();
    if (!preview) return false;
    const { event, next, allowed } = preview;
    if (!allowed) {
      this.announce(this.messages.changeNotAllowed);
      return false;
    }
    if (samePlace(event, next) && event.title === next.title) {
      this.editState.set(null);
      this.announce(this.messages.changeCanceled);
      return true;
    }
    // Of several events, each one changes alone.
    const scope =
      isOccurrence(event) && preview.others.length === 0
        ? this.source.recurrenceScope()
        : 'one';
    if (scope === 'ask') {
      this.editState.update((edit) => edit && { ...edit, waiting: true });
    } else {
      this.saveEdit(scope);
    }
    return true;
  }

  /** @internal Opens the question of which events change. */
  askScope(origin: HTMLElement): void {
    if (this.editState()?.waiting) {
      this.panelState.set({ kind: 'scope', origin });
    }
  }

  /** @internal The answer of the person. */
  chooseScope(scope: NSchedulerScope): void {
    this.panelState.set(null);
    this.saveEdit(scope);
    this.focusCell(this.cursor());
  }

  private saveEdit(scope: NSchedulerScope): void {
    const preview = this.preview();
    if (!preview) return;
    const { event, reason, span, resource, others } = preview;
    const companions = this.companions();
    const current = this.currentOf(event) ?? event;
    // The app can change other data, such as the title, in the meantime.
    const next =
      current === event
        ? preview.next
        : ({
            ...current,
            title: reason === 'rename' ? preview.next.title : current.title,
            allDay: preview.next.allDay,
            start: preview.next.start,
            end: preview.next.end,
            resourceIds: preview.next.resourceIds,
          } as NSchedulerEvent);
    this.editState.set(null);
    this.moveCursorTo(span, resource);
    const text = this.messages.changed(
      others.length === 0 ? next.title : this.nameOf([next, ...others]),
      this.place(next, resource),
    );
    this.announce(text);
    const changes = [
      { event: next, previous: current },
      ...companions.map((companion) => ({
        event: companion.next,
        previous: companion.event,
      })),
    ];
    const events = this.source.events();
    const updates = changes
      .map((change) =>
        changeEvent(
          events,
          { previous: change.previous, next: change.event, scope },
          this.timeZone(),
        ),
      )
      .reduce((all, { save, remove }) => ({
        save: [...all.save, ...save],
        remove: [...all.remove, ...remove],
      }));
    if (this.source.undoable()) {
      this.offerUndo(text, revertUpdates(events, updates));
    }
    this.source.changed({
      event: next,
      previous: current,
      reason,
      scope,
      changes,
      updates,
    });
  }

  /** Leaves the event that a person is moving or resizing as it was. */
  cancelEdit(): void {
    if (!this.editState()) return;
    this.editState.set(null);
    if (this.panelState()?.kind === 'scope') this.panelState.set(null);
    this.announce(this.messages.changeCanceled);
  }

  /** @internal Shows a day that the view may not have. */
  reveal(date: NCalendarDate): void {
    if (!this.range().days.includes(date)) this.source.date.set(date);
  }

  /** @internal Selects what is being chosen, or only this cell. */
  commit(cell: NSchedulerCell, origin: HTMLElement): void {
    const mode = this.selectionMode();
    if (mode === 'none') return;
    if (this.draftState() === null && this.isDisabled(cell)) return;
    const range = this.draftState() ?? this.rangeFrom(cell, cell);
    this.draftState.set(null);
    this.anchor = null;
    if (mode === 'multiple') {
      const current = this.selection();
      const others = current.filter((other) => !sameRange(other, range));
      if (others.length < current.length) {
        this.source.selection.set(others);
        this.announce(this.messages.selectionCleared);
        return;
      }
      this.source.selection.set([...current, range]);
    } else {
      this.source.selection.set([range]);
    }
    this.announceRange(range);
    this.source.selected(range);
    if (this.source.quickCreate() && mode !== 'multiple') {
      // The click that ends the selection would close it.
      setTimeout(() => {
        this.source.selection.set([range]);
        this.openPanel({ kind: 'create', range, origin });
      });
    }
  }

  /** @internal Whether the agenda shows the days without events. */
  readonly showsEmptyDays = computed(() => this.source.agendaEmptyDays());

  /** @internal Whether people can create an event from a day of a list. */
  createsOn(date: NCalendarDate): boolean {
    const mode = this.selectionMode();
    return (
      this.source.quickCreate() &&
      (mode === 'single' || mode === 'range') &&
      !this.isDisabled({ date, minutes: null, resource: null })
    );
  }

  /** @internal Opens the panel to create an event that lasts a day. */
  createOn(date: NCalendarDate, origin: HTMLElement): void {
    this.cancelDraft();
    this.commit({ date, minutes: null, resource: null }, origin);
  }

  /** @internal What the template of a cell receives. */
  contextOf({
    date,
    minutes,
    resource,
  }: NSchedulerCell): NSchedulerCellContext {
    const cell = { date, minutes, resource };
    return {
      $implicit: date,
      view: this.view(),
      minutes,
      resource,
      today: date === this.today(),
      closed: this.isClosed(cell),
      disabled: this.isDisabled(cell),
    };
  }

  /** @internal What the app can do with the new event, such as more options. */
  createActions(range: NSchedulerRange) {
    return this.source
      .rangeActions()
      .filter(({ enabled }) => enabled?.(range) ?? true);
  }

  /** @internal Tells the app about the event that a person wrote. */
  create(title: string, categoryId: string | null): void {
    const panel = this.panelState();
    if (panel?.kind !== 'create') return;
    const { range, origin } = panel;
    origin.focus({ preventScroll: true });
    this.closePanel();
    const event: NSchedulerEvent = {
      id: newId(),
      title: title.trim() || this.messages.untitled,
      ...(categoryId === null ? {} : { categoryIds: [categoryId] }),
      ...range,
    };
    const text = this.messages.changed(event.title, this.format().range(range));
    this.announce(text);
    if (this.source.undoable()) {
      this.offerUndo(text, { save: [], remove: [event.id] });
    }
    this.source.created(event);
    // The button of the day goes away when the day has an event.
    if (this.layout() === 'list') this.eventRequestState.set({ id: event.id });
  }

  /** @internal Leaves the new event to the app, with the title so far. */
  createWith(action: string, title: string): void {
    const panel = this.panelState();
    if (panel?.kind !== 'create') return;
    const { range, origin } = panel;
    origin.focus({ preventScroll: true });
    this.closePanel();
    this.source.rangeActed(action, range, origin, title.trim());
  }

  /** @internal */
  cancelDraft(): void {
    this.draftState.set(null);
    this.anchor = null;
  }

  /** @internal Returns whether there was something to clear. */
  clearSelection(): boolean {
    const found = this.draftState() !== null || this.selection().length > 0;
    this.cancelDraft();
    if (found) {
      this.source.selection.set([]);
      this.announce(this.messages.selectionCleared);
    }
    return found;
  }

  private isAllowed({
    event,
    next,
    reason,
    resource,
  }: Pick<NSchedulerEdit, 'event' | 'next' | 'reason' | 'resource'>): boolean {
    const canChange = () =>
      this.source.canChange()?.({ event: next, previous: event, reason }) ??
      true;
    if (samePlace(event, next)) {
      return event.title === next.title || canChange();
    }
    const timeZone = this.timeZone();
    const allowOverlap = this.source.allowOverlap();
    const { startDate, lastDate } = spanOf(next, timeZone);
    const days = { start: startDate, end: addDays(lastDate, 1) };
    return (
      (sameResources(event, next) || this.isAssignable(resource)) &&
      fitsLimits(
        next,
        // The events that move together keep their distance.
        allowOverlap
          ? []
          : expandEvents(this.source.events(), days, timeZone).filter(
              ({ id }) => !this.movingIds().has(id),
            ),
        { min: this.source.min(), max: this.source.max(), allowOverlap },
        timeZone,
      ) &&
      !isBlocked(next, this.blocksOfEvent(next, days), timeZone) &&
      canChange()
    );
  }

  private blocksOfEvent(
    { resourceIds = [] }: NSchedulerEvent,
    days: { start: NCalendarDate; end: NCalendarDate },
  ): readonly NSchedulerEvent[] {
    const lineage = resourceIds.flatMap((id) => this.lineage(id));
    const blocks = this.source
      .blocks()
      .map(blockEvent)
      .filter((block) => affects(block, lineage));
    return expandEvents(blocks, days, this.timeZone());
  }

  /** Whether there is a blocked cell from one cell to another. */
  private isBlockedBetween(a: NSchedulerCell, b: NSchedulerCell): boolean {
    if (this.source.blocks().length === 0) return false;
    const key = ({ date, minutes }: NSchedulerCell) =>
      clockKey({ date, minutes: minutes ?? 0 });
    const [from, to] = key(a) <= key(b) ? [a, b] : [b, a];
    const slots = a.minutes === null ? [null] : this.slots();
    return this.range()
      .days.filter((date) => date >= from.date && date <= to.date)
      .some((date) =>
        slots.some((minutes) => {
          const cell = { date, minutes, resource: a.resource };
          return (
            key(cell) >= key(from) &&
            key(cell) <= key(to) &&
            this.isBlockedCell(cell)
          );
        }),
      );
  }

  /** A resource and the groups that it is in. */
  private lineage(id: string | null): string[] {
    const byId = this.resourceById();
    const found: string[] = [];
    let resource = id === null ? undefined : byId.get(id);
    while (resource && !found.includes(resource.id)) {
      found.push(resource.id);
      resource = byId.get(resource.parentId ?? '');
    }
    return found;
  }

  /** The event as the app has it now, also when the view shows other days. */
  private currentOf(event: NSchedulerEvent): NSchedulerEvent | undefined {
    const found = this.spanById(event.id)?.event;
    if (found || !isOccurrence(event)) return found;
    const timeZone = this.timeZone();
    const { startDate } = spanOf(event, timeZone);
    return occurrencesBetween(
      this.source.events(),
      { start: startDate, end: addDays(startDate, 1) },
      timeZone,
    ).find(({ id }) => id === event.id);
  }

  /** The keyboard goes with the event, so Tab finds it in its new place. */
  private moveCursorTo(
    { startDate, lastDate, startMinutes, wholeDays }: NSchedulerSpan,
    resource: string | null,
  ): void {
    const date = this.range().days.find(
      (day) => day >= startDate && day <= lastDate,
    );
    if (!date) return;
    const slots = this.slots();
    const timeline = this.layout() === 'timeline';
    this.cursor.set({
      date,
      resource,
      minutes:
        this.hasHours() && (timeline || !wholeDays)
          ? (slots.filter((slot) => slot <= startMinutes).at(-1) ?? slots[0]!)
          : null,
    });
  }

  private isAssignable(resource: string | null): boolean {
    return !this.grouped() || this.assignableRows().has(resource);
  }

  /** When an event happens, and its resource if the view shows it. */
  private place(event: NSchedulerEvent, resource: string | null): string {
    return [this.format().event(event), this.resourceTitle(resource)]
      .filter(Boolean)
      .join(', ');
  }

  /** The title of an event, or how many there are. */
  private nameOf(events: readonly NSchedulerEvent[]): string {
    return events.length === 1
      ? events[0]!.title
      : this.messages.eventCount(events.length);
  }

  private announceRange(range: NSchedulerRange): void {
    const name = this.resourceTitle(range.resourceIds?.[0] ?? null);
    const when = this.format().range(range);
    this.announce(this.messages.selected(name ? `${when}, ${name}` : when));
  }

  private slotsOf(step: number): number[] {
    const { start, end } = this.source.timeRange();
    const first = minutesOf(start);
    const count = Math.max(1, Math.ceil((minutesOf(end) - first) / step));
    return Array.from({ length: count }, (_, index) => first + index * step);
  }

  private announce(text: string): void {
    this.announcementState.set(text);
  }

  private shift(direction: 1 | -1): void {
    this.goTo(
      shiftDate(this.view(), this.date(), direction, this.rangeOptions()),
    );
  }

  /** @internal */
  firstSlotToShow(): number {
    const slots = this.slots();
    return slots.find((slot) => slot >= this.scrollMinutes()) ?? slots[0]!;
  }

  /** The time from a cell to another. A new event in only one lasts more. */
  private rangeFrom(a: NSchedulerCell, b: NSchedulerCell): NSchedulerRange {
    const slot = this.slotMinutes();
    const duration = this.source.createDuration();
    const alone = a.date === b.date && a.minutes === b.minutes;
    if (
      !this.source.quickCreate() ||
      !alone ||
      a.minutes === null ||
      duration <= slot
    ) {
      return this.rangeBetween(a, b);
    }
    const end = Math.min(
      a.minutes + duration,
      this.slots().at(-1)! + slot,
      1440,
    );
    const last = { ...a, minutes: Math.max(a.minutes, end - slot) };
    return this.rangeBetween(a, this.isBlockedBetween(a, last) ? a : last);
  }

  private rangeBetween(a: NSchedulerCell, b: NSchedulerCell): NSchedulerRange {
    const forward =
      a.date === b.date
        ? (a.minutes ?? 0) <= (b.minutes ?? 0)
        : daysBetween(a.date, b.date) > 0;
    const [from, to] = forward ? [a, b] : [b, a];
    const place = a.resource === null ? {} : { resourceIds: [a.resource] };
    if (from.minutes === null || to.minutes === null) {
      const end = addDays(to.date, 1);
      return { allDay: true, start: from.date, end, ...place };
    }
    const timeZone = this.timeZone();
    return {
      allDay: false,
      start: fromZonedTime(from.date, from.minutes, timeZone),
      end: fromZonedTime(
        to.date,
        Math.min(1440, to.minutes + this.slotMinutes()),
        timeZone,
      ),
      ...place,
    };
  }
}

/** Reads the state of the scheduler from a component inside it. */
export function injectNScheduler(): NSchedulerStore {
  return inject(NSchedulerStore);
}

/** Blocked time as an event, to repeat it and place it in the days. */
function blockEvent(block: NSchedulerBlock): NSchedulerEvent {
  return { ...block, title: block.title ?? '' } as NSchedulerEvent;
}

/** Whether some blocked time is for a resource, or for everything. */
function affects(
  { resourceIds }: NSchedulerEvent,
  lineage: readonly string[],
): boolean {
  return !resourceIds?.length || resourceIds.some((id) => lineage.includes(id));
}

/** The opening hours of each day of the week, in minutes. */
function hoursByWeekday(hours: readonly NBusinessHours[]) {
  return Array.from({ length: 7 }, (_, weekday) =>
    hours
      .filter(({ days }) => days.includes(weekday as NWeekday))
      .map(({ start, end }) => ({
        start: minutesOf(start),
        end: minutesOf(end),
      })),
  );
}

function browserTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

function clampSlot(minutes: number): number {
  return Math.min(1440, Math.max(5, minutes || 30));
}

function samePlace(a: NSchedulerEvent, b: NSchedulerEvent): boolean {
  return sameTime(a, b) && sameResources(a, b);
}

/** A text that orders days and times by the clock. */
function clockKey({
  date,
  minutes,
}: {
  date: string;
  minutes: number;
}): string {
  return `${date}T${String(Math.floor(minutes)).padStart(4, '0')}`;
}

function sameRange(a: NSchedulerRange, b: NSchedulerRange): boolean {
  return (
    a.allDay === b.allDay &&
    a.resourceIds?.[0] === b.resourceIds?.[0] &&
    a.start.valueOf() === b.start.valueOf() &&
    a.end.valueOf() === b.end.valueOf()
  );
}

/** `crypto.randomUUID()` is not there in a page without HTTPS. */
function newId(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `event-${Date.now().toString(36)}-${random}`;
}
