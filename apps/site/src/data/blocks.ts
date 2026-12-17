export const blocks = [
  {
    slug: 'library',
    group: 'Navigation',
    path: 'navigation',
    title: 'Asset library',
    pattern: 'Navigator',
    manager: 'library.navigator.ts',
    description: 'Browse albums and pick an image for a project.',
    flow: 'AlbumNavigator derives the breadcrumb trail from the selected album. Supply albums with unique names and unique image URLs per album. The host receives the selected Photo and decides where to use it.',
    trial: 'Open an album, choose an image or use the breadcrumb to return.',
    component: 'AssetLibrary',
    markup:
      '<n-asset-library [albums]="albums" (picked)="selectPhoto($event)" />',
    height: 510,
  },
  {
    slug: 'analytics',
    group: 'Data display',
    path: 'data-display',
    title: 'Sales overview',
    pattern: 'Presenter',
    manager: 'analytics.presenter.ts',
    description:
      'Compare sales, traffic and conversion across reporting periods.',
    flow: 'Pass one DailySales record per day, oldest first. SalesPresenter derives chart series and totals from the trailing window. Conversion uses total orders divided by total visitors. Empty and zero-volume periods are supported.',
    trial: 'Switch between 7, 14 and 30 days to recalculate the report.',
    component: 'SalesOverview',
    markup: '<n-sales-overview [sales]="dailySales" currency="USD" />',
    height: 465,
  },
  {
    slug: 'directory',
    group: 'Lists',
    path: 'lists',
    title: 'Team picker',
    pattern: 'Selection model',
    manager: 'directory.selection.ts',
    description: 'Search a directory and assemble a project team.',
    flow: 'MemberSelection keeps selected IDs independent of the search results. Supply members with unique IDs. Confirmation emits members from the current directory so the host can save the team.',
    trial: 'Add a teammate, filter by role, add another and confirm the team.',
    component: 'TeamPicker',
    markup:
      '<n-team-picker [members]="members" (confirmed)="saveTeam($event)" />',
    height: 630,
  },
  {
    slug: 'inbox',
    group: 'Feedback',
    path: 'feedback',
    title: 'Activity inbox',
    pattern: 'Reducer',
    manager: 'inbox.reducer.ts',
    description: 'Manage unread activity, archive notices and restore them.',
    flow: 'InboxStore applies a pure reducer to notices with unique IDs. Each action emits an updated snapshot. A new input replaces the snapshot, so the host can load or restore a saved inbox.',
    trial:
      'Archive a notice, mark the inbox as read and restore the archived item.',
    component: 'ActivityInbox',
    markup:
      '<n-activity-inbox [notices]="notices" (changed)="saveInbox($event)" />',
    height: 465,
  },
  {
    slug: 'sign-in',
    group: 'Forms',
    path: 'forms',
    height: 700,
    title: 'Sign in',
    pattern: 'Facade',
    description:
      'Authenticate with email and password or request a reset link.',
    manager: 'sign-in.facade.ts',
    contract: 'AccessGateway',
    event: 'authenticated',
    flow: 'The local facade validates credentials and serializes requests. Recovery reuses the email field and clears the password. The host owns the session and navigation.',
    trial:
      'Use demo@example.com with NeuralDemo42! to sign in. Try a different password to test rejection.',
  },
  {
    slug: 'sign-up',
    group: 'Forms',
    path: 'forms',
    height: 730,
    title: 'Sign up',
    pattern: 'State machine',
    description:
      'Collect account details, review the submission and request confirmation.',
    manager: 'registration.store.ts',
    contract: 'RegistrationGateway',
    event: 'confirmationRequired',
    flow: 'The local store moves from details to review, submission and confirmation. A conflict returns to the form. A connection error keeps the review open for retry.',
    trial:
      'Try alex@example.com with a sample password of eight or more characters. Use demo@example.com to test a conflict.',
  },
] as const;

export const families = [
  {
    name: 'Application UI',
    groups: [
      'Application shells',
      'Headings',
      'Data display',
      'Lists',
      'Forms',
      'Feedback',
      'Navigation',
      'Overlays',
      'Pages',
      'Layout',
    ],
  },
  { name: 'Marketing', groups: ['Page sections', 'Landing pages'] },
  {
    name: 'E-Commerce',
    groups: [
      'Product discovery',
      'Shopping cart',
      'Checkout',
      'Orders',
      'Storefronts',
    ],
  },
];
