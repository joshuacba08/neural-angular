export type LessonPartTitle = 'Foundations' | 'Building the app' | 'Going further';
export type LessonStability = 'stable' | 'preview' | 'migration';

export interface Lesson {
  slug: string;
  label: string;
  title: string;
  icon: string;
  part: LessonPartTitle;
  summary: string;
  keywords: string;
  minutes: number;
  stability: LessonStability;
  apis: string[];
  outcome: string;
}

export interface LessonPartMeta {
  id: string;
  step: string;
  title: LessonPartTitle;
  tagline: string;
  accent: 'blue' | 'violet' | 'emerald';
  lessons: Lesson[];
}

export const lessons: Lesson[] = [
  {
    slug: 'mental-model',
    label: 'The mental model',
    title: 'Think in state, not in events',
    icon: 'brain',
    part: 'Foundations',
    summary:
      'What changed in how you design an Angular app, and the four places where state can live.',
    keywords: 'mental model spa zoneless onpush default state url server draft',
    minutes: 10,
    stability: 'stable',
    apis: ['Zoneless', 'OnPush default', '4 state places'],
    outcome: 'Place any UI state in the right layer on the first try.',
  },
  {
    slug: 'project-structure',
    label: 'Project structure',
    title: 'Start the app and lay out its folders',
    icon: 'folder-tree',
    part: 'Foundations',
    summary:
      'Bootstrap, providers, lazy routes, feature folders, and services with @Service.',
    keywords: 'bootstrapApplication providers folders @Service inject lazy ng new',
    minutes: 12,
    stability: 'stable',
    apis: ['bootstrapApplication', '@Service()', 'inject()'],
    outcome: 'Organize a clean feature-based Angular 22 codebase.',
  },
  {
    slug: 'signals',
    label: 'Signals',
    title: 'Write little, derive the rest',
    icon: 'activity',
    part: 'Foundations',
    summary:
      'signal, computed, linkedSignal and effect, and how to choose between them.',
    keywords: 'signal computed linkedSignal effect untracked derived state',
    minutes: 15,
    stability: 'stable',
    apis: ['signal()', 'computed()', 'linkedSignal()', 'effect()'],
    outcome: 'Model reactive state without manual sync bugs.',
  },
  {
    slug: 'components',
    label: 'Components',
    title: 'Components with a clear contract',
    icon: 'component',
    part: 'Foundations',
    summary:
      'input, output and model, control flow in templates, and exhaustive @switch.',
    keywords: 'input output model @if @for @switch @let host template never',
    minutes: 15,
    stability: 'stable',
    apis: ['input()', 'output()', 'model()', '@default never'],
    outcome: 'Build standalone components with type-safe contracts.',
  },
  {
    slug: 'routing',
    label: 'Routing',
    title: 'Let the URL hold the state',
    icon: 'route',
    part: 'Building the app',
    summary:
      'Lazy screens, route data as inputs, a search you can share by link, and guards.',
    keywords: 'router url query params withComponentInputBinding guard RedirectCommand view transitions',
    minutes: 15,
    stability: 'stable',
    apis: ['withComponentInputBinding', 'withViewTransitions', 'RedirectCommand'],
    outcome: 'Make search filters shareable, reload-safe, and animated.',
  },
  {
    slug: 'server-data',
    label: 'Server data',
    title: 'Read the server with resources',
    icon: 'database',
    part: 'Building the app',
    summary:
      'httpResource, its states, requests that depend on each other, and interceptors.',
    keywords: 'httpResource resource rxResource chain loading error interceptor HttpClient query',
    minutes: 16,
    stability: 'stable',
    apis: ['httpResource()', 'chain', 'HttpClient.query()'],
    outcome: 'Fetch, compose, and cancel server data declaratively.',
  },
  {
    slug: 'signal-forms',
    label: 'Signal Forms',
    title: 'Build the booking form',
    icon: 'text-cursor-input',
    part: 'Building the app',
    summary:
      'A form over a signal, rules in a schema, server checks, and custom controls.',
    keywords: 'signal forms form schema validate validateHttp FormField FormRoot FormValueControl submit',
    minutes: 18,
    stability: 'stable',
    apis: ['form()', 'validateHttp()', 'FormValueControl'],
    outcome: 'Ship typed forms with async availability checks and custom controls.',
  },
  {
    slug: 'patterns',
    label: 'App patterns',
    title: 'Share state and change it safely',
    icon: 'shapes',
    part: 'Building the app',
    summary:
      'Repositories, Signal Stores, optimistic updates, services loaded on demand, and deferred views.',
    keywords: 'repository store pattern optimistic update injectAsync defer scoped service state management architecture',
    minutes: 16,
    stability: 'stable',
    apis: ['Repository', 'Signal Store', 'injectAsync()', '@defer'],
    outcome: 'Separate HTTP repositories from Signal Stores and handle mutations cleanly.',
  },
  {
    slug: 'testing',
    label: 'Testing',
    title: 'Test what the guest can notice',
    icon: 'flask-conical',
    part: 'Going further',
    summary:
      'Vitest and TestBed without zones: functions, rules, components, and HTTP.',
    keywords: 'testing vitest testbed whenStable HttpTestingController inputBinding twoWayBinding',
    minutes: 14,
    stability: 'stable',
    apis: ['Vitest', 'whenStable()', 'inputBinding()'],
    outcome: 'Write fast, zoneless unit and HTTP tests with confidence.',
  },
  {
    slug: 'preview-apis',
    label: 'Preview APIs',
    title: 'What is coming, and how to try it',
    icon: 'telescope',
    part: 'Going further',
    summary:
      'Router resources, route error screens, @boundary and debounced(), with their status.',
    keywords: 'developer preview experimental withRouterResources withErrorBoundaries @boundary debounced nonBlocking',
    minutes: 12,
    stability: 'preview',
    apis: ['withRouterResources', '@boundary', 'debounced()'],
    outcome: 'Evaluate 22.2 & 22.3 preview APIs safely in isolated labs.',
  },
  {
    slug: 'upgrading',
    label: 'From older Angular',
    title: 'Translate what you already know',
    icon: 'arrow-up-circle',
    part: 'Going further',
    summary:
      'Old and new side by side, what breaks in 22, and each minor release since.',
    keywords: 'migration upgrade ng update breaking changes 22.0 22.1 22.2 22.3 ngmodule zone eager',
    minutes: 12,
    stability: 'migration',
    apis: ['ng update @22', 'Migrations', '22.0 → 22.3'],
    outcome: 'Modernize existing Angular apps incrementally without rewrites.',
  },
];

export const lessonHref = (lesson: Lesson) => `/learn/${lesson.slug}`;

export const totalStudyMinutes = lessons.reduce((acc, lesson) => acc + lesson.minutes, 0);

const partMetaConfig: Record<
  LessonPartTitle,
  { id: string; step: string; tagline: string; accent: 'blue' | 'violet' | 'emerald' }
> = {
  Foundations: {
    id: 'part-foundations',
    step: '01',
    tagline: 'Rewire your mental model for zoneless Angular 22, signals, and clean component contracts.',
    accent: 'blue',
  },
  'Building the app': {
    id: 'part-building',
    step: '02',
    tagline: 'Wire URL state, declarative server resources, Signal Forms, and resilient store patterns.',
    accent: 'violet',
  },
  'Going further': {
    id: 'part-further',
    step: '03',
    tagline: 'Lock in quality with zoneless Vitest, explore 22.3 preview Labs, and migrate legacy apps.',
    accent: 'emerald',
  },
};

export const lessonParts: LessonPartMeta[] = (
  ['Foundations', 'Building the app', 'Going further'] as const
).map((title) => ({
  title,
  ...partMetaConfig[title],
  lessons: lessons.filter((lesson) => lesson.part === title),
}));
