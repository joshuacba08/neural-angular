import { isCalendarDate } from './calendar-date.js';
import { fromZonedTime } from './time-zone.js';
import type { NSchedulerEvent } from './types.js';

/** Something that could not be read from a file. */
export interface NSchedulerImportProblem {
  /** Which event of the file it is, from 1. It is 0 for the whole file. */
  item: number;
  /** What happens, in English. */
  message: string;
}

/** Events of a file, and what could not be read. */
export interface NSchedulerImport<TData = unknown> {
  events: NSchedulerEvent<TData>[];
  /** Read them before you save the events. It is empty when everything is fine. */
  problems: NSchedulerImportProblem[];
}

const LOCAL = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
const MOMENT = /^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})$/;

/** Reads a moment. Without its offset, it is the time of `timeZone`. */
export function readMoment(text: string, timeZone: string): Date {
  const [, date, hour, minute, second = '0'] = LOCAL.exec(text) ?? [];
  if (
    date &&
    isCalendarDate(date) &&
    Number(hour) < 24 &&
    Number(minute) < 60
  ) {
    const minutes = Number(hour) * 60 + Number(minute) + Number(second) / 60;
    return fromZonedTime(date, minutes, timeZone);
  }
  const moment = new Date(MOMENT.test(text) ? text : NaN);
  if (Number.isNaN(moment.getTime())) {
    throw new RangeError(`"${text}" is not a date with time`);
  }
  return moment;
}

/** Checks that an event ends after it starts. */
export function checkOrder(event: NSchedulerEvent): void {
  if (event.allDay ? event.end <= event.start : event.end < event.start) {
    throw new RangeError('It ends before it starts');
  }
}

/** Returns the text of an error. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
