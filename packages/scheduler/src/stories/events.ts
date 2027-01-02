import type {
  NSchedulerColor,
  NSchedulerEvent,
} from '@neuralangular/angular-scheduler/core';

interface Details {
  place: string;
}

function meeting(
  title: string,
  start: string,
  end: string,
  color?: NSchedulerColor,
  place?: string,
): NSchedulerEvent<Details> {
  return {
    id: `${title} ${start}`,
    title,
    start: new Date(`2027-01-${start}Z`),
    end: new Date(`2027-01-${end}Z`),
    color,
    data: place ? { place } : undefined,
  };
}

/** A month of a product team. */
export const EVENTS: readonly NSchedulerEvent<Details>[] = [
  meeting('Planning', '11T09:00', '11T11:00', 'primary', 'Room 2'),
  meeting('Interview: Ana Ruiz', '12T10:00', '12T11:00', 'secondary'),
  meeting('Design review', '13T09:30', '13T11:00', 'secondary', 'Room 4'),
  meeting('Standup', '13T09:30', '13T09:45', 'primary', 'Video call'),
  meeting(
    'Lunch with the client',
    '13T12:30',
    '13T14:00',
    'success',
    'Casa Luz',
  ),
  meeting('Release 4.2', '13T15:00', '13T16:00', 'danger'),
  meeting('Database migration', '14T22:00', '15T03:00', 'warning'),
  meeting('Retrospective', '15T15:00', '15T16:00', 'primary', 'Room 2'),
  meeting('Budget', '20T11:00', '20T12:00', 'neutral'),
  meeting('Security training', '27T14:00', '27T17:00', '#0e7490', 'Room 1'),
  {
    id: 'conference',
    title: 'Conference in Lisbon',
    allDay: true,
    start: '2027-01-15',
    end: '2027-01-19',
    color: 'tertiary',
    data: { place: 'Lisbon' },
  },
  {
    id: 'holiday',
    title: 'Office closed',
    allDay: true,
    start: '2027-01-25',
    end: '2027-01-26',
    color: 'neutral',
  },
];
