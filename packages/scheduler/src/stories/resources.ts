import type {
  NSchedulerEvent,
  NSchedulerResource,
} from '@neuralangular/angular-scheduler/core';

/** Two buildings with their rooms, and a van. */
export const RESOURCES: readonly NSchedulerResource[] = [
  { id: 'north', title: 'North building' },
  { id: 'atlas', title: 'Atlas room', parentId: 'north', color: 'primary' },
  { id: 'borea', title: 'Borea room', parentId: 'north', color: 'secondary' },
  { id: 'south', title: 'South building' },
  { id: 'cairo', title: 'Cairo room', parentId: 'south', color: 'success' },
  {
    id: 'delta',
    title: 'Delta room',
    parentId: 'south',
    color: 'danger',
    businessHours: [{ days: [1, 2, 3], start: '10:00', end: '14:00' }],
  },
  { id: 'van', title: 'Van', color: 'warning' },
];

function booking(
  title: string,
  start: string,
  end: string,
  ...resourceIds: string[]
): NSchedulerEvent {
  return {
    id: `${title} ${start}`,
    title,
    start: new Date(`2027-01-${start}Z`),
    end: new Date(`2027-01-${end}Z`),
    resourceIds,
  };
}

export const BOOKINGS: readonly NSchedulerEvent[] = [
  booking('Planning', '11T09:00', '11T11:00', 'atlas'),
  booking('Interview', '12T10:00', '12T11:00', 'borea'),
  booking('Design review', '13T09:30', '13T11:00', 'atlas'),
  booking('Budget', '13T10:00', '13T12:00', 'atlas'),
  booking('Workshop', '13T11:30', '13T14:00', 'borea', 'cairo'),
  booking('First aid', '13T10:00', '13T12:30', 'delta'),
  booking('Airport', '13T13:00', '13T15:30', 'van'),
  booking('Night delivery', '14T22:00', '15T02:00', 'van'),
  booking('Retrospective', '15T15:00', '15T16:00', 'cairo'),
  {
    id: 'painting',
    title: 'Painting',
    allDay: true,
    start: '2027-01-14',
    end: '2027-01-18',
    resourceIds: ['borea'],
  },
];

/** A thousand machines, each with two jobs. */
export const MACHINES: readonly NSchedulerResource[] = Array.from(
  { length: 1000 },
  (_, index) => ({ id: `machine-${index}`, title: `Machine ${index + 1}` }),
);
export const JOBS: readonly NSchedulerEvent[] = MACHINES.flatMap(
  ({ id }, index) =>
    [0, 1].map((turn) => {
      const start = Date.UTC(
        2027,
        0,
        11 + ((index + turn * 3) % 6),
        8 + (index % 5),
      );
      return {
        id: `${id}-${turn}`,
        title: `Job ${index + 1}.${turn + 1}`,
        start: new Date(start),
        end: new Date(start + (2 + (index % 4)) * 3_600_000),
        resourceIds: [id],
      };
    }),
);
