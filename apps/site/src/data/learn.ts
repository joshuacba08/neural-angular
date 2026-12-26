export interface Lesson {
  slug: string;
  label: string;
  title: string;
  icon: string;
  part: 'Foundations' | 'Building the app' | 'Going further';
  summary: string;
  keywords: string;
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
  },
  {
    slug: 'patterns',
    label: 'App patterns',
    title: 'Share state and change it safely',
    icon: 'shapes',
    part: 'Building the app',
    summary:
      'Stores, optimistic updates, services loaded on demand, and deferred views.',
    keywords: 'store pattern optimistic update injectAsync defer scoped service state management',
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
  },
];

export const lessonHref = (lesson: Lesson) => `/learn/${lesson.slug}`;

export const lessonParts = (
  ['Foundations', 'Building the app', 'Going further'] as const
).map((title) => ({
  title,
  lessons: lessons.filter((lesson) => lesson.part === title),
}));
