/** A day of the calendar, without time or time zone: `YYYY-MM-DD`. */
export type NCalendarDate = string;

/** Day of the week, from 0 (Sunday) to 6 (Saturday). */
export type NWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Time of the day in 24 hours: `HH:mm`. `24:00` is the end of the day. */
export type NTimeOfDay = string;

/** The views of the scheduler. */
export type NSchedulerView =
  | 'month'
  | 'week'
  | 'day'
  | 'agenda'
  | 'timeline-day'
  | 'timeline-week'
  | 'timeline-month'
  | 'year'
  | 'timeline-year';

/** Color of an event: a name of the theme, or any CSS color. */
export type NSchedulerColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | (string & {});

/** What people can change in an event: everything, nothing, its place or its duration. */
export type NSchedulerEditable = boolean | 'move' | 'resize';

/** A day of the week, or one of them in the month: the second one, or the last one (-1). */
export type NRecurrenceWeekday =
  | NWeekday
  | { weekday: NWeekday; position: number };

/** When an event repeats. It has the same parts as a rule of iCalendar. */
export interface NSchedulerRecurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  /** 2 for every two days, weeks, months or years. It is 1 by default. */
  interval?: number;
  /** How many times it happens, with the first one. */
  count?: number;
  /** Last day on which it can start, or the last moment. Use it or `count`. */
  until?: NCalendarDate | Date;
  /** Days of the week. By week, it is the one of the event by default. */
  weekdays?: readonly NRecurrenceWeekday[];
  /** Days of the month, from 1. The last one is -1. */
  monthDays?: readonly number[];
  /** Months, from 1 to 12. */
  months?: readonly number[];
  /** Only some of the days that the rule finds in each period, such as the last one (-1). */
  positions?: readonly number[];
  /** First day of the week, to repeat every two weeks. It is Monday by default. */
  weekStart?: NWeekday;
  /**
   * Time zone in which it repeats, so 9:00 is always 9:00 in that place. It is
   * the one of the scheduler by default.
   */
  timeZone?: string;
  /** Days on which it does not happen. */
  except?: readonly NCalendarDate[];
  /** More days on which it happens, also after its end. They do not count in `count`. */
  include?: readonly NCalendarDate[];
}

/** One of the times that an event happens. */
export interface NSchedulerOccurrence {
  /** Id of the event that repeats. */
  id: string;
  /** Day on which its rule puts it, in the time zone of the rule. */
  date: NCalendarDate;
}

/** What every event has. */
export interface NSchedulerEventBase<TData = unknown> {
  /** Identifies the event. It must be unique in the list. */
  id: string;
  /** Name that people see and screen readers read. */
  title: string;
  /** Color of the event. It is `primary` when it is left out. */
  color?: NSchedulerColor;
  /** Ids of its resources, such as a room and a person. */
  resourceIds?: readonly string[];
  /** Ids of its categories, such as the kind of meeting. */
  categoryIds?: readonly string[];
  /** What people can change in this event. Without it, what the scheduler says. */
  editable?: NSchedulerEditable;
  /** When it repeats. Its `start` and `end` are the ones of the first time. */
  recurrence?: NSchedulerRecurrence;
  /**
   * The event that repeats, and the day of this one. Save it with an event that
   * changed alone, so it takes the place of the one of that day.
   */
  occurrenceOf?: NSchedulerOccurrence;
  /** Anything else that your app needs, such as a location or an owner. */
  data?: TData;
}

/** An event that starts and ends at a time. */
export interface NSchedulerTimedEvent<
  TData = unknown,
> extends NSchedulerEventBase<TData> {
  allDay?: false;
  /** When it starts. */
  start: Date;
  /** When it ends. The event does not include this moment. */
  end: Date;
}

/** An event of one or more whole days. Its days are the same in every time zone. */
export interface NSchedulerAllDayEvent<
  TData = unknown,
> extends NSchedulerEventBase<TData> {
  allDay: true;
  /** First day. */
  start: NCalendarDate;
  /** The day after the last one, as in iCalendar. */
  end: NCalendarDate;
}

/** An event of the scheduler. */
export type NSchedulerEvent<TData = unknown> =
  | NSchedulerTimedEvent<TData>
  | NSchedulerAllDayEvent<TData>;

/** Days or time that a person selected. `end` is not included. */
export type NSchedulerRange =
  | {
      allDay: true;
      start: NCalendarDate;
      end: NCalendarDate;
      /** Resource of the cells, when the view shows resources. */
      resourceIds?: readonly string[];
    }
  | { allDay: false; start: Date; end: Date; resourceIds?: readonly string[] };

/** An event as a person wants to leave it: in another place, or with another title. */
export interface NSchedulerEventMove<TData = unknown> {
  /** The event with its new dates, resources or title. */
  event: NSchedulerEvent<TData>;
  /** The event as it was. */
  previous: NSchedulerEvent<TData>;
  /** What the person does. */
  reason: 'move' | 'resize' | 'rename';
}

/** Events that change when a person changes an event that repeats. */
export type NSchedulerScope = 'one' | 'following' | 'all';

/** What to do in your data. Apply it with `applyUpdates()`. */
export interface NSchedulerUpdates<TData = unknown> {
  /** Events to save. Replace the ones with the same id, and add the others. */
  save: readonly NSchedulerEvent<TData>[];
  /** Ids of the events to delete. */
  remove: readonly string[];
}

/** An event that a person moved, or to which they gave another duration or title. */
export interface NSchedulerEventChange<
  TData = unknown,
> extends NSchedulerEventMove<TData> {
  /** Which events change. It is `one` for an event that does not repeat. */
  scope: NSchedulerScope;
  /**
   * Every event that changed. There are several when a person moves the
   * selected ones together, and the first one is `event`.
   */
  changes: readonly {
    event: NSchedulerEvent<TData>;
    previous: NSchedulerEvent<TData>;
  }[];
  /** What to save. For an event that does not repeat, only `event`. */
  updates: NSchedulerUpdates<TData>;
}

/** What people can select: nothing, one cell, several cells, or a range. */
export type NSchedulerSelectionMode = 'none' | 'single' | 'multiple' | 'range';

/** Hours in which the business is open. */
export interface NBusinessHours {
  /** Days of the week with these hours. */
  days: readonly NWeekday[];
  /** When it opens. */
  start: NTimeOfDay;
  /** When it closes. */
  end: NTimeOfDay;
}

/** Something that events use, such as a room, a person or a machine. */
export interface NSchedulerResource<TData = unknown> {
  /** Identifies the resource. The events have it in `resourceIds`. */
  id: string;
  /** Name that people see and screen readers read. */
  title: string;
  /** Color of its events that do not have one. */
  color?: NSchedulerColor;
  /** Id of the resource that has this one inside. */
  parentId?: string;
  /** Whether people can put events in it. Groups do not take events unless you set it. */
  assignable?: boolean;
  /** Hours in which it is open. Without them, the ones of its group or of the scheduler. */
  businessHours?: readonly NBusinessHours[];
  /** Anything else that your app needs, such as a photo or a capacity. */
  data?: TData;
}

/** A kind of event, with its color. People can hide the events of each one. */
export interface NSchedulerCategory {
  /** Identifies the category. The events have it in `categoryIds`. */
  id: string;
  /** Name that people see and screen readers read. */
  title: string;
  /** Color of its events that do not have one. */
  color?: NSchedulerColor;
}

/** Something that people can do with events or with selected time. */
export interface NSchedulerAction<TTarget = unknown> {
  /** Identifies the action. Your app receives it. */
  id: string;
  /** Its text. */
  title: string;
  /** Shows that it is dangerous, such as to delete. */
  danger?: boolean;
  /**
   * Key that does it when the focus is on an event, such as `Delete` or `d`.
   * It has no effect for selected time.
   */
  shortcut?: string;
  /** Decides if people can do it now. Without it, they always can. */
  enabled?: (target: TTarget) => boolean;
}

/** Time in which there cannot be events, such as a lunch break or a holiday. */
export type NSchedulerBlock = {
  /** Identifies it. */
  id: string;
  /** Why it is blocked. People see it. */
  title?: string;
  /** Resources that it blocks, with the ones inside them. Without it, all of them. */
  resourceIds?: readonly string[];
  /** When it repeats. */
  recurrence?: NSchedulerRecurrence;
} & (
  | { allDay?: false; start: Date; end: Date }
  | { allDay: true; start: NCalendarDate; end: NCalendarDate }
);

/** Time that people can book, such as a visit or a class. */
export interface NSchedulerOpening<TData = unknown> {
  /** Identifies it. */
  id: string;
  /** What people can book. Without it, the scheduler says that it is available. */
  title?: string;
  /** When it starts. */
  start: Date;
  /** When it ends. */
  end: Date;
  /** How many people can book it. It is 1 by default. */
  capacity?: number;
  /** How many already did. When it repeats, the number of each day. */
  booked?: number | Readonly<Record<NCalendarDate, number>>;
  /** Color of the opening. It is `success` by default. */
  color?: NSchedulerColor;
  /** Ids of its resources. */
  resourceIds?: readonly string[];
  /** When it repeats. */
  recurrence?: NSchedulerRecurrence;
  /** The opening that repeats, and the day of this one. */
  occurrenceOf?: NSchedulerOccurrence;
  /** Anything else that your app needs. */
  data?: TData;
}

/** How the month, week and day views split into resources. */
export type NSchedulerGroupBy = 'none' | 'resource' | 'date';

/** What the day and week timelines show. */
export interface NSchedulerTimelineOptions {
  /** Days of the day timeline. Without it, `dayCount`. */
  days?: number;
  /**
   * Minutes of each column. Use 1440 for one column per day. Without it,
   * `slotDuration` in the day timeline and 240 in the week one.
   */
  slotDuration?: number;
}

/** Hours that the week and day views show. */
export interface NSchedulerTimeRange {
  /** First hour. */
  start: NTimeOfDay;
  /** Last hour. It is not included. */
  end: NTimeOfDay;
}

/** Days that a view shows. */
export interface NSchedulerVisibleRange {
  /** First day. */
  start: NCalendarDate;
  /** The day after the last one. */
  end: NCalendarDate;
  /** Every day that the view shows, in order. */
  days: readonly NCalendarDate[];
}
