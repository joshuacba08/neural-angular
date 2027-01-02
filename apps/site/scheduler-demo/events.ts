import {
  addDays,
  fromZonedTime,
  type NSchedulerBlock,
  type NSchedulerCategory,
  type NSchedulerEvent,
  type NSchedulerOpening,
  type NSchedulerResource,
  startOfWeek,
  toCalendarDate,
} from '@neuralangular/angular-scheduler/core';

export interface Details {
  place: string;
}

export const LOCAL_ZONE =
  new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/** The teams, and the people in them. */
export const PEOPLE: readonly NSchedulerResource[] = [
  { id: 'product', title: 'Product' },
  { id: 'ana', title: 'Ana', parentId: 'product', color: 'primary' },
  { id: 'leo', title: 'Leo', parentId: 'product', color: 'secondary' },
  { id: 'engineering', title: 'Engineering' },
  { id: 'mia', title: 'Mia', parentId: 'engineering', color: 'success' },
  { id: 'omar', title: 'Omar', parentId: 'engineering', color: 'warning' },
];

/** Kinds of events. Each one gives its color. */
export const CATEGORIES: readonly NSchedulerCategory[] = [
  { id: 'team', title: 'Team', color: 'primary' },
  { id: 'product', title: 'Product', color: 'secondary' },
  { id: 'clients', title: 'Clients', color: 'success' },
  { id: 'operations', title: 'Operations', color: 'warning' },
];

type Meeting = [
  day: number,
  start: string,
  end: string,
  title: string,
  category: string,
  place: string,
];

// The days count from the Monday of this week.
const MEETINGS: Meeting[] = [
  [-6, '10:00', '11:30', 'Customer interviews', 'product', 'Video call'],
  [-4, '15:00', '16:00', 'Release 4.1', 'operations', 'Room 2'],
  [0, '09:00', '10:30', 'Planning', 'team', 'Room 2'],
  [0, '14:00', '15:00', 'Interview', 'product', 'Video call'],
  [1, '10:00', '12:00', 'Design review', 'product', 'Room 4'],
  [2, '09:30', '11:00', 'Roadmap', 'team', 'Room 2'],
  [2, '10:00', '11:00', 'Support rotation', 'operations', 'Help desk'],
  [2, '14:00', '15:30', 'Meeting with the client', 'clients', 'Casa Luz'],
  [2, '16:00', '17:00', 'One to one', 'team', 'Garden'],
  [3, '22:00', '26:00', 'Database migration', 'operations', 'On call'],
  [4, '15:00', '16:00', 'Retrospective', 'team', 'Room 2'],
  [8, '11:00', '12:00', 'Budget', 'team', 'Room 1'],
  [10, '14:00', '17:00', 'Security training', 'operations', 'Room 1'],
  [15, '09:00', '10:30', 'Planning', 'team', 'Room 2'],
];

const ATTENDEES = [['leo'], ['omar'], ['ana', 'mia'], ['leo'], ['leo', 'ana']];

const monday = startOfWeek(toCalendarDate(new Date(), LOCAL_ZONE), 1);
const at = (day: number, time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return fromZonedTime(addDays(monday, day), hours! * 60 + minutes!, LOCAL_ZONE);
};

/** Nobody has meetings at lunch, and the office closes one day. */
export const BLOCKS: readonly NSchedulerBlock[] = [
  {
    id: 'lunch',
    title: 'Lunch break',
    start: at(-7, '13:00'),
    end: at(-7, '14:00'),
    recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5], timeZone: LOCAL_ZONE },
  },
  {
    id: 'closed',
    title: 'Office closed',
    allDay: true,
    start: addDays(monday, 14),
    end: addDays(monday, 15),
  },
];

/** Interviews that people can book on Thursdays. */
export const createOpenings = (): readonly NSchedulerOpening[] =>
  ['10:00', '11:00'].map((time, index) => ({
    id: `interview-${index}`,
    title: 'Interview',
    capacity: 3,
    booked: { [addDays(monday, 3)]: 1 + index * 2 },
    start: at(-4, time),
    end: at(-4, `${Number(time.slice(0, 2))}:45`),
    resourceIds: ['ana'],
    recurrence: { frequency: 'weekly', timeZone: LOCAL_ZONE },
  }));

/** The calendar of a product team around today. */
export function createEvents(): NSchedulerEvent<Details>[] {
  return [
    {
      id: 'standup',
      title: 'Standup',
      categoryIds: ['team'],
      start: at(-7, '09:00'),
      end: at(-7, '09:15'),
      resourceIds: ['mia', 'omar'],
      recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5], timeZone: LOCAL_ZONE },
      data: { place: 'Video call' },
    },
    ...MEETINGS.map(
      ([day, start, end, title, category, place], index) => ({
        id: `meeting-${index}`,
        title,
        categoryIds: [category],
        start: at(day, start),
        end: at(day, end),
        resourceIds: ATTENDEES[index % ATTENDEES.length],
        data: { place },
      }),
    ),
    {
      id: 'conference',
      title: 'Conference in Lisbon',
      categoryIds: ['clients'],
      allDay: true,
      start: addDays(monday, 4),
      end: addDays(monday, 8),
      resourceIds: ['mia'],
      data: { place: 'Lisbon' },
    },
  ];
}
