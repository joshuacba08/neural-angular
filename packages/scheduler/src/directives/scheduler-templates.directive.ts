import { Directive, inject, TemplateRef } from '@angular/core';
import type {
  NCalendarDate,
  NSchedulerCategory,
  NSchedulerEvent,
  NSchedulerRange,
  NSchedulerResource,
  NSchedulerView,
  NWeekday,
} from '@neuralangular/angular-scheduler/core';

/** What a template of an event receives. */
export interface NSchedulerEventContext<TData = unknown> {
  /** The event, as `let-event`. */
  $implicit: NSchedulerEvent<TData>;
  /** View that shows it. */
  view: NSchedulerView;
  /** Its time, such as `9:30 – 11:00 AM`. It is empty for all-day events. */
  time: string;
  /** Whether it started before what this view or row shows. */
  continuesBefore: boolean;
  /** Whether it ends after what this view or row shows. */
  continuesAfter: boolean;
  /** Whether it is one of an event that repeats. */
  repeats: boolean;
  /** Whether it is at the same time as another one. Only with `showConflicts`. */
  conflict: boolean;
  /** Whether people selected it. */
  selected: boolean;
  /** Names of its categories. It is empty when it has none. */
  categories: string;
}

/** What a template of the number or the header of a day receives. */
export interface NSchedulerDayContext {
  /** The day, as `let-date`. */
  $implicit: NCalendarDate;
  /** View that shows it. */
  view: NSchedulerView;
  /** Its number, in the language of the scheduler. */
  label: string;
  /** Whether it is today. */
  today: boolean;
  /** Whether it belongs to another month. */
  outside: boolean;
  /** How many events it has. */
  eventCount: number;
}

/** What a template of a cell receives. */
export interface NSchedulerCellContext {
  /** Its day, as `let-date`. */
  $implicit: NCalendarDate;
  /** View that shows it. */
  view: NSchedulerView;
  /** Minutes from the start of the day, or `null` when it is a whole day. */
  minutes: number | null;
  /** Id of its resource, or `null` when it has none. */
  resource: string | null;
  /** Whether it is today. */
  today: boolean;
  /** Whether it is out of the business hours. */
  closed: boolean;
  /** Whether people cannot use it, because of a block, `min` or `max`. */
  disabled: boolean;
}

/** What a template of a day of the week receives. */
export interface NSchedulerWeekdayContext {
  /** Its number, as `let-weekday`. Sunday is 0. */
  $implicit: NWeekday;
  /** View that shows it. */
  view: NSchedulerView;
  /** Its short name. */
  label: string;
  /** Its whole name. */
  name: string;
}

/** What a template of an hour receives. */
export interface NSchedulerHourContext {
  /** Minutes from the start of the day, as `let-minutes`. */
  $implicit: number;
  /** View that shows it. */
  view: NSchedulerView;
  /** The hour, such as `9 AM`. */
  label: string;
}

/** What a template of the button of the hidden events receives. */
export interface NSchedulerMoreContext {
  /** How many events are hidden, as `let-count`. */
  $implicit: number;
  /** Their day. */
  date: NCalendarDate;
  /** View that shows it. */
  view: NSchedulerView;
  /** What the button says, such as `+3 more`. */
  label: string;
}

/** What a template of a resource receives. */
export interface NSchedulerResourceContext<TData = unknown> {
  /** The resource, as `let-resource`. */
  $implicit: NSchedulerResource<TData>;
  /** View that shows it. */
  view: NSchedulerView;
  /** Whether it has other resources. */
  group: boolean;
  /** Whether its resources are hidden. */
  collapsed: boolean;
  /** How many events it has in this view. */
  eventCount: number;
}

/** What a template of the events of a collapsed group receives. */
export interface NSchedulerSummaryContext<TData = unknown> {
  /** How many events are at the same time, as `let-count`. */
  $implicit: number;
  /** The group. */
  resource: NSchedulerResource<TData> | null;
  /** View that shows it. */
  view: NSchedulerView;
}

/** What a template of the corner of a view receives. */
export interface NSchedulerCornerContext {
  /** View that shows it, as `let-view`. */
  $implicit: NSchedulerView;
  /** What the corner says: the resources, the time zone or the number of the week. */
  label: string;
}

/** What a template of the days without events receives. */
export interface NSchedulerEmptyContext {
  /** The day, as `let-date`. It is `null` when no day has events. */
  $implicit: NCalendarDate | null;
  /** View that shows it. */
  view: NSchedulerView;
  /** What the view says, such as `No events`. */
  label: string;
}

/** What the template to create an event receives. */
export interface NSchedulerCreateContext {
  /** The time that the person chose, as `let-range`. */
  $implicit: NSchedulerRange;
  /** The time in words. */
  when: string;
  /** Categories that the event can have. */
  categories: readonly NSchedulerCategory[];
  /** Emits `eventCreate` and closes the panel. */
  save: (title: string, categoryId?: string) => void;
  /** Closes the panel without an event. */
  close: () => void;
}

/** What the template of the details receives. */
export interface NSchedulerDetailsContext<TData = unknown> {
  /** The event, as `let-event`. */
  $implicit: NSchedulerEvent<TData>;
  /** When it happens. */
  when: string;
  /** Names of its resources. It is empty when it has none. */
  resources: string;
  /** Names of its categories. It is empty when it has none. */
  categories: string;
  /** When it repeats, such as `Every week on Monday`. It is empty when it does not. */
  recurrence: string;
  /** Events at the same time. Only with `showConflicts`. */
  conflicts: readonly NSchedulerEvent<TData>[];
  /** Closes the details. */
  close: () => void;
}

/**
 * Draws the content of each event. Put it in the scheduler for every view, or
 * inside one view for that view only. It goes inside a button, so it cannot
 * have links or other buttons.
 */
@Directive({ selector: 'ng-template[nSchedulerEvent]' })
export class NSchedulerEventTemplate {
  readonly template =
    inject<TemplateRef<NSchedulerEventContext<any>>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerEventTemplate,
    _context: unknown,
  ): _context is NSchedulerEventContext<any> {
    return true;
  }
}

/**
 * Draws something in each cell, behind the events: in a day of the month or of
 * the all-day row, or in a slot of the hours. The mouse goes through it, so it
 * cannot have links or buttons.
 */
@Directive({ selector: 'ng-template[nSchedulerCell]' })
export class NSchedulerCellTemplate {
  readonly template = inject<TemplateRef<NSchedulerCellContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerCellTemplate,
    _context: unknown,
  ): _context is NSchedulerCellContext {
    return true;
  }
}

/** Draws the number of each day of the month and year views. */
@Directive({ selector: 'ng-template[nSchedulerDayNumber]' })
export class NSchedulerDayNumberTemplate {
  readonly template = inject<TemplateRef<NSchedulerDayContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerDayNumberTemplate,
    _context: unknown,
  ): _context is NSchedulerDayContext {
    return true;
  }
}

/** Draws the header of each day of the week, day and agenda views. */
@Directive({ selector: 'ng-template[nSchedulerDayHeader]' })
export class NSchedulerDayHeaderTemplate {
  readonly template = inject<TemplateRef<NSchedulerDayContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerDayHeaderTemplate,
    _context: unknown,
  ): _context is NSchedulerDayContext {
    return true;
  }
}

/** Draws the name of each resource, in its row or over its columns. */
@Directive({ selector: 'ng-template[nSchedulerResource]' })
export class NSchedulerResourceTemplate {
  readonly template =
    inject<TemplateRef<NSchedulerResourceContext<any>>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerResourceTemplate,
    _context: unknown,
  ): _context is NSchedulerResourceContext<any> {
    return true;
  }
}

/**
 * Draws the body of the details that open from an event, under its title and
 * its date. It can have links and buttons.
 */
@Directive({ selector: 'ng-template[nSchedulerDetails]' })
export class NSchedulerDetailsTemplate {
  readonly template =
    inject<TemplateRef<NSchedulerDetailsContext<any>>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerDetailsTemplate,
    _context: unknown,
  ): _context is NSchedulerDetailsContext<any> {
    return true;
  }
}

/** Draws the days of the week over the month and year views. */
@Directive({ selector: 'ng-template[nSchedulerWeekday]' })
export class NSchedulerWeekdayTemplate {
  readonly template =
    inject<TemplateRef<NSchedulerWeekdayContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerWeekdayTemplate,
    _context: unknown,
  ): _context is NSchedulerWeekdayContext {
    return true;
  }
}

/** Draws the hours of the week, the day and the timelines. */
@Directive({ selector: 'ng-template[nSchedulerHour]' })
export class NSchedulerHourTemplate {
  readonly template = inject<TemplateRef<NSchedulerHourContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerHourTemplate,
    _context: unknown,
  ): _context is NSchedulerHourContext {
    return true;
  }
}

/** Draws the text of the button that shows the hidden events of a day. */
@Directive({ selector: 'ng-template[nSchedulerMore]' })
export class NSchedulerMoreTemplate {
  readonly template = inject<TemplateRef<NSchedulerMoreContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerMoreTemplate,
    _context: unknown,
  ): _context is NSchedulerMoreContext {
    return true;
  }
}

/** Draws how many events a collapsed group of a timeline has at each time. */
@Directive({ selector: 'ng-template[nSchedulerSummary]' })
export class NSchedulerSummaryTemplate {
  readonly template =
    inject<TemplateRef<NSchedulerSummaryContext<any>>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerSummaryTemplate,
    _context: unknown,
  ): _context is NSchedulerSummaryContext<any> {
    return true;
  }
}

/**
 * Draws the corner over the hours, the numbers of the weeks or the resources.
 */
@Directive({ selector: 'ng-template[nSchedulerCorner]' })
export class NSchedulerCornerTemplate {
  readonly template = inject<TemplateRef<NSchedulerCornerContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerCornerTemplate,
    _context: unknown,
  ): _context is NSchedulerCornerContext {
    return true;
  }
}

/** Draws what the agenda says without events, or in a day without events. */
@Directive({ selector: 'ng-template[nSchedulerEmpty]' })
export class NSchedulerEmptyTemplate {
  readonly template = inject<TemplateRef<NSchedulerEmptyContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerEmptyTemplate,
    _context: unknown,
  ): _context is NSchedulerEmptyContext {
    return true;
  }
}

/**
 * Draws the form of a new event, in the panel that `quickCreate` opens. It takes
 * the place of the title, the categories and the buttons.
 */
@Directive({ selector: 'ng-template[nSchedulerCreate]' })
export class NSchedulerCreateTemplate {
  readonly template = inject<TemplateRef<NSchedulerCreateContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: NSchedulerCreateTemplate,
    _context: unknown,
  ): _context is NSchedulerCreateContext {
    return true;
  }
}
