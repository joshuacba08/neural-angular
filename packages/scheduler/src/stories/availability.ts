import type {
  NSchedulerBlock,
  NSchedulerEvent,
  NSchedulerOpening,
} from '@neuralangular/angular-scheduler/core';

const at = (day: number, time: string) =>
  new Date(`2027-01-${String(day).padStart(2, '0')}T${time}:00Z`);

/** A team with meetings that repeat. One of them changed alone. */
export const SERIES: readonly NSchedulerEvent[] = [
  {
    id: 'daily',
    title: 'Daily',
    start: at(4, '09:00'),
    end: at(4, '09:30'),
    recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  },
  {
    id: 'daily@2027-01-14',
    title: 'Daily, with the client',
    start: at(14, '11:00'),
    end: at(14, '12:00'),
    color: 'warning',
    occurrenceOf: { id: 'daily', date: '2027-01-14' },
  },
  {
    id: 'planning',
    title: 'Planning',
    color: 'secondary',
    start: at(4, '10:00'),
    end: at(4, '11:30'),
    recurrence: { frequency: 'weekly', interval: 2, count: 6 },
  },
  {
    id: 'demo',
    title: 'Demo',
    color: 'success',
    start: at(29, '15:00'),
    end: at(29, '16:00'),
    recurrence: {
      frequency: 'monthly',
      weekdays: [{ weekday: 5, position: -1 }],
    },
  },
  {
    id: 'support',
    title: 'On call',
    color: 'tertiary',
    allDay: true,
    start: '2027-01-02',
    end: '2027-01-04',
    recurrence: { frequency: 'weekly', interval: 2 },
  },
];

/** A lunch break, a holiday, and a room that is closed for some hours. */
export const BLOCKS: readonly NSchedulerBlock[] = [
  {
    id: 'lunch',
    title: 'Lunch break',
    start: at(4, '13:00'),
    end: at(4, '14:00'),
    recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  },
  {
    id: 'holiday',
    title: 'Public holiday',
    allDay: true,
    start: '2027-01-15',
    end: '2027-01-16',
  },
];

/** Visits that people can book. */
export const OPENINGS: readonly NSchedulerOpening[] = [
  {
    id: 'visit',
    title: 'Visit',
    start: at(11, '10:00'),
    end: at(11, '11:00'),
    capacity: 4,
    booked: { '2027-01-11': 4, '2027-01-12': 1, '2027-01-13': 3 },
    recurrence: { frequency: 'daily', count: 4 },
  },
  ...[11, 12, 13].map((day) => ({
    id: `call-${day}`,
    title: 'Call',
    start: at(day, '15:00'),
    end: at(day, '15:30'),
    booked: day === 12 ? 1 : 0,
  })),
];
