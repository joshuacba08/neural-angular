import type { ComponentEntry } from './components-catalog';
import { siteConfig } from './site';

const sb = (path: string) => `${siteConfig.storybookUrl}?path=${path}`;

export const dataComponentsCatalog: ComponentEntry[] = [
  {
    slug: 'data-view',
    name: 'DataView',
    symbol: 'NDataView',
    selector: 'n-data-view',
    category: 'Data',
    summary: 'Grid and list collection presenter with optional integrated search, sort selector, layout switcher, skeleton state, and NPaginator.',
    heroTone: 'blue',
    storybookPath: sb('/docs/components-dataview--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Grid View', id: 'components-dataview--grid-view' },
      { label: 'List View', id: 'components-dataview--list-view' },
      { label: 'Playground', id: 'components-dataview--playground' },
    ],
    sourceDir: 'packages/ui/src/data-view',
    usageCode: `import { NDataView, NGridItem, NListItem } from '@neuralangular/angular-ui';

<n-data-view
  [data]="models()"
  [(layout)]="viewMode"
  [showToolbar]="true"
  [filter]="true"
  [filterFields]="['name', 'region']"
  [sortOptions]="sortOptions"
  [paginator]="true"
  [rows]="6"
>
  <ng-template nGridItem let-item>...</ng-template>
  <ng-template nListItem let-item>...</ng-template>
</n-data-view>`,
    scientificSpec: {
      heading: 'Reactive Filter → Sort → Paginate Pipeline',
      summary: 'Composes pure Angular computed signals so filter queries and sort changes reset page offset deterministically with zero redundant array copies.',
      metrics: [
        { label: 'Layout Modes', value: 'Grid + List', note: 'Two-way [(layout)] signal with built-in switcher' },
        { label: 'Differential Upgrade', value: 'All-in-One Bar', note: 'Integrated search, sort, skeleton & NPaginator' },
        { label: 'SSR Safety', value: '100% Pure', note: 'Zero window/document reads on server render' },
      ],
      invariants: [
        {
          title: 'Filter-resets-offset invariant',
          formula: 'onFilterInput() || onSortChange() => first.set(0)',
          detail: 'Prevents empty out-of-range page slices when narrowing a multi-page dataset.',
        },
      ],
    },
    specs: [
      { prop: 'data', type: 'ReadonlyArray<T>', defaultVal: '[]', description: 'Collection items to display.' },
      { prop: 'layout', type: "model<'grid' | 'list'>", defaultVal: "'grid'", description: 'Active display mode.' },
      { prop: 'showToolbar', type: 'boolean', defaultVal: 'false', description: 'Renders integrated filter, sort, count, and grid/list switcher bar.' },
      { prop: 'filter / filterFields', type: 'boolean / string[]', defaultVal: 'false / []', description: 'Enables live text filtering across specified fields.' },
      { prop: 'sortOptions', type: 'NDataViewSortOption[]', defaultVal: '[]', description: 'Declarative client-side sort presets.' },
      { prop: 'paginator / rows', type: 'boolean / model<number>', defaultVal: 'false / 6', description: 'Attaches compact NPaginator automatically.' },
      { prop: 'loading', type: 'boolean', defaultVal: 'false', description: 'Renders layout-matched skeleton cards.' },
    ],
    tokens: ['--n-surface-1', '--n-surface-2', '--n-gradient-border', '--n-radius-lg', '--n-font-mono'],
    classes: ['.n-data-view', '.n-data-view--grid', '.n-data-view--list', '.n-dv-toolbar', '.n-dv-card'],
    dos: ['Use DataView when items need rich visual cards in grid mode and scannable horizontal rows in list mode.'],
    donts: ['Avoid DataView for strict multi-column numeric comparison; use NTable instead.'],
    a11yUseCases: ['Expose active layout toggle state via aria-pressed', 'Provide meaningful emptyMessage copy when filters return zero matches'],
    keyboard: [
      { key: 'Tab', action: 'Navigates toolbar filter, sort dropdown, grid/list switcher, and item actions.' },
    ],
    ariaNotes: 'Layout toggle buttons live inside role="group" with explicit aria-label and aria-pressed attributes.',
  },
  {
    slug: 'order-list',
    name: 'OrderList',
    symbol: 'NOrderList',
    selector: 'n-order-list',
    category: 'Data',
    summary: 'Prioritized list reordering via CDK Drag & Drop, toolbar buttons, and Alt+Arrow keyboard shortcuts with live rank badges and one-click undo.',
    heroTone: 'violet',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/data-orderlist--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Basic', id: 'data-orderlist--basic' },
      { label: 'Playground', id: 'data-orderlist--playground' },
    ],
    sourceDir: 'packages/ui/src/order-list',
    usageCode: `import { NOrderList } from '@neuralangular/angular-ui';

<n-order-list
  header="Middleware Execution Priority"
  [filter]="true"
  [showRankIndex]="true"
  [showUndo]="true"
  [(value)]="stages"
/>`,
    scientificSpec: {
      heading: 'Accessible Keyboard + CDK Drag Reordering Engine',
      summary: 'Combines Angular CDK DragDrop with Alt+ArrowUp/Down keyboard moves, an aria-live polite rank announcer, and snapshot-based single-step undo.',
      metrics: [
        { label: 'Keyboard Reorder', value: 'Alt + ↑ / ↓', note: 'Zero-mouse accessible priority adjustment' },
        { label: 'Differential', value: 'Rank + Undo', note: 'Live 01..N badges & one-click revert button' },
        { label: 'Forms Binding', value: 'T[] CVA', note: 'Emits ordered immutable array via NG_VALUE_ACCESSOR' },
      ],
      invariants: [
        {
          title: 'Filter-safe drag lock',
          formula: 'filterQuery().length > 0 => cdkDropListDisabled === true',
          detail: 'Disables drag-drop index splicing while a filtered view is active so underlying array indices never corrupt.',
        },
      ],
    },
    specs: [
      { prop: 'value', type: 'model<T[]>', defaultVal: '[]', description: 'Ordered array of items (also CVA-bound).' },
      { prop: 'header', type: 'string', defaultVal: "''", description: 'Panel heading with live item count badge.' },
      { prop: 'field', type: 'string', defaultVal: "'label'", description: 'Display property for object items.' },
      { prop: 'dragDrop', type: 'boolean', defaultVal: 'true', description: 'Enables CDK Drag & Drop reordering.' },
      { prop: 'filter', type: 'boolean', defaultVal: 'false', description: 'Shows live search input inside header.' },
      { prop: 'showRankIndex', type: 'boolean', defaultVal: 'true', description: 'Displays zero-padded 01..N execution order indices.' },
      { prop: 'showUndo', type: 'boolean', defaultVal: 'true', description: 'Reveals one-click undo button after any move.' },
    ],
    tokens: ['--n-surface-1', '--n-surface-2', '--n-surface-3', '--n-color-primary-bright', '--n-font-mono'],
    classes: ['.n-order-list', '.n-order-list__controls', '.n-order-list__item', '.n-order-list__rank'],
    dos: ['Enable [showRankIndex]="true" for middleware pipelines, failover priority queues, and playlist sequencing.'],
    donts: ['Avoid OrderList for 500+ item lists; use NVirtualScroller or server-backed ranking.'],
    a11yUseCases: ['Announce exact moved position via role="status" aria-live="polite"', 'Support complete keyboard reordering via Alt+ArrowUp and Alt+ArrowDown'],
    keyboard: [
      { key: 'Space / Enter', action: 'Selects or toggles item selection.' },
      { key: 'Alt + ArrowUp / ArrowDown', action: 'Moves focused item up or down one rank immediately.' },
    ],
    ariaNotes: 'Implements role="listbox" with aria-multiselectable, toolbar controls, and polite screen-reader rank announcements.',
  },
  {
    slug: 'org-chart',
    name: 'OrgChart',
    symbol: 'NOrgChart',
    selector: 'n-org-chart',
    category: 'Data',
    summary: 'Hierarchical organization and architecture tree (aliased as NOrganizationChart) with collapsible subtrees, node selection, and zoom controls.',
    heroTone: 'cyan',
    storybookPath: sb('/docs/data-display-orgchart--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Design System', id: 'data-display-orgchart--design-system' },
      { label: 'Playground', id: 'data-display-orgchart--playground' },
    ],
    sourceDir: 'packages/ui/src/org-chart',
    usageCode: `import { NOrganizationChart, type NOrgChartNode } from '@neuralangular/angular-ui';

<n-org-chart
  [data]="orgTree"
  [collapsible]="true"
  selectionMode="single"
  [zoomable]="true"
  (nodeSelect)="inspectTeam($event)"
/>`,
    scientificSpec: {
      heading: 'Pure-CSS Branch Connector & Subtree Collapse',
      summary: 'Draws orthogonal parent-child connectors purely with CSS pseudo-elements (zero SVG/Canvas layout thrash) while supporting mixed horizontal/vertical sub-layouts.',
      metrics: [
        { label: 'Connector Engine', value: 'Pure CSS', note: 'SSR-deterministic orthogonal lines without JS measurement' },
        { label: 'Differential', value: 'Collapse + Zoom', note: 'Per-branch descendant count pill + 60%–140% zoom toolbar' },
        { label: 'Selector Alias', value: 'Dual Selector', note: 'Supports <n-org-chart> and <n-organization-chart>' },
      ],
      invariants: [
        {
          title: 'Mixed layout recursion',
          formula: 'node.layout ∈ {horizontal, vertical} per subtree',
          detail: 'Top-level divisions fan horizontally while deep squad lists stack vertically to keep horizontal scroll bounded.',
        },
      ],
    },
    specs: [
      { prop: 'data', type: 'NOrgChartNode[]', defaultVal: '[]', description: 'Root organization tree nodes.' },
      { prop: 'collapsible', type: 'boolean', defaultVal: 'false', description: 'Adds per-node collapse/expand pill displaying child count.' },
      { prop: 'selectionMode', type: "'none' | 'single'", defaultVal: "'none'", description: 'Enables interactive node selection.' },
      { prop: 'zoomable', type: 'boolean', defaultVal: 'false', description: 'Displays − / 100% / + zoom toolbar.' },
      { prop: 'boxSpacing / levelGap / childGap', type: 'number', defaultVal: '22 / 20 / 18', description: 'Fine-grained CSS custom property spacing.' },
    ],
    tokens: ['--n-surface-2', '--n-gradient-border-primary', '--n-border-1', '--n-border-2', '--n-color-primary'],
    classes: ['.n-org-chart', '.n-org-node', '.nn-org-box', '.nn-org-toggle', '.n-org-zoom-bar'],
    dos: ['Use layout: "vertical" on leaf team lists to prevent ultra-wide horizontal overflow.'],
    donts: ['Avoid rendering 200+ expanded nodes simultaneously; enable [collapsible]="true" with expanded: false on deep branches.'],
    a11yUseCases: ['Expose collapse/expand state via aria-expanded on subtree toggle buttons', 'Provide descriptive aria-labels for zoom controls'],
    keyboard: [
      { key: 'Tab / Enter', action: 'Activates zoom buttons and branch collapse toggles.' },
    ],
    ariaNotes: 'Zero JS DOM measurement makes NOrgChart render identically in Angular SSR and browser hydration.',
  },
  {
    slug: 'paginator',
    name: 'Paginator',
    symbol: 'NPaginator',
    selector: 'n-paginator',
    category: 'Data',
    summary: 'Standalone pagination bar with smart ellipsis windowing, rows-per-page selector, report templates, and clamped Jump-to-Page input.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/data-paginator--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Full Featured', id: 'data-paginator--full-featured' },
      { label: 'Compact', id: 'data-paginator--compact' },
      { label: 'Playground', id: 'data-paginator--playground' },
    ],
    sourceDir: 'packages/ui/src/paginator',
    usageCode: `import { NPaginator } from '@neuralangular/angular-ui';

<n-paginator
  [totalRecords]="1240"
  [(rows)]="rows"
  [(first)]="first"
  [rowsPerPageOptions]="[10, 20, 50, 100]"
  [showJumpToPage]="true"
  (pageChange)="fetchPage($event)"
/>`,
    scientificSpec: {
      heading: 'Constant-Width Ellipsis Window & Clamped Jump',
      summary: 'Computes a bounded O(pageLinkSize) token sequence with leading/trailing ellipsis so button bar width stays stable across 10,000+ pages.',
      metrics: [
        { label: 'Window Size', value: 'O(k) Tokens', note: 'Never explodes DOM width on large page counts' },
        { label: 'Differential', value: 'Jump-to-Page', note: 'Direct numeric page jump clamped to [1..pageCount]' },
        { label: 'SSR URL Sync', value: 'Offset-pure', note: 'Two-way [(first)] & [(rows)] map cleanly to queryParams' },
      ],
      invariants: [
        {
          title: 'Clamped offset safety',
          formula: '0 <= currentPage <= Math.max(0, Math.ceil(totalRecords / rows) - 1)',
          detail: 'Changing rowsPerPage resets first=0 and emits an atomic NPaginatorState event.',
        },
      ],
    },
    specs: [
      { prop: 'totalRecords', type: 'number', defaultVal: '0', description: 'Total dataset cardinality.' },
      { prop: 'rows', type: 'model<number>', defaultVal: '10', description: 'Items per page.' },
      { prop: 'first', type: 'model<number>', defaultVal: '0', description: 'Zero-based start offset.' },
      { prop: 'rowsPerPageOptions', type: 'number[]', defaultVal: '[]', description: 'Optional page-size dropdown choices.' },
      { prop: 'showJumpToPage', type: 'boolean', defaultVal: 'false', description: 'Adds direct Go-to-page numeric input.' },
      { prop: 'currentPageReportTemplate', type: 'string', defaultVal: "'{first}–{last} of {totalRecords}'", description: 'Supports {first}, {last}, {totalRecords}, {currentPage}, {totalPages}.' },
      { prop: 'compact', type: 'boolean', defaultVal: 'false', description: 'Reduced padding for embedded panels.' },
    ],
    tokens: ['--n-surface-2', '--n-border-1', '--n-gradient-primary-secondary', '--n-field-bg', '--n-font-mono'],
    classes: ['.n-paginator', '.n-paginator--compact', '.n-paginator__btn', '.n-paginator__page--active'],
    dos: ['Enable [showJumpToPage]="true" whenever datasets exceed 20 pages.'],
    donts: ['Avoid client-side slicing 50,000 rows in memory; bind (pageChange) to paginated API queries.'],
    a11yUseCases: ['Mark active page with aria-current="page"', 'Announce range updates politely via aria-live="polite"'],
    keyboard: [
      { key: 'Tab / Enter', action: 'Activates navigation buttons or submits Jump-to-Page input.' },
    ],
    ariaNotes: 'Wrapped in semantic <nav aria-label="Pagination"> with explicit button labels for First, Previous, Next, and Last.',
  },
  {
    slug: 'pick-list',
    name: 'PickList',
    symbol: 'NPickList',
    selector: 'n-pick-list',
    category: 'Data',
    summary: 'Dual-list transfer control with CDK Drag & Drop, independent source/target filters, live count badges, double-click quick transfer, and CVA.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/data-display-picklist--docs'),
    liveHeight: 380,
    liveStories: [
      { label: 'Design System', id: 'data-display-picklist--design-system' },
      { label: 'Playground', id: 'data-display-picklist--playground' },
    ],
    sourceDir: 'packages/ui/src/pick-list',
    usageCode: `import { NPickList } from '@neuralangular/angular-ui';

<n-pick-list
  sourceHeader="Available Scopes"
  targetHeader="Assigned Scopes"
  [filter]="true"
  [(source)]="available"
  [(target)]="assigned"
/>`,
    specs: [
      { prop: 'source / target', type: 'NPickListItem<T>[]', defaultVal: '[]', description: 'Two-way bound source and target lists.' },
      { prop: 'sourceHeader / targetHeader', type: 'string', defaultVal: "'Available' / 'Queue'", description: 'Panel headers with automatic live count pill.' },
      { prop: 'filter', type: 'boolean', defaultVal: 'false', description: 'Enables independent live search filters on both panels.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-field-bg', '--n-color-primary', '--n-font-mono'],
    classes: ['.nn-pick-list-wrapper', '.nn-pl-panel', '.nn-pl-hdr', '.nn-pl-item', '.nn-pl-count'],
    dos: ['Use PickList for explicit allowlist/role assignment where seeing both remaining and chosen sets matters.'],
    donts: ['Avoid PickList on narrow mobile screens without stacking; consider NTreeSelect or NListbox for compact forms.'],
    a11yUseCases: ['Support full transfer without drag-and-drop via explicit transfer buttons', 'Double-click provides fast mouse transfer alongside keyboard buttons'],
    keyboard: [
      { key: 'Space / Enter', action: 'Selects items or invokes transfer buttons.' },
    ],
    ariaNotes: 'Implements ControlValueAccessor ({ source, target }) and disables CDK drop groups automatically when form-disabled.',
  },
  {
    slug: 'timeline',
    name: 'Timeline',
    symbol: 'NTimeline',
    selector: 'n-timeline',
    category: 'Data',
    summary: 'Chronological event rail supporting vertical/horizontal layouts, left/right alignment, semantic statuses, and live pulsing running nodes.',
    heroTone: 'emerald',
    storybookPath: sb('/docs/app-patterns-timeline--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Activity Feed', id: 'app-patterns-timeline--activity-feed' },
      { label: 'Default', id: 'app-patterns-timeline--default' },
      { label: 'Compact', id: 'app-patterns-timeline--compact' },
    ],
    sourceDir: 'packages/ui/src/timeline',
    usageCode: `import { NTimeline, NTimelineItem } from '@neuralangular/angular-ui';

<n-timeline layout="vertical" density="comfortable">
  <n-timeline-item title="Build Verified" time="12:04" status="success" icon="check" />
  <n-timeline-item title="Canary Rollout" time="Running" status="running" icon="sparkles" [active]="true" />
</n-timeline>`,
    specs: [
      { prop: 'layout', type: "'vertical' | 'horizontal'", defaultVal: "'vertical'", description: 'Vertical rail or horizontal milestone strip.' },
      { prop: 'align', type: "'left' | 'right' | 'alternate'", defaultVal: "'left'", description: 'Rail alignment relative to event cards.' },
      { prop: 'density', type: "'comfortable' | 'compact'", defaultVal: "'comfortable'", description: 'Inter-event spacing density.' },
      { prop: 'status (item)', type: "'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'running' | 'pending'", defaultVal: "'neutral'", description: 'Semantic color & active pulse animation.' },
    ],
    tokens: ['--n-color-success', '--n-color-warning', '--n-color-danger', '--n-color-primary', '--n-space-5'],
    classes: ['.n-timeline', '.n-timeline--horizontal', '.n-timeline--compact', '.n-timeline-item', '.n-timeline-item--running'],
    dos: ['Use status="running" for active CI/deployment steps and status="success"/"danger" for immutable completed events.'],
    donts: ['Avoid horizontal timelines with more than 6 long-text milestones without horizontal scroll affordance.'],
    a11yUseCases: ['Render chronological sequences inside semantic <ol>/<li> markup', 'Hide purely decorative rail lines with aria-hidden="true"'],
    keyboard: [
      { key: 'Tab', action: 'Moves cleanly between interactive links or actions projected inside timeline items.' },
    ],
    ariaNotes: 'Uses native <ol> list semantics and semantic <time> elements for timestamps.',
  },
  {
    slug: 'tree',
    name: 'Tree',
    symbol: 'NTree',
    selector: 'n-tree',
    category: 'Data',
    summary: 'Hierarchical node explorer with smooth branch animations, subtree-expanding live search filter, and Expand All / Collapse controls.',
    heroTone: 'blue',
    storybookPath: sb('/docs/data-display-tree--docs'),
    liveHeight: 380,
    liveStories: [
      { label: 'Design System', id: 'data-display-tree--design-system' },
      { label: 'Playground', id: 'data-display-tree--playground' },
    ],
    sourceDir: 'packages/ui/src/tree',
    usageCode: `import { NTree, type NTreeNode } from '@neuralangular/angular-ui';

<n-tree [data]="files" [filter]="true" [showControls]="true" />`,
    specs: [
      { prop: 'data', type: 'NTreeNode<T>[]', defaultVal: '[]', description: 'Nested tree node hierarchy.' },
      { prop: 'filter', type: 'boolean', defaultVal: 'false', description: 'Enables live subtree-aware search filter.' },
      { prop: 'showControls', type: 'boolean', defaultVal: 'false', description: 'Shows Expand all / Collapse toolbar buttons.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-surface-2', '--n-color-primary-bright'],
    classes: ['.nn-tree', '.nn-tr-row', '.nn-tr-toggle', '.nn-tr-kids', '.nn-tree-toolbar'],
    dos: ['Enable [filter]="true" and [showControls]="true" on file explorers or permission trees with >15 nodes.'],
    donts: ['Use NTreeTable when each node also carries structured multi-column metrics (size, owner, status).'],
    a11yUseCases: ['Auto-expand matching ancestor branches during live search so filtered leaves are immediately visible'],
    keyboard: [
      { key: 'Tab / Enter', action: 'Activates toolbar filter and expand/collapse controls.' },
    ],
    ariaNotes: 'OnPush change detection keeps deep recursive trees responsive during search filtering.',
  },
  {
    slug: 'tree-table',
    name: 'TreeTable',
    symbol: 'NTreeTable',
    selector: 'n-tree-table',
    category: 'Data',
    summary: 'Multi-column hierarchical treegrid with flattened O(N) projection, subtree-preserving search, column sorting, multi-select, sticky headers, and CSV export.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/data-treetable--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Basic', id: 'data-treetable--basic' },
      { label: 'Playground', id: 'data-treetable--playground' },
    ],
    sourceDir: 'packages/ui/src/tree-table',
    usageCode: `import { NTreeTable, type NTreeTableColumn, type NTreeTableNode } from '@neuralangular/angular-ui';

<n-tree-table
  title="Workspace Bundle & SSR Audit"
  [columns]="columns"
  [value]="nodes"
  selectionMode="multiple"
  [filter]="true"
  [(selection)]="selectedKeys"
/>`,
    scientificSpec: {
      heading: 'Flattened TreeGrid Projection & Subtree Search',
      summary: 'Flattens nested NTreeTableNode trees into a single reactive <tbody> loop (zero nested tables), supporting column-aware sorting per sibling level and indented CSV export.',
      metrics: [
        { label: 'DOM Architecture', value: 'Flat <tbody>', note: 'Preserves exact column alignment across arbitrary depths' },
        { label: 'Differential', value: 'Search + CSV', note: 'Auto-expanding subtree search + exportCsv() with depth indent' },
        { label: 'ARIA Pattern', value: 'role="treegrid"', note: 'Per-row aria-level, aria-expanded & aria-selected' },
      ],
      invariants: [
        {
          title: 'Sibling-preserving sort invariant',
          formula: 'sort(nodes) recursively at every level',
          detail: 'Sorting a column reorders children within each parent branch without ever detaching children from their parent.',
        },
      ],
    },
    specs: [
      { prop: 'value', type: 'NTreeTableNode<T>[]', defaultVal: '[]', description: 'Nested row nodes with unique keys.' },
      { prop: 'columns', type: 'NTreeTableColumn[]', defaultVal: '[]', description: 'Column definitions with sortable and align options.' },
      { prop: 'selectionMode', type: "'none' | 'single' | 'multiple'", defaultVal: "'none'", description: 'Checkbox row selection mode.' },
      { prop: 'filter / showControls', type: 'boolean', defaultVal: 'false / true', description: 'Live search bar and Expand all / Collapse toolbar.' },
      { prop: 'stickyHeader / scrollHeight', type: 'boolean / string', defaultVal: "true / ''", description: 'Sticky table header inside scrollable container.' },
      { prop: 'exportCsv()', type: '() => string', defaultVal: '-', description: 'Exports currently visible hierarchy as indented CSV.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-border-0', '--n-border-1', '--n-color-primary-bright', '--n-font-mono'],
    classes: ['.n-tree-table', '.n-tree-table__toolbar', '.n-tree-table__tree-cell', '.n-tree-table__row--selected'],
    dos: ['Use TreeTable for bundle audits, BOM breakdowns, and nested budget/cost tables.'],
    donts: ['Do not omit unique node.key values; keys anchor expansion and selection across sorts and filters.'],
    a11yUseCases: ['Expose role="treegrid" with per-row aria-level and aria-expanded', 'Provide accessible Expand/Collapse button labels'],
    keyboard: [
      { key: 'Tab / Space', action: 'Moves across checkboxes, expand toggles, and sortable column headers.' },
    ],
    ariaNotes: 'Uses native <table> semantics augmented with WAI-ARIA treegrid attributes for screen-reader depth awareness.',
  },
  {
    slug: 'virtual-scroller',
    name: 'VirtualScroller',
    symbol: 'NVirtualScroller',
    selector: 'n-virtual-scroller',
    category: 'Data',
    summary: 'O(1) DOM virtualized viewport for 10,000+ rows with SSR-deterministic initial slicing, GPU translate3d positioning, lazyLoad, and live DOM pruning HUD.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/data-virtualscroller--docs'),
    liveHeight: 400,
    liveStories: [
      { label: '10,000 Rows', id: 'data-virtualscroller--ten-thousand-rows' },
      { label: 'Playground', id: 'data-virtualscroller--playground' },
    ],
    sourceDir: 'packages/ui/src/virtual-scroller',
    usageCode: `import { NVirtualScroller, NVirtualItemTemplate } from '@neuralangular/angular-ui';

<n-virtual-scroller
  [items]="telemetryEvents()"
  [itemSize]="44"
  [scrollHeight]="320"
  [ssrInitialCount]="12"
  [showStats]="true"
  (lazyLoad)="onRangeChange($event)"
>
  <ng-template nVirtualItem let-row let-idx="index">
    <div>#{{ idx + 1 }} — {{ row.route }}</div>
  </ng-template>
</n-virtual-scroller>`,
    scientificSpec: {
      heading: 'SSR-Deterministic Windowing & O(1) DOM Complexity',
      summary: 'Renders an exact ssrInitialCount slice during Angular SSR so HTML is never empty or mismatched, then switches seamlessly via afterNextRender to GPU translate3d windowing.',
      metrics: [
        { label: 'DOM Complexity', value: 'O(H / itemSize)', note: '~18 DOM nodes for 10,000+ records (99.8% pruned)' },
        { label: 'Differential #1', value: 'SSR Slice', note: 'ssrInitialCount guarantees zero blank SSR shell or hydration mismatch' },
        { label: 'Differential #2', value: 'Pruning HUD', note: 'Optional [showStats] telemetry bar showing live DOM savings' },
      ],
      invariants: [
        {
          title: 'Strict containment & zero layout reflow',
          formula: 'offsetY = start * itemSize; totalHeight = items.length * itemSize',
          detail: 'CSS contain: strict and transform: translate3d(0, offsetY, 0) keep scrolling on the compositor thread at 60/120fps.',
        },
      ],
    },
    specs: [
      { prop: 'items', type: 'ReadonlyArray<T>', defaultVal: '[]', description: 'Full dataset array (tested to 100k+ items).' },
      { prop: 'itemSize', type: 'number', defaultVal: '44', description: 'Fixed row height in pixels.' },
      { prop: 'scrollHeight', type: 'number', defaultVal: '320', description: 'Viewport height in pixels.' },
      { prop: 'overscan', type: 'number', defaultVal: '5', description: 'Extra buffer rows rendered above/below viewport.' },
      { prop: 'ssrInitialCount', type: 'number', defaultVal: '12', description: 'Exact row count rendered during SSR before hydration.' },
      { prop: 'showStats', type: 'boolean', defaultVal: 'false', description: 'Displays live DOM window & pruned % telemetry HUD.' },
      { prop: 'scrollToIndex(i)', type: '(index: number) => void', defaultVal: '-', description: 'Programmatically scrolls viewport to any row index.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-border-0', '--n-border-1', '--n-color-primary-bright', '--n-font-mono'],
    classes: ['.n-vscroll', '.n-vscroll__hud', '.n-vscroll__viewport', '.n-vscroll__content', '.n-vscroll__row'],
    dos: ['Use VirtualScroller for live log tails, 10,000-row telemetry streams, and massive catalog lists with uniform row heights.'],
    donts: ['Avoid variable-height wrapped paragraphs inside fixed itemSize rows; set itemSize to accommodate the tallest row.'],
    a11yUseCases: ['Preserve role="list" and role="listitem" semantics across virtualized slices', 'Render ssrInitialCount rows on SSR so crawlers and initial paint see real data immediately'],
    keyboard: [
      { key: 'PageUp / PageDown / Wheel', action: 'Scrolls smoothly through the virtual spacer while recycling DOM rows.' },
    ],
    ariaNotes: 'Zero browser globals accessed prior to afterNextRender; fully compatible with Angular 22 incremental hydration.',
  },
];
