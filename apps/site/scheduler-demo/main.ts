import { reflectComponentType, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideNeuralIcons } from '@neuralangular/angular-ui';
import {
  N_SCHEDULER_MESSAGES_ES,
  provideNSchedulerMessages,
} from '@neuralangular/angular-scheduler';

import { followSiteTheme } from '../bookings-app/embed';

/** The examples of the guide. The page shows the same files as their code. */
const EXAMPLES: Record<string, () => Promise<Type<unknown>>> = {
  start: () => import('./examples/start').then((m) => m.Calendar),
  dates: () => import('./examples/dates').then((m) => m.TimeZones),
  loading: () => import('./examples/loading').then((m) => m.LoadedCalendar),
  selection: () => import('./examples/selection').then((m) => m.SelectionModes),
  create: () => import('./examples/create').then((m) => m.QuickCreate),
  find: () => import('./examples/find').then((m) => m.FindAndUndo),
  hours: () => import('./examples/hours').then((m) => m.DaysAndHours),
  look: () => import('./examples/look').then((m) => m.CalendarLook),
  editing: () => import('./examples/editing').then((m) => m.EditingRules),
  resources: () => import('./examples/resources').then((m) => m.Rooms),
  timeline: () => import('./examples/timeline').then((m) => m.Timelines),
  recurrence: () => import('./examples/recurrence').then((m) => m.RepeatRules),
  availability: () => import('./examples/availability').then((m) => m.Bookings),
  categories: () => import('./examples/categories').then((m) => m.Categories),
  actions: () => import('./examples/actions').then((m) => m.EventActions),
  files: () => import('./examples/files').then((m) => m.CalendarFiles),
  parts: () => import('./examples/parts').then((m) => m.OwnToolbar),
  print: () => import('./examples/print').then((m) => m.PrintCalendar),
  nights: () => import('./examples/nights').then((m) => m.NightPrices),
  templates: () => import('./examples/templates').then((m) => m.ClassCalendar),
  spanish: () => import('./examples/spanish').then((m) => m.SpanishCalendar),
  calendars: () => import('./examples/calendars').then((m) => m.OtherCalendars),
  theme: () => import('./examples/theme').then((m) => m.ThemedCalendar),
};

const PRINTER =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z"/></svg>';

async function start(): Promise<void> {
  const name = new URLSearchParams(location.search).get('example') ?? '';
  const example = Object.hasOwn(EXAMPLES, name) ? EXAMPLES[name] : undefined;
  const component = example
    ? await example()
    : await import('./team').then((m) => m.TeamCalendar);

  const host = document.createElement(
    reflectComponentType(component)!.selector,
  );
  if (example) host.className = 'example';
  document.querySelector('app-root')!.replaceWith(host);

  await bootstrapApplication(component, {
    providers: [
      provideNeuralIcons({ extra: { printer: PRINTER } }),
      name === 'spanish'
        ? provideNSchedulerMessages(N_SCHEDULER_MESSAGES_ES)
        : [],
    ],
  });
}

followSiteTheme();
start().catch(console.error);
