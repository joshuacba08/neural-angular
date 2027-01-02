import type {
  NSchedulerScope,
  NSchedulerView,
} from '@neuralangular/angular-scheduler/core';

import type { NSchedulerRecurrenceMessages } from './recurrence-text.js';

/** Texts of the scheduler and of what it tells screen readers. */
export interface NSchedulerMessages {
  scheduler: string;
  toolbar: string;
  previous: Record<NSchedulerView, string>;
  next: Record<NSchedulerView, string>;
  today: string;
  /** Name of the control that changes the view. */
  viewSelector: string;
  views: Record<NSchedulerView, string>;
  /** Keyboard help that screen readers read on the grid. */
  gridHelp: string;
  /** Keyboard help to move and resize events. It goes after `gridHelp`. */
  editHelp: string;
  /** A person starts to move an event with the keyboard. */
  moving: (title: string) => string;
  /** A person starts to change the duration of an event with the keyboard. */
  resizing: (title: string) => string;
  /** An event has a new time. */
  changed: (title: string, when: string) => string;
  changeCanceled: string;
  changeNotAllowed: string;
  allDay: string;
  /** Header of the column with the numbers of the weeks. */
  weekColumn: string;
  /** Number of a week, such as `W 3`. */
  week: (number: number) => string;
  /** Full name of a week, for screen readers. */
  weekLabel: (number: number) => string;
  /** How many events a day has. It goes after the date. */
  eventCount: (count: number) => string;
  /** Short text for the events that have no place. */
  more: (count: number) => string;
  /** Full text for the events that have no place. */
  moreLabel: (count: number, date: string) => string;
  continuesBefore: string;
  continuesAfter: string;
  selected: (range: string) => string;
  selectionCleared: string;
  noEvents: string;
  /** In the agenda, a day without events. */
  noEventsOfDay: string;
  /** Button of a day without events, to create one. */
  createOn: (day: string) => string;
  close: string;
  timeZone: string;
  /** Header of the resources, and the button to choose them. */
  resources: string;
  /** Place of the events without a resource. */
  noResource: string;
  /** Name of the only row of a timeline without resources. */
  events: string;
  showAllResources: string;
  expand: (title: string) => string;
  collapse: (title: string) => string;
  /** Words to say when an event repeats. */
  recurrence: NSchedulerRecurrenceMessages;
  /** The event is one of a series. */
  repeats: string;
  /** Question when a person changes an event that repeats. */
  scopeTitle: (title: string) => string;
  scopes: Record<NSchedulerScope, string>;
  /** The time of a cell is blocked. Its reason goes after it. */
  blocked: string;
  /** Title of the time to book that does not have another one. */
  available: string;
  /** How many places are left in some time to book. */
  openingsLeft: (left: number) => string;
  /** Some time to book without places. */
  full: string;
  /** The event is at the same time as others. */
  conflict: (titles: string) => string;
  /** Name of the list of categories. */
  categories: string;
  /** Button of a day in the year view. */
  showDay: (date: string) => string;
  /** Opens the field to change the title of an event. */
  rename: string;
  /** Name of the field to change the title of an event. */
  titleField: string;
  /** Name of the menu of an event or of some time. */
  actionsOf: (title: string) => string;
  selectEvent: string;
  deselectEvent: string;
  /** The event is selected. It is part of its name. */
  eventSelected: string;
  /** How many events are selected. It can be 0. */
  eventsSelected: (count: number) => string;
  clearSelectedEvents: string;
  /** Name of the panel at the side, and of the button that opens it. */
  sidebar: string;
  /** Name of the small month to choose a date. */
  navigator: string;
  /** Name of the panel to create an event in the selected time. */
  createEvent: string;
  /** Text in the empty field of the title. */
  addTitle: string;
  /** Title of an event that a person creates without one. */
  untitled: string;
  save: string;
  /** Button and field to find events. */
  search: string;
  /** Text in the empty field of the search. */
  searchHint: string;
  noResults: string;
  /** Button to undo the last change. */
  undo: string;
  /** The last change is undone. */
  undone: string;
}

function ordinal(number: number): string {
  return (
    ['first', 'second', 'third', 'fourth', 'fifth'][number - 1] ?? `${number}th`
  );
}

/** English texts. They are the default. */
export const N_SCHEDULER_MESSAGES_EN: NSchedulerMessages = {
  scheduler: 'Scheduler',
  toolbar: 'Scheduler controls',
  previous: {
    month: 'Previous month',
    week: 'Previous week',
    day: 'Previous day',
    agenda: 'Previous period',
    'timeline-day': 'Previous day',
    'timeline-week': 'Previous week',
    'timeline-month': 'Previous month',
    year: 'Previous year',
    'timeline-year': 'Previous year',
  },
  next: {
    month: 'Next month',
    week: 'Next week',
    day: 'Next day',
    agenda: 'Next period',
    'timeline-day': 'Next day',
    'timeline-week': 'Next week',
    'timeline-month': 'Next month',
    year: 'Next year',
    'timeline-year': 'Next year',
  },
  today: 'Today',
  viewSelector: 'View',
  views: {
    month: 'Month',
    week: 'Week',
    day: 'Day',
    agenda: 'Agenda',
    'timeline-day': 'Day timeline',
    'timeline-week': 'Week timeline',
    'timeline-month': 'Month timeline',
    year: 'Year',
    'timeline-year': 'Year timeline',
  },
  gridHelp:
    'Use the arrow keys to move, Shift and the arrow keys to select a range, and Enter to choose it. Press Tab to reach the events of the day, and T to go to today. D, W, M, Y and A change the view, and J and K go to the next and the previous days.',
  editHelp: 'On an event, press M to move it or R to change its duration.',
  moving: (title) =>
    `Moving ${title}. Use the arrow keys, Enter to save and Escape to cancel.`,
  resizing: (title) =>
    `Changing the duration of ${title}. Use the arrow keys for the end, Shift and the arrow keys for the start, Enter to save and Escape to cancel.`,
  changed: (title, when) => `${title}: ${when}`,
  changeCanceled: 'The event did not change',
  changeNotAllowed: 'The event cannot be there',
  allDay: 'All day',
  weekColumn: 'Week',
  week: (number) => `W ${number}`,
  weekLabel: (number) => `Week ${number}`,
  eventCount: (count) => (count === 1 ? '1 event' : `${count} events`),
  more: (count) => `+${count} more`,
  moreLabel: (count, date) => `Show ${count} more on ${date}`,
  continuesBefore: 'Continues from before',
  continuesAfter: 'Continues after',
  selected: (range) => `Selected: ${range}`,
  selectionCleared: 'Selection cleared',
  noEvents: 'No events in these days.',
  noEventsOfDay: 'No events',
  createOn: (day) => `No events. Create one on ${day}`,
  close: 'Close',
  timeZone: 'Time zone',
  resources: 'Resources',
  noResource: 'No resource',
  events: 'Events',
  showAllResources: 'Show all',
  expand: (title) => `Expand ${title}`,
  collapse: (title) => `Collapse ${title}`,
  recurrence: {
    every: (frequency, interval) => {
      const unit = {
        daily: 'day',
        weekly: 'week',
        monthly: 'month',
        yearly: 'year',
      }[frequency];
      return interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`;
    },
    on: (every, days) => `${every} on ${days}`,
    monthDay: (day) =>
      day > 0
        ? `day ${day}`
        : day === -1
          ? 'the last day'
          : `the ${ordinal(-day)} to last day`,
    position: (position, days) =>
      position > 0
        ? `the ${ordinal(position)} ${days}`
        : position === -1
          ? `the last ${days}`
          : `the ${ordinal(-position)} to last ${days}`,
    times: (count) => (count === 1 ? 'once' : `${count} times`),
    until: (date) => `until ${date}`,
    also: (count, dates) =>
      dates ? `also on ${dates}` : `and ${count} more days`,
  },
  repeats: 'Repeats',
  scopeTitle: (title) => `Which events of ${title} change?`,
  scopes: {
    one: 'Only this one',
    following: 'This one and the following ones',
    all: 'All of them',
  },
  blocked: 'Blocked',
  available: 'Available',
  openingsLeft: (left) => `${left} left`,
  full: 'Full',
  conflict: (titles) => `At the same time as ${titles}`,
  categories: 'Categories',
  showDay: (date) => `Show the events of ${date}`,
  rename: 'Rename',
  titleField: 'Title',
  actionsOf: (title) => `Actions of ${title}`,
  selectEvent: 'Select',
  deselectEvent: 'Remove from the selection',
  eventSelected: 'Selected',
  eventsSelected: (count) =>
    count === 0
      ? 'No events selected'
      : count === 1
        ? '1 event selected'
        : `${count} events selected`,
  clearSelectedEvents: 'Clear selection',
  sidebar: 'Side panel',
  navigator: 'Choose a date',
  createEvent: 'New event',
  addTitle: 'Add a title',
  untitled: 'No title',
  save: 'Save',
  search: 'Search',
  searchHint: 'Search events',
  noResults: 'No events found',
  undo: 'Undo',
  undone: 'Undone',
};
