// The public API of @neuralangular/angular-scheduler, generated from its source
// with `pnpm scheduler:manifest`.
import manifest from '../../../../packages/scheduler/ai/manifest.json';
import type { UiDeclaration } from './ui-manifest';

const declarations = manifest.declarations as UiDeclaration[];

/** `<n-scheduler>`. `<n-scheduler-root>` has the same API without `views`. */
export const schedulerApi = declarations
  .filter(({ name }) => name === 'NScheduler')
  .map((declaration) => ({
    ...declaration,
    inputs: [...declaration.inputs].sort((a, b) => a.name.localeCompare(b.name)),
  }));

/** The parts and the templates. */
export const schedulerParts = declarations.filter(
  ({ name }) => name !== 'NScheduler',
);

/** What `injectNScheduler()` returns. */
export const schedulerStore = manifest.services[0]!;

export const schedulerNavGroups = [
  {
    title: 'Scheduler Docs',
    items: [
      { label: 'Live Demo', href: '/scheduler', icon: 'calendar-days' },
      { label: 'Setup & API', href: '/scheduler/setup', icon: 'book-open' },
    ],
  },
  {
    title: 'Guides',
    items: [
      { label: 'Dates & Time Zones', href: '/scheduler/setup#dates', icon: 'globe' },
      { label: 'Days & Hours', href: '/scheduler/setup#hours', icon: 'clock' },
      { label: 'Create Events', href: '/scheduler/setup#create', icon: 'calendar-plus' },
      { label: 'Move & Resize', href: '/scheduler/setup#editing', icon: 'move' },
      { label: 'Find & Undo', href: '/scheduler/setup#find', icon: 'search' },
      { label: 'Resources', href: '/scheduler/setup#resources', icon: 'users' },
      { label: 'Timeline', href: '/scheduler/setup#timeline', icon: 'chart-gantt' },
      { label: 'Events That Repeat', href: '/scheduler/setup#recurrence', icon: 'repeat' },
      { label: 'Availability', href: '/scheduler/setup#availability', icon: 'calendar-check' },
      { label: 'Categories', href: '/scheduler/setup#categories', icon: 'tags' },
      { label: 'Actions', href: '/scheduler/setup#actions', icon: 'mouse-pointer-click' },
      { label: 'Import & Export', href: '/scheduler/setup#files', icon: 'file-down' },
      { label: 'Print', href: '/scheduler/setup#print', icon: 'printer' },
      { label: 'Parts & Toolbar', href: '/scheduler/setup#parts', icon: 'blocks' },
      { label: 'Templates', href: '/scheduler/setup#templates', icon: 'palette' },
      { label: 'Look of the Events', href: '/scheduler/setup#look', icon: 'paintbrush' },
      { label: 'Keyboard', href: '/scheduler/setup#keyboard', icon: 'keyboard' },
      { label: 'API', href: '/scheduler/setup#api', icon: 'code-2' },
    ],
  },
];
