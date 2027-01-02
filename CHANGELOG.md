# Changelog

Record user-facing changes and important delivery updates under **Unreleased**.

## Unreleased

### Added

- **Site:** Seven new pages explain how to edit a flow, its connections, its shapes, its lanes, its layouts, its images and files, and its tables and classes, with live examples and their code.
- **Site:** A new page explains the CLI and all its options, and the first step of Get Started is now `npm create neural-angular`.
- **Mobile starter:** `templates/mobile-starter` is an Angular app with tabs, a list, a detail screen, a form, theme settings, and Capacitor for Android. The site has new guides to use it and to release an app on Android.

- **Angular API (experimental, not on npm):** `@neuralangular/angular-api` defines an HTTP operation once and uses it in Express and in Angular, with types and with checks of the data on both sides. It has reads with `apiResource`, writes with `apiMutation`, business errors, protected operations, and test data. `docs/api/migrate-from-express.md` moves one Express route and goes back.
- **Angular API:** `neural-api` finds the routes, and writes their registry and a catalog. With `--openapi` it also writes an OpenAPI 3.1 document. A page can read its API without HTTP while it renders, and a contract with `public: true` is not requested again by the browser.

### Security

- The workspace builds and tests with Angular 22.3.3 and Astro 7.5. Angular 22.0.1 has published vulnerabilities in server rendering. Apps that use Angular SSR or Adapters need Angular 22.2.1 or later, or 21.2.25 or later on Angular 21.

### Improved

- Added release workflows with npm Trusted Publishing (OIDC) for Angular Mobile, Flow, Charts, Editor, and MCP.
- A manual run of any release workflow no longer publishes by default. Set `dry_run` to `false` to publish. Release tags still publish.
- **Blocks:** The 36 blocks work with the keyboard and with screen readers, fit on a phone, and show their errors next to the field. The focus goes to the title when a step changes or a row goes away. `nx run site:test-blocks` tests them in a browser.
- **Blocks:** Prices, promo codes, sample answers and people are no longer inside the blocks. Each block that needs a server gets a function that returns a promise, and shows an error with another try if it rejects. If you copied one of these blocks before, the new version needs these inputs: `models` and `respond` in `ai-chat`; `models` and `run` in `prompt-playground`; `sync` in `rag-sources`; `dictate` in `voice-composer`; `gateway` in `api-keys`; `remove` in `confirm-modal`; `plans` and `changePlan` in `billing-page`; `findPromo` in `cart`, and `rates` for its tax and shipping; `deliveries` and `place` in `checkout`; `pricing` in `subscription-builder`; `columns` in `comparison-table`, with `values` in each row; `headline` in `hero`; `headline` and `join` in `launch-landing`; and `NBreadcrumbItem` objects in the `breadcrumb` of `page-header`.
- **Blocks:** `kanban-board` moves tasks with drag and drop, `data-table` sorts in both directions, `eval-scorecard` separates failures from regressions, `billing-page` asks before it changes the plan, and `product-detail` only offers the variants that exist.
- **Blocks:** The block templates keep their state private and change it through methods. The views call `selection.search()`, `report.selectPeriod()` and `store.showArchived()` instead of writing a signal, and `SignInFacade` and `RegistrationStore` expose `state`, `pending` and `error` as read-only signals. `docs/architecture/state.md` describes the state pattern and when to use each block's variant.

## MCP 0.3.1

### Added

- The API of Angular UI 0.7.0, with `NNavbar`. The design rules, the blueprint of the landing page and the search recommend it for the navigation of a site.

## CLI 0.5.1

### Changed

- `neural new`, `neural init` and `npm create neural-angular` install Angular UI 0.7.0.

## Angular UI 0.7.0

### Added

- **Navbar:** `NNavbar` and `NNavbarItem` are the main navigation of a site or app. Put `n-navbar-item` on links with `routerLink` or `href`. The navbar finds the link of the current URL without `routerLinkActive`, also on the server and with `withHashLocation()`. If several links match, only the closest one is the current one.
- **Navbar:** The indicator slides from one link to the next, as a line or as a pill. It does not slide with `prefers-reduced-motion`.
- **Navbar:** A bar of 640px or less moves its links to a menu, which closes with Escape, with a press outside of it or when the page changes. `[collapsible]="false"` keeps the links in the bar.
- **Navbar:** With buttons and `active` it also changes views that have no URL.
- The token `--n-navbar-height`.

## Angular Scheduler 0.1.0

The first version of `@neuralangular/angular-scheduler`, a calendar of events for Angular. The site has a guide with 23 live examples, each one with the code that runs.

### Added

- Month, week, day, agenda, year and timeline views. Use `<n-scheduler>`, or choose its parts with `<n-scheduler-root>`. A side panel has a small month, the categories and the resources.
- Rooms, people or machines can be the resources of the events, in rows or in columns, with groups that close and a filter. The timelines stay fast with thousands of them.
- Time zones, all-day events, events of several days, business hours, and a second time zone next to the hours.
- People create events from a day or an hour, and move and resize them with the mouse, touch or the keyboard, one or several together, also from the list of the events that do not fit in a day. You set the steps, the limits, the overlaps and your own rules.
- Events that repeat with the rules of iCalendar, with days to skip and other days out of the rule. People change one of them, the following ones or all.
- Blocked time, time to book with a number of places, and marks for the events at the same time.
- Categories with colors that people show or hide. Your actions are in a context menu, in the details and with keys.
- Search, undo, a new title in its place, letters to change the view, and swipes on a phone.
- Import and export of iCalendar, CSV and JSON, and `print()` with the paper, the margin and the title that you choose.
- Three styles of events, 13 templates, texts in English and Spanish, and dates of other calendars, such as the Persian or the Japanese one.
- Keyboard for every action, names and roles for screen readers, right to left and server rendering. Its tests run in Chromium, Firefox and WebKit.

## MCP 0.3.0

### Added

- The server knows Angular Scheduler, with its own domain, `scheduler`, and a recipe of a team calendar.
- The API of Angular Flow 0.16.0, with its entry points for layouts, export and notations.

### Fixed

- The answers import each symbol from its entry point, such as `@neuralangular/angular-flow/layouts`, and the validators say when the entry point is wrong.

## CLI 0.5.0

### Added

- `neural add scheduler` installs Angular Scheduler with its styles.

### Changed

- `neural add flow` installs Angular Flow 0.16.0.

## Angular Flow 0.16.0

It includes versions 0.10 to 0.15, which were not published on npm.

### Added

- `<n-flow-context-menu>` shows the actions of a node, a connection or the canvas with the right button, a long press, Shift+F10 or the menu key. `[commands]` adds your own actions to the menu and the keyboard, and changes the keys and texts of the ones that the flow has. `runCommand()` runs them from your code.
- Align, distribute and change the stack order of the selected nodes, from the menu, the keyboard, or with `alignSelected()`, `distributeSelected()` and `reorderSelected()`.
- Copied nodes go to the clipboard of the system, so you can paste them in another canvas, tab or window. `paste()` also takes a position.
- Nodes and connections with `deletable: false` cannot be deleted in the editor. The selection area also selects the connections that are inside it, and Escape cancels a drag or a resize.
- People can move the parts and the points of a connection with the mouse, touch or the keyboard. `Tab` goes through the parts of the selected connection, and the arrows move them.
- Connections have texts at their ends (`startLabel`, `endLabel`) and a position for the one on the line (`labelPosition`). A double click or `F2` opens a field to write them on the canvas, unless you set `[editableLabels]="false"`.
- Ten ends for the connections, such as a triangle, a diamond or a crow's foot, and `strokeDash` and `lineCap` for the line. The canvas layer and the SVG export draw them too.
- `type: 'tree'` joins the connections that leave the same port in one trunk, for organization charts.
- `maxConnections` limits a handle, `[allowCycles]="false"` refuses cycles, and `[approveConnection]` accepts or refuses a connection, also after asking a server.
- Nodes of type `shape` have sixteen shapes, a `fill`, and the width and the dashes of their line. `[shapes]` adds your own SVG symbols, and a port can be on any side with `position`.
- `<n-flow-palette>` has the shapes and the nodes of your application. People drag them to the canvas, add them with a click or a key, or draw them with the size that they want. From your code, use `insertItem()` and `startDrawing()`.
- `<n-flow-properties>` changes the data, the look, the place and the size of the selected nodes, and the texts, the route, the ends and the line of the selected connections. `updateNodes()` and `updateEdges()` change several of them in one step to undo.
- A node of type `lanes` has rows or columns, and phases across them. The nodes that people drop on a lane stay in it. People name, order, resize, color, add and delete the lanes with the mouse, touch or the keyboard, or you do it with `changeLanes()`.
- `[(layers)]` and `<n-flow-layers>` show, hide, lock and order layers of nodes and connections.
- `<n-flow-search>` finds nodes and connections by their texts with `Ctrl` or `Cmd` + `F`, and `<n-flow-outline>` is the diagram as a list for the keyboard and screen readers.
- Tree, mind map, radial, force, grid and timeline layouts in `@neuralangular/angular-flow/layouts`. With `[layouts]`, people choose one in the controls or in the context menu. They arrange the whole graph or what is inside a group, and can run in a worker with `createWorkerLayout()`.
- Connections with `floating` leave from the side that looks at the other node.
- `<n-flow-export>` saves the flow as PNG, JPEG, SVG or JSON from the controls. The image has your own nodes as they look, also the ones out of view. `exportFlowImage()` makes it from your code. They are in `@neuralangular/angular-flow/export`.
- People print a flow on several sheets, with a preview, the paper, the orientation and the number of sheets. `printFlow()` prints it from your code, and `getPrintLayout()` says how the sheets divide it.
- `load()` opens a saved flow in one step to undo, and says what is wrong in it. With `repair`, it opens what is right. `parseFlow()` does it without a canvas, and `toObject()` now has a `version`.
- Your own buttons can go inside `<n-flow-controls>`.
- Tables and UML classes, with connections from field to field. People write, move, add and delete their fields on the canvas with the mouse, touch or the keyboard, or you do it with `changeRecord()`. They are in `@neuralangular/angular-flow/notations`, with `N_FLOW_RELATIONS` for the ends of each relation.
- Twenty-two symbols of BPMN for the shapes and the palette. They are drawings, without the rules or the XML of BPMN. A shape can have its text above or below it with `textSide`.
- Four more ends for the connections: one, zero or one, one or many, and zero or many.

### Changed

- A `smoothstep`, `step` or `smart` connection with waypoints keeps its right angles. `addEdgeWaypoint()` without an index puts the point in its place on the line. `getSmartPath()` also returns the `area` that it depends on.
- `autoLayout()` returns a promise, and its second argument is now the option `fitView`. It moves each group with what is inside it, and removes the points of the connections that move. `cancelLayout()` stops it.
- Moving a node only calculates the routes that it affects. In our test with 500 nodes and `smart` routes, a step went from 170 to about 1 ms.
- With `[onlyRenderVisibleElements]`, a graph with 5000 nodes opens in about 0.3 seconds in our test. Before, it took 6.
- The toolbar of a shape has two buttons, for the shape and for the color, which open their options. `markerStart` and `markerEnd` accept `'none'`.
- `paste()` returns a promise. `selectNodesInFlowRect()` is now `selectInFlowRect()`. `getWaypointPath()` takes an object with its options. `updateNodeData()` adds an undo step, unless you pass `{ history: false }`. A selected node with a `zIndex` keeps its place in the stack.

### Fixed

- Copying, duplicating or deleting a group includes all its content, also with groups inside groups. Ungrouping a group that is inside another one keeps its nodes in place.
- `fitViewOnInit` fits the graph again if the canvas changes its size before the view moves, such as when the styles load late.
- The connections inside a group are in front of it, so people can see and select them.
- A curved connection with waypoints is still a curve, and its copies move their waypoints with them.
- The SVG export shows the waypoints of the connections, and hides the content of the closed groups.
- A group that was saved closed opens with its own size.
- Changes of the data of a node can be undone.
- A node from the quick add menu no longer takes the `id` of a node that was already in the graph.

## CLI 0.4.0

### Fixed

- An app with SSR answered 400 to every page when you started its server, also on `localhost`, because Angular does not allow any host by default. Now it answers to `localhost`, and to the domains in `NG_ALLOWED_HOSTS`.

### Changed

- With SSR, `neural new` and `npm create neural-angular` write a server with [Hono](https://hono.dev) instead of Express. It uses the standard `Request` and `Response`, and has security headers, long cache for the files of the build, and `GET /api/health`.

### Added

- With SSR, the CLI asks where you will deploy the app: a Node.js server or Vercel. You can also use `--deploy node` or `--deploy vercel`. For Vercel, the app has the same server and its settings in `vercel.json`, so you only import the repository.
- With SSR, the app has `@neuralangular/angular-ssr`: cache rules for each page, hydration that does not keep private data, and variables that the server checks when it starts. A page shows how to read data of the API on the server, without a request over the network.

## Angular SSR 0.5.0

### Added

- `provideNeuralLocalApi()` lets the pages read the API of their own server inside the process while they render. Before, the server called itself over the network, which fails in a protected preview.

### Changed

- `rxjs` is now a peer dependency. Angular already needs it.

## Angular Adapters 0.4.0

### Fixed

- `neural-vercel-build` works inside `vercel build`, and so in the builds of Vercel. Before, it refused to write in the folder that Vercel had just made.
- The scripts that Angular names with small letters, such as `chunk-BBZp0cXo.js`, have the long cache too.

### Added

- `createNeuralVercelHandler()` runs a server that uses `Request` and `Response`, such as Hono, in a Vercel Function.
- `createNeuralVercelEngineOptions()` gives Angular the domains and the proxy headers of Vercel.
- The prerendered pages have security headers. Vercel sends those pages without your server. Change them with `--header`, or with `pageHeaders`.

### Changed

- The deployments also answer to the domain of their branch, `VERCEL_BRANCH_URL`.

## CLI 0.3.0

### Added

- `neural new`, `npm create neural-angular` and `neural init` ask which AI agents you use: Claude, GPT (Codex), Cursor or Antigravity. You can choose several, or use `--agents claude,cursor`. They write the rules of Angular and Neural Angular in `AGENTS.md`, and add the MCP server to the settings that each agent has in the project. They keep the rules and servers that you already have.

## MCP 0.2.2

### Fixed

- `audit_ui` no longer asks for `ChangeDetectionStrategy.OnPush`, which is the default from Angular 22. Now it only warns about components that turn it off.

## CLI 0.2.1

### Fixed

- The CLI now asks for the versions of the Neural Angular packages that it was made with. Before, pnpm installed an older Angular UI when the last version had less than a day.

## MCP 0.2.1

### Fixed

- For projects without Angular UI, the server now describes version 0.6.0. It still described 0.5.0, with `NECharts`, which no longer exists.

## Angular UI 0.6.0

### Breaking changes

- **Icons:** `NIcon` uses [ng-icons](https://ng-icons.github.io/ng-icons/) instead of `@lucide/angular`. Install `@ng-icons/core` and `@ng-icons/lucide`, and remove `@lucide/angular`. The names of the icons are the same.
- **Icons:** `extra` in `provideNeuralIcons()` is now an object with a name and an SVG for each icon, such as `{ rocket: lucideRocket }`. It accepts the icons of any ng-icons pack and your own SVG. `defineNeuralIcon()` is gone.
- **Charts:** `NECharts` is gone, and Angular UI no longer needs `echarts`. Use `NChart` of `@neuralangular/angular-charts`.

### Improved

- `ng serve` shows the first page of a new app much sooner. Before, the browser had to read the 2,217 components of `@lucide/angular`, which took more than 10 seconds.

## CLI 0.2.0

`@neuralangular/cli` and `create-neural-angular` now share the version.

### Added

- `neural new` and `npm create neural-angular` can add Tailwind CSS, with a question or with `--tailwind`. It also works in apps with SCSS, and its classes use the colors of the theme.
- New apps have a complete start page, with the chosen theme, components to try and the next commands. It has its own folder, `src/app/welcome`, so it is easy to delete.

### Improved

- New apps no longer install ECharts, unless you add Charts or Editor.
- New apps warn about the size of the first load from 750 kB instead of 500 kB. The limit that stops the build is still 1 MB.

### Fixed

- The README of the CLI no longer says that Nx workspaces are not supported. The CLI has supported them since 0.1.0. For the apps whose build target comes from an Nx plugin, it links to the manual setup.

## CLI 0.1.0

The first version of `@neuralangular/cli` and `create-neural-angular`.

### Added

- `neural init` sets up Angular UI in an Angular 22 app. It asks for CSS or SCSS and for a theme, with a sample of its colors, and shows the changes before it applies them. `--dry-run` only shows them, and `--yes` runs without questions.
- `neural add` adds Charts, Flow, Editor or Mobile to an app, with the styles, providers and packages that they need. `neural doctor` finds what is missing in the setup, and prints the commands that fix it.
- `neural block` copies any of the 36 blocks to an app, with the shared files that it uses, and keeps the files that you have changed. `neural theme` changes the theme of an app or creates one step by step, and offers colors that are easier to read when the contrast is low.
- `npm create neural-angular`, or `neural new`, creates an Angular 22 app with Angular UI, a theme and the packages that you choose, with one install.
- The CLI works in Nx workspaces. It finds the Angular apps in the `project.json` files, and saves its changes there.

## Angular Flow 0.9.1

It includes 0.9.0, which was not published on npm.

### Fixed

- The connections, handles, minimap, selected and hovered nodes, subflows and quick add use the accents of the theme instead of a fixed blue and violet. In the default light theme, they are darker and easier to see. The minimap has a new `--nf-minimap-group` token. The backgrounds, borders, texts, buttons and shadows also follow the theme in both modes. In the light mode, the buttons show the pointer over them. The colors of the types and states stay the same. The name of each connected person, next to their cursor and on their nodes, is white or black, whichever is easier to read over their color.

## Angular Editor 0.6.1

It includes 0.6.0, which was not published on npm.

### Fixed

- The keyboard scrolls the flows, diagrams and formulas that are wider than the document, and the code in read-only mode.
- With the `auto` theme, the light mode uses the colors of the page, as the dark mode did, so its default accent goes from indigo to violet. The charts use the accents, texts and lines of the editor theme, and change with a custom theme. The text over the accent, and over the color of each connected person, is white or black, whichever is easier to read.

## Angular Charts 0.3.1

### Fixed

- The zoom slider uses the first color of the palette. `NRankedBarCard` goes from the tertiary to the primary color of the theme, so its default colors no longer start with pink.

## MCP 0.2.0

### Added

- `get_design_rules` returns the design tokens and the rules for layout, states, accessibility, SSR and Angular.
- `get_page_blueprint` returns the structure of common pages, with the components for each part and a checklist.
- `design_theme` creates a theme with `defineNeuralTheme()` and checks the contrast of its colors.
- `audit_ui` checks a component for its API, tokens, accessibility, SSR safety and Angular idioms.
- The prompts `blueprint-page`, `blueprint-theme` and `blueprint-audit` guide an agent through each of these tasks.
- `get_project_context` also returns the theme, the motion, Tailwind, SSR and the routes of the project.

## Angular SSR 0.4.0

### Breaking changes

- `provideNeuralServerRendering()` no longer exists. Use `provideServerRendering(withRoutes(serverRoutes))` from Angular with `provideNeuralServerRuntime()`.

## Angular Adapters 0.3.0

### Breaking changes

- Node 22.15 or later is required. Before, it was 22.12.

### Added

- `neural-verify` reads the catalog of a typed API, with `catalog` in `neural.verify.json`. It checks the status, the data and the 401 of each operation, and lists the ones that it could not check. It never sends a write that has no sample.
- It works with Angular SSR 0.3 and 0.4.

## Angular UI 0.5.0

### Breaking changes

- **Forms:** The `maxlength` input of `NInput` and `NTextarea` is now `maxLength`, like in `NPromptInput` and in Signal Forms.
- `align` in `NDivider` and `NTimeline`, `controlsPosition` in `NOrderList` and `thumbnailsPosition` in `NGallery` use `start` and `end` instead of `left` and `right`.
- Drawers and toasts without a position appear at the `end`. From left to right, it is the same side as before.
- `connectedPositions()`, `connectedSide()` and `resolveDialogPositionStrategy()` need the direction of the text, `'ltr'` or `'rtl'`. `resolveDrawerPositionStrategy()` only accepts sides of the screen.
- `NAvatar` no longer has the `shape` input, because it is always a circle, nor the `busy` status. Use `active`.

### Added

- **Signal Forms:** Every field works with `[formField]`. It shows its first error after the person leaves it, with your message or with a translated text, and `focusBoundControl()` moves the focus to its control. The `min`, `max` and `maxLength` of the form reach the field.
- **Forms:** `readonly` in every field, such as `NSelect`, `NCheckbox` or `NDatePicker`. The field takes the focus, but its value cannot change. Before, only `NInput`, `NTextarea` and `NRating` had it.
- **High contrast:** Every component works with the contrast themes of the system, such as those of Windows. The focus, the selection, the errors and the values stay visible. The rules come with `styles`, or alone in `styles/high-contrast`. Before, `NSwitch`, `NSlider` and `NProgress` were invisible.
- **Right to left:** Every component works from right to left with `dir="rtl"`, in the page or in one part of it. The layout, the arrow keys, the swipes, the arrows and chevrons, and the panels follow it. Numbers, codes and shortcuts keep their order.
- `start` and `end` in the positions of drawers, dialogs, toasts, tooltips, popovers and `NSpeedDial`, `flipRtl` in `NIcon`, and `--n-dir` for your own styles.
- **Expressive:** `NButtonGroup` joins buttons, `NFloatingToolbar` has the actions for the content next to it and works with the arrow keys, `NWavyProgress` is a progress bar with the shape of a wave, `NMorphLoader` turns one shape into the next, and `NShape` draws eight shapes. `nExpressiveMorph` changes the corners of your own buttons with a spring.
- `NFabMenu` opens a list of actions from a floating button, and `nMotionScope` changes the springs of one part of the page.
- `selected` in `NButton` turns it into a toggle, and `expressive` changes its corners while it is pressed or selected.
- `motionScheme` in `provideNeuralTheme`, and `setMotionScheme()` in `NeuralThemeService`, use springs in the transitions of every component. `generateNeuralSpringLinear()` creates your own.
- `NDatePicker` marks today with a line.

### Fixed

- `defineNeuralTheme()` derives the gradients from the colors of the theme. Before, the main button, the borders of the cards and other parts stayed blue and violet in a custom theme. White text on them has a contrast of at least 4.5:1.
- A theme from `defineNeuralTheme()` without a `tertiary` color uses `secondary` in its place, instead of the default pink.
- Shadows, glows, selected and hovered rows, `NKnob`, `NSpinner`, `NProgressRing` and the charts of the cards use the accents of the theme instead of a fixed blue and violet. `NAlert` with `info` uses `--n-color-info`. In the default light theme, some of these tints are slightly darker.
- **Forms:** `NInputNumber` and `NKnob` compile with `[formField]`.
- `n-tabs` works when its tabs or panels come from `@for` or `@if`. Before, it could throw `NG0950` and leave the page empty.

## Angular Charts 0.3.0

It includes the changes of 0.2.0, which is not on npm.

### Added

- **Data:** The x axis of `<n-chart>` can have dates and numbers, and `xAxisType` chooses it. `horizontal` draws bars from left to right, `secondaryYAxisName` names the second axis, and `valueFormat` writes the values. `showValues` in `<n-chart-series>` writes them next to the bars.
- **Accessibility:** The arrow keys read the values of a chart, and screen readers get the data as a table. `patterns` adds a pattern to each color.
- **Languages:** `provideNChartsMessages()` changes every text, and `N_CHARTS_MESSAGES_ES` has them in Spanish. Numbers and dates follow `LOCALE_ID`.
- **3D (experimental):** `<n-chart-3d>` draws your data with `values`, `places` and `routes`, shows the value under the pointer, and works with the keyboard. Without WebGL2, it draws the same chart with less detail.
- `downloadImage()` and `highlightPoint()` in `NChart`. `options` accepts a function that gets the colors of the theme, and `loadModules` in `provideNeuralCharts()` adds more ECharts modules.
- `valueFormat`, `headingLevel`, `theme` and `nChartCardAction` in the cards, `formattedValue` in the parts of `NRingQuotaCard`, and `labels` in the periods of `NActivityMatrixCard`.

### Changed

- The wheel zooms a chart or a 3D chart with Ctrl, so it does not stop the scroll of the page. A 3D chart also zooms with the wheel after a click.
- The bands and reference lines of `<n-chart>` have their own series, after yours. `optionOverrides` merges the series, axes and other lists by position, instead of replacing them.
- `exportDataUrl()` fills the background with the color of the theme. Pass `{ background: 'transparent' }` to leave it out.
- The periods of `NActivityMatrixCard` are buttons with `aria-pressed`, instead of tabs.

### Improved

- Raw ECharts `options` have the texts, lines and colors of the theme in `<n-chart>`.
- A change of data or theme no longer creates the chart again. The values move to the new ones, and the hidden series and the zoom stay.
- A 3D chart draws only when something moves and it is on screen, and it does not turn by itself with reduced motion.

### Fixed

- `<n-chart>` respects a `height` of less than 160px, and gets smaller with its container.
- Without a theme on the page, a chart on a light background can be read.
- Values without `categories` are drawn. A reference line that is higher than the data is visible, and it stays when the legend hides a series.
- In a stack of bars, only the last one has rounded corners.
- Raw options also respect reduced motion.
- If ECharts cannot be loaded, the chart says so and has a button to retry. Before, it stayed empty.
- `exportDataUrl()` returns the type that you ask for with both renderers.
- A chart that leaves its `syncGroup` is no longer connected to it.
- `NRankedBarCard` draws values of less than 1 with their real size, and no bar for 0. Two rows can have the same name.
- The `title` of the charts and cards no longer appears as a tooltip of the browser.

## Angular Flow 0.9.0

### Added

- **Keyboard:** Press C to connect the selected node and E to move through the connections. Enter goes into the controls of a node, and the arrow keys resize it from its corners. Ctrl+X cuts.
- **Pointer and touch:** Two fingers zoom the canvas. `panOnScroll` moves it with the wheel. A drag that reaches the edge moves the canvas, which `autoPan` turns off.
- **Languages:** `provideNFlowMessages()` changes every text and announcement, and `N_FLOW_MESSAGES_ES` has them in Spanish. Times, sizes and costs follow `LOCALE_ID`.
- `revealNode()` and `cutSelected()` in `NFlowComponent`, and a speed button in `NFlowExecutionBarComponent`.

### Changed

- Tab leaves the canvas after the last node, instead of starting again. A node is a labelled group, without `aria-selected`, and a handle is an image instead of a button. The canvas says which node is active with `aria-activedescendant`.
- The labels and payload chips of the connections, and the telemetry of the nodes, react to `click` instead of `pointerdown`. The buttons of `NFlowControlsComponent` use `aria-disabled` instead of `disabled`, so they keep the focus.
- A locked canvas also ignores undo, layout and quick add.
- The signals of `NFlowStore` are read-only, and the `NFlowStoreSignal` type no longer exists. Change the state with `configure()`, `setNodes()` and the other actions.

### Improved

- The canvas moves to show the node that receives the focus. The wheel scrolls the content of a node before it zooms. The minimap keeps its scale during a drag.
- `NFlowQuickAddComponent` takes the focus when it opens and returns it when it closes. `NFlowPayloadInspectorComponent` closes with Escape and says when it cannot copy.
- With `canvasEdgeLayer`, connections can be selected and edited, and follow the colors of the theme.

### Fixed

- Connections can be moved to another node. Before, the handle of the node covered the grip.
- Handles, resizers and toolbars inside `nFlowNodeTemplate` know their node.
- The keys that people press in a field or button inside a node no longer move or delete the node.
- Deleting a group also deletes the groups inside it and their nodes. Moving a node with the keyboard respects its group, and several presses are one undo step.
- The replay of `NFlowExecutionBarComponent` stops at the last step. The bar no longer covers the controls and the minimap.
- The status texts of the replay bar, the inspector and the graph diff can be read in the light theme.
- `NFlowTriggerNodeComponent` says that it is not configured, instead of showing an invented schedule or path.

## Angular Editor 0.6.0

### Added

- **Forms:** `NEditorFormsDirective`, in `@neuralangular/angular-editor/forms`, connects the editor with `formControl`, `formControlName` and `ngModel`.
- **Languages:** `provideNEditorMessages()` changes every text, and `N_EDITOR_MESSAGES_ES` has them in Spanish.
- **Links:** Ctrl+K, the toolbar and the selection bar open a form to add, change, open or remove a link.
- **Keyboard:** Alt+F10 goes to the toolbar, Alt+Shift+↑ and ↓ move a block, and Ctrl+Alt+M comments on the selection. In a code block, Tab indents and Ctrl+Enter continues below it.
- **Find and replace:** The matches are marked in the document, with options for upper case and whole words. It finds text that has several formats.
- `ariaLabel` and `(imageUploadError)` in `<n-editor>` and `<n-editor-root>`.
- `buildStandaloneExportHtml` has `lang`, `drawnTheme` and `renderBlock`, and comments can be opened again after they are resolved.
- `createFetchSseAiProvider` reads the formats of OpenAI and Gemini, and says why the server failed.

### Changed

- `/` and `@` show the best match first, and ignore accents. The commands have groups.
- Without `aiProvider`, the editor does not show the AI actions, and without `mentions`, `@` has no menu. Before, they answered with a sample text and showed invented people. For demos, pass `createDemoNeuralAiProvider()` and `DEFAULT_NEURAL_MENTIONS`.
- Mermaid diagrams run in strict mode, so they cannot have HTML labels or links that run code.
- The colors of the small texts and buttons have more contrast in the six themes.
- The Yjs bridge gives the text of the room when it connects. Before, the editor waited for the next change.
- The editor has a limited height, between 560px and 760px, and the document scrolls inside it, as do the outline and the comments. Before, the editor grew with the document. Set `height` in `.n-ed-workspace` to change it.
- Inline code uses the text color with a border, instead of the accent color, and does not wrap. The headings, the text and the side panels have new sizes and spacing.

### Fixed

- The menus of `/` and `@` stay inside the editor when the cursor is near its top or bottom.
- Some Markdown stopped the page, such as a line with only `:::`. Nested lists, links with symbols, text such as `@angular/core`, line breaks and mixed formats are the same after saving and opening a document.
- Changes from other people no longer move the cursor or enter your undo history. Two people can write in the same paragraph with Yjs, and who joins a room of `createBroadcastChannelCollabAdapter` gets the document.
- A read-only document cannot be changed from the toolbar, the menus, the blocks or the shortcuts.
- The `.html` and PDF files have the formulas, diagrams and charts drawn, instead of their source.
- A diagram, chart or flow with an error says so and keeps its source, instead of showing sample data.
- The AI panel keeps the paragraphs of the answer, and Stop cancels the request.
- An image that cannot be uploaded is no longer saved inside the document.
- The menus, the panels and the toolbar work with the keyboard and with screen readers. On a phone, the toolbar is one row that scrolls.

## Angular UI 0.4.0

### Added

- **Your own themes:** `defineNeuralTheme` creates a theme from a few colors. Pass it in `themes` of `provideNeuralTheme`, or add it later with `registerTheme()` of `NeuralThemeService`. `customThemes` and `activeCustomTheme` say which ones exist and which one is on, and `serializeNeuralThemeToCss` writes a theme as CSS.
- **Your own icons:** `provideNeuralIcons` accepts more Lucide icons and your own SVG icons in `extra`, which `defineNeuralIcon` creates. Set `includeDefaults` to `false` to leave out the icons of the library. `NIcon` has `spin`, and accepts an SVG as its content.
- **Angular UI forms:** `ariaLabel` in `NInput`, `NTextarea`, `NSelect`, `NInputNumber`, `NSlider`, `NPassword`, `NCascadeSelect`, `NTreeSelect`, `NInputTags`, `NListbox`, `NSelectButton` and `NToggleButton`, for fields without a visible label.
- `NInput` accepts `name`, `autocomplete`, `inputmode` and `maxlength`. `NTextarea` accepts `name` and `maxlength`, which shows a counter. `NPassword` accepts `autocomplete`, for sign-in forms.
- `NCheckbox` has `indeterminate`, `NKnob` has `step`, and `NColorPicker` has `swatches`.
- `NFloatLabel` works with a `<textarea>`, `NIconField` accepts a `<button nInputIcon>`, and `NInputGroup` accepts selects and the other fields.
- **Angular UI overlays:** `ariaLabel` in `NDialogComponent`, `NDrawerComponent` and `NPopoverComponent`, and in the config of `NDialogService`, `NDynamicDialogService` and `NDrawerService`, for panels without a title.
- `NConfirmDialog` and `NConfirmPopup` have `defaultFocus`, which chooses the button that has the focus at the start. `NToastRef` has `pause()` and `resume()`.
- **Angular UI actions and menus:** `disabled` in `NSplitButton` and in each of its actions, `dismissable` in `NSpeedDial`, `emptyText` and `autoFocus` in `NCommandPalette`, and `ariaLabel` in `NBreadcrumb`.
- **Angular UI panels:** An `NTabPanel` inside `NTabs` follows the active tab without `activeValue`. `ariaLabel` in `NTabs`, `NToolbar` and `NSplitter`, and `headingLevel` in `NPanel`.
- **Angular UI data:** `loading` in `NTable`, with placeholder rows on the first load. `[(selection)]` in `NTree`. The searches of `NTree`, `NTreeSelect`, `NPickList`, `NOrderList`, `NSelect`, `NMultiSelect` and `NCommandPalette` mark the text that matches.
- **Angular UI media:** A pause button in `NCarousel` with autoplay. `NGallery` changes images with a swipe and has previous and next buttons in the full view. `ariaLabel` in `NGallery` and `NImageCompare`, and `errorMessage` in `NFileUpload`.
- `NAvatarGroup` has `max` and `ariaLabel`. `[nBadge]` has `nBadgeMax` and `nBadgeLabel`. `NChip` works with `[(selected)]`.
- `lines` in `NSkeleton`, `showProgress` in `NScrollTop`, `delay` in `nAnimateOnScroll`, and `hideOnOutsideClick` in `nStyleClass`.
- **Angular UI apps and AI:** `NChat` has `maxHeight`, and follows new messages unless the user reads older ones. `NPromptInput` has `submitOnEnter`, `clearOnSubmit` and `stoppable` with the `stopped` output. `NVoiceOrb` has `level`.
- `maxSelected` in `NMultiSelect`, `skipLink` in `NShell`, `headingLevel` in `NEmptyState`, `ariaLabel` in `NCommandBar`, `NBarChart`, `NSparkline` and `NChat`, and a place for a breadcrumb in `NPageHeader`.
- `subtitle` in `NAppBar`, `badgeMax` and `badgeLabel` in `NBottomNavItem`, whose `badge` can be a dot, `disabled` in `NPaginator`, and `orientation` and a `description` per option in `NRadioGroup`.
- `nBind` adds event listeners, custom properties, and classes from arrays and maps.
- `max` in `NBarChart`. The parts of `NDonutChart` accept any CSS color.
- **Angular UI buttons:** `NLoginButton` signs people in with Google, GitHub, Apple, Microsoft, Facebook, X, LinkedIn, Slack, Amazon, Claude or email. `NButton` has a `neutral` variant, whose colors change with `--n-button-background`, `--n-button-color` and `--n-button-border-color`. With `href`, `NButton` is a real link, and `target` chooses where it opens.

### Changed

- `NButton`, `NSplitButton` and `NToggleButton` show a ripple when they are pressed. Set `[ripple]="false"` in an `NButton`, or `--n-ripple-opacity: 0` in `:root`, to turn it off.
- `nRippleColor` takes a solid color, because `--n-ripple-opacity` makes the wave transparent.
- A `required` single selection in `NListbox` and `NSelectButton`, and a `required` `NRating`, can be changed but not removed. `NCascadeSelect` and `NTreeSelect` hide the clear button when they are `required`.
- The panels of `NAutoComplete`, `NCascadeSelect` and `NTreeSelect` open in a CDK overlay, like the one of `NSelect`, so they are no longer inside the field in the page. Styles for `.nn-ac-drop`, `.n-cascade__panel` or `.n-tree-select__panel` with a parent selector stop working, and tokens for the panel go on `:root` or on the theme. With `defaultOpen`, the panel opens in the browser and is not part of the server HTML.
- `NListbox` scrolls after 320px. Set `--n-listbox-max-height` to change it. A single selection shows a check instead of checkboxes.
- A read-only `NRating` is one image for screen readers, instead of a group of disabled buttons.
- `NInput`, `NPassword` and the parts of `NInputGroup` are 44px high in the medium size, like the other fields.
- `NPassword` rates long passphrases as strong, and long passwords with few different characters as weak.
- `NConfirmDialog` starts with the focus in the reject button instead of the close button. Use `defaultFocus="accept"` to start in the confirm button.
- A confirmation request that replaces an open one with the same `key` calls `reject('dismiss')` of the first.
- A dialog or drawer with `[modal]="false"` no longer keeps the Tab key inside.
- A popover with `nPopoverTrigger="hover"` also opens with the keyboard focus.
- Tooltips and popovers at the left or right try the opposite side before the bottom.
- An `NButton` with `loading` keeps the focus and has `aria-disabled` instead of `disabled`. It still ignores presses and does not submit its form.
- `NSpeedDial` closes after each action and with a press outside. Set `[dismissable]="false"` to ignore the presses outside.
- `itemClick` of `NSidebarItem` emits the event, so an app can navigate with the Angular router.
- The arrow keys, Home and End move between the tabs of `NTabs`, which is one tab stop.
- The panel of `NMultiSelect` opens in a CDK overlay, so styles for `.nn-msel-drop` with a parent selector no longer reach it.
- “Select all” in `NTable` and “Move all” in `NPickList` only take the rows that match the search.
- `.nn-tr-row.on` marks the selected node of `NTree`. Before, it marked the open branches.
- `NOrderList` is one tab stop. `NOrderList` and `NPickList` start a drag after holding the item on touch screens. The lists of `NPickList` scroll after 320px, which `--n-pick-list-max-height` changes.
- `NAlert` with `info` or `success` no longer interrupts screen readers.
- `nFocusTrap` returns the focus when it turns off. Set `nFocusTrapRestore` to `false` to avoid it.
- The remove button of `NChip` is named after the chip, such as “Remove chip Beta”. Filter chips are buttons.
- `NStatusDot` with a `label` is an image with a name and a tooltip, instead of a status region.
- Screen readers read the text of `NStreamingText` when it ends, instead of each part.
- `NAIPipelineStep` shows the status in the language of the app, such as “Success” instead of `success`.
- `NeuralThemeName` accepts the names of your own themes, so it is any string. Use `NeuralBuiltInThemeName` for `dark`, `light` and `system`, and `resolvedTheme` for the color scheme on the screen.

### Improved

- Dialogs, drawers, sheets and popovers that only have text take the focus when they open. Before, it stayed on the page behind.
- `NTooltipDirective` and hover popovers stay open while the pointer is over them. Toasts stop their time while the pointer or the focus is on them.
- The trigger of an `NPopoverComponent` announces if the panel is open. `NConfirmPopup` is announced by its title.
- The close buttons of dialogs, drawers, popovers, messages and toasts show a clear focus outline.
- The button that opens an `NMenu` or `NTieredMenu` popup announces that it has a menu, and whether it is open. The `active` entry of every menu has `aria-current`.
- With a panel open, `NMenubar` and `NMegaMenu` follow the pointer to the panels of the other entries.
- `NCommandPalette` ignores accents in the search, says when nothing matches, and shares one highlight between the pointer and the arrow keys.
- `NSplitButton` shows a focus outline and opens its menu with the arrow keys.
- The form fields share label size, colors, focus ring and error style, with more contrast in secondary text.
- The form fields change on screen when the app does not bind their value.
- `NInputNumber` steps with the arrow keys, Page Up and Page Down, and uses the decimal separator of `LOCALE_ID`.
- `NTreeSelect` focuses the search box when it opens and ignores accents.
- `NChat` says who wrote each message. A message that is still arriving shows a cursor.
- `NBlockUI` and the buttons of `NCarousel` and `NFileUpload` keep the focus in place.
- `NAccordion`, `NStepper`, `NTree`, `NTimeline`, `NProgress`, `NSpinner`, `NJobCard` and the rings of Glow & FX respect the reduced motion setting.
- The searches of the data components ignore accents. `NDataView` sorts names with numbers as people expect.
- `NTerminal` keeps its history after `clear`, clears with Ctrl+L, and lets people select its text.
- `NPaginator` keeps the focus on the page that the user chooses, and writes its numbers in the format of `LOCALE_ID`. On phones it shows fewer pages, so the buttons stay in one row.
- `NInplace` with `closable` closes with Escape. `nStyleClass` sets `aria-expanded`.

### Fixed

- The text of the `tonal-violet` `NButton` has enough contrast in the dark theme.
- The spinner of `NButton` has the same size with and without Tailwind.
- The wave of `nRipple` is visible. Before, it faded before it covered the element. Now it stays while the element is pressed.
- `NTooltipDirective` wraps a long text inside its bubble, updates an open tooltip when its text changes, points the arrow at the trigger, and no longer stays open after a quick pass of the pointer.
- `NToastService` places toasts by their height and moves the others when one closes, so they no longer overlap. Toasts in the center stack instead of covering each other.
- The `initialMessages` of `NToastComponent` no longer come back after they close.
- `NConfirmDialog` with a long message scrolls and keeps its buttons on the screen. The text of a confirmation no longer changes while it closes, and pressing a button twice gives one answer. The `defaultFocus` of a request works.
- `NConfirmDialog` emits `hide` when the app closes it through `visible`, and no longer when it was not open.
- The close button of `NPopoverComponent` no longer covers the text, and a popover taller than the screen scrolls.
- A maximized `NDialogComponent` keeps its size while it closes.
- A disabled `NButton` no longer runs `(click)`, and its text no longer loses the bottom of letters such as g and p.
- The submenus of `NContextMenu` stay open while the pointer moves to them, and those of `NContextMenu` and `NTieredMenu` open with a tap.
- The panels of `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu` and `NSplitButton` stay on the screen. Long `NMenu` popups scroll.
- `NTieredMenu`, `NMenubar` and `NMegaMenu` dim their disabled entries. `NDock` shows the names beside the icons at the left and right.
- The first click after closing a menu reaches the page.
- A collapsed `NSidebar` hides its labels instead of cutting them.
- `NCommandPalette` scrolls to the active command, filters the commands that arrive later, and does not run a command with the Enter of an input method.
- `NInputNumber` no longer changes the number while the user types, and steps such as 0.1 no longer give 0.30000000000000004.
- `NInputMaskDirective` keeps the text and the caret when the user edits in the middle. Backspace and Delete go through the separators.
- `NInputOtp` spreads a code from autofill over the boxes, and clears them when the app resets `value`.
- `NColorPicker` accepts a pasted `#4285F4`, and can be emptied.
- `NKeyFilterDirective` works with on-screen keyboards and with global regular expressions, and respects `maxlength` when the user pastes.
- `NInputTags` keeps the focus at the limit of tags and after removing one with the keyboard.
- `NAutoComplete` scrolls a long list to the active suggestion.
- Dialogs, cards and containers with scroll no longer clip the panels of `NAutoComplete`, `NCascadeSelect` and `NTreeSelect`. The panels open above the field when there is no room below.
- `NCascadeSelect` and `NTreeSelect` open next to the field instead of below its hint, close when they are disabled, and have a clear button that the keyboard reaches.
- `NDatePicker` no longer draws the last day of a range as part of its inside when the dates have a time.
- `NIconField` places a prefix and a suffix icon each on its side. `NInputGroup` gives all its parts the same height.
- `[nBadge]` no longer shows its number twice in apps with server rendering, and keeps the `position` of the element.
- The gradient border of the `outline` buttons of `NButton` appears again. `NSwitch` animates its thumb, and links in `NSidebar` have the same width as buttons.
- `sticky` in `NToolbar` and `scrollbarSize` in `NScrollArea` take effect.
- Nested `NAccordion`, `NTabs` and `NSplitter` no longer change each other.
- `NTable` stays in a page that exists when the data or the search changes, finds the formatted text, and does not select a row after a press on a control inside.
- `NTree` no longer cuts long branches. `NTreeTable` lets people close branches while searching. A wide `NOrgChart` scrolls from its first box.
- The full view of `NGallery` covers the page inside dialogs and containers with scroll.
- `NMediaPreview` shows its empty state when an image cannot load. `NAvatar` shows the initials.
- `NDropzone` no longer flickers while dragging. `NFileUpload` shows its errors in basic mode.
- The numbers of `[nBadge]` have more contrast in the dark theme. On phones, the sidebar of `NShell` only takes the height that it needs.
- `NPageHeader` without an icon uses all its width. The content of `NShell` no longer goes past its edge.
- Several `NBarChart`, `NSparkline` or `NDonutChart` on a page no longer share the ids of their gradients. High values of `NBarChart` stay inside the chart.
- Dialogs and containers with scroll no longer clip the panel of `NMultiSelect`.
- `nBind` writes `true` and `false` in ARIA attributes, and gives back the attributes and styles of the template. It ignores inline handlers and `javascript:` URLs.
- `nClassNames` no longer removes the classes that the template of the element has.
- The report of `NPaginator` fills a placeholder that appears more than once.
- `NMetricCard` hides its bar when `progress` is `undefined`. `NJobCard` and `NStatCard` keep the progress between 0 and 100.
- Added the MIT license file to the repository and to all publishable packages.
- Updated the UI, SSR, and Adapters release workflows to authenticate to npm with GitHub OIDC through Trusted Publishing.

## Angular Charts 0.2.0

### Added

- **Experimental:** `NChart3D` (`<n-chart-3d>`) draws a surface, bars or a globe with WebGL2, which people turn by dragging. It has `type`, `palette`, `theme`, `streaming`, `autoRotate`, `resetCamera()` and `exportPng()`. It shows sample shapes and does not take your data yet. Without WebGL2, it shows a short text instead of the chart.
- `mountNeuralChart3D` mounts the same chart without Angular.

## Angular UI 0.3.1

### Fixed

- Stabilized control typography (`font-family` and `line-height`) under Tailwind CSS Preflight across `NMultiSelect`, `NSelectButton`, `NSplitButton`, `NToggleButton`, `NTable`, and `NTreeTable`.
- Regenerated `@neuralangular/angular-ui/ai/manifest.json` to include updated CSS token metadata.

## Angular Flow 0.8.0

### Added

- First npm release of `@neuralangular/angular-flow`, an Angular-first node-based workflow and graph editor powered by Signals and a zero-dependency TypeScript engine (`@neuralangular/angular-flow/core`).
- Executable Code Nodes (`<n-flow-code-node>`, `createCodeModuleRegistry`) with typed I/O schemas, fixture tests (`runCodeModuleTests`), immutable version pinning across flows, and sandbox timeout, memory, and network limits.
- Triggers & Integrations (`<n-flow-trigger-node>`, `<n-flow-http-node>`) with dot-path and template field mapping, redacted previews, named credentials, exponential backoff retries, and idempotent deduplication.
- Editable rectangle, circle, diamond, and hexagon shape nodes with named ports, avatars, thumbnails, projected actions, and shared minimap/SVG geometry.
- Reusable subflows (`<n-flow-subflow-node>`), wire insert, heal delete, pinned branch rearrange, Quick Add, presence/collaboration adapters, execution replay, graph diff, 5,000+ node Quadtree virtualization, and `@neuralangular/angular-flow/ai/manifest.json`.

### Deprecated

- Calling `set()` or `update()` on an `NFlowStore` signal, such as `store.snapToGrid.set(true)`, is deprecated and still works. Change options with `store.configure({ snapToGrid: true })`, the container size with `store.setContainerBounds(origin, size)`, and the graph and viewport with the existing actions (`setNodes()`, `setEdges()`, `setViewport()`). The next major version makes the store signals read-only.

### Fixed

- A quick drag of the canvas, a node, a handle, a resizer, a waypoint or the minimap with a finger no longer makes the browser ignore the next tap.

## Angular Editor 0.5.0

### Added

- First npm release of `@neuralangular/angular-editor`, an SSR-safe rich text and Markdown editor for Angular powered by Tiptap v3 (ProseMirror) and Signals.
- Includes 6 editorial themes (`auto`, `neural`, `paper`, `sepia`, `nord`, `obsidian`), bidirectional Markdown source sync, Find & Replace, contextual Table Bar, interactive Code Blocks with language selector and copy, Typewriter mode, Slash commands, Bubble Menu with AI streaming and inline comments, lazy KaTeX/Mermaid/`<n-chart>`/`<n-flow>` blocks, BroadcastChannel and Yjs collaboration adapters, `.md`/`.html`/PDF export, and `@neuralangular/angular-editor/ai/manifest.json`.

## Angular Charts 0.1.0

### Added

- First npm release of `@neuralangular/angular-charts`, a unified Angular charting system powered by Apache ECharts 6 with dual SVG and Canvas rendering, Signals compound directives, automatic `--n-*` dark/light theming, synced chart groups, and `@neuralangular/angular-charts/ai/manifest.json`.

## MCP 0.1.0

### Added

- First npm release of `@neuralangular/mcp`, a Model Context Protocol server (`neural-mcp`) that gives AI agents the exact API of the Neural Angular packages installed in a project (UI, Flow, Charts, Editor, and Mobile), with component search, API lookup, verified recipes, and template/Flow graph validation.

## Angular UI 0.3.0

### Added

- Added layout components `NDivider`, `NFieldset`, `NPanel`, `NScrollArea`, and `NSplitter`.
- Added menus `NMenu`, `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu`, and `NDock`. They support arrow keys, Home, End, and Escape, and popup menus return focus to their trigger. Items can be links, and share the same properties in all the menus.
- Added form controls `NCascadeSelect`, `NTreeSelect`, and `NInputTags` with Reactive Forms support, plus `NLabel`, `NIftaLabel`, and the `nKeyFilter` directive. `NCascadeSelect` and `NTreeSelect` can be operated with the arrow keys.
- Added `NConfirmDialog`, `NConfirmPopup`, and `NMessage` with the `NConfirmationService` and `NMessageService` services, and `NDynamicDialogService` as a typed wrapper over `NDialogService`.
- Added `NBlockUI`, `NFluid`, `NInplace`, `NMeterGroup`, `NScrollTop`, `NTag`, and `NTerminal`.
- Added data components `NPaginator`, `NTreeTable`, `NVirtualScroller`, and `NOrderList`. `NOrderList` supports Reactive Forms, drag and drop, and reordering with Alt+Up and Alt+Down. `NTreeTable` exports visible rows as CSV. `NVirtualScroller` requires a fixed row height. `NOrderList` and `NTreeTable` have a two-way `selection`.
- Added `NCarousel`, `NGallery`, and `NFileUpload`. `NCarousel` can change the number of slides with the window width through `responsiveOptions`.
- Added `NFilterService` to filter lists in your own code.
- Added the directives `nAnimateOnScroll`, `nAutoFocus`, `nBind`, `nClassNames`, `nFocusTrap`, `nRipple`, and `nStyleClass`.
- Added declarative `n-dialog`, `n-drawer`, `n-popover`, and `n-toast` usage alongside the existing services and directives.
- Added `NTabPanel` to show content for the active tab.
- Added motion utilities, also available from `@neuralangular/angular-ui/styles/motion`.
- Added the `@neuralangular/angular-ui/styles/overlay` and `@neuralangular/angular-ui/styles/utilities` entry points for apps that import styles separately. The full stylesheet already includes both.
- Added `@neuralangular/angular-ui/styles/tailwind` for apps that use Tailwind CSS v4. It places the Neural styles between Preflight and the utilities, offers the tokens as utilities such as `bg-n-surface-1`, and makes `dark:` follow the Neural theme.
- Added a palette for the light theme. Before, `n-theme-light` kept the dark colors.
- Component texts can be translated with `provideNeuralMessages()`, and `NEURAL_MESSAGES_ES` provides them in Spanish. Dates and numbers follow Angular's `LOCALE_ID`.
- `NTable` supports virtual scrolling with `virtualScroll`, `scrollHeight`, and `virtualRowHeight`, and has an `ariaLabel` input. Rows need a fixed height, and expandable tables are not supported.
- `NTable`, `NTableColumn`, and `NTemplate` accept the row type, so formatters and cell templates can be type-checked.
- Added `firstDayOfWeek` to `NDatePicker`.
- `NSelect` and `NMultiSelect` have an optional search box (`filter`), option groups, and a clear button (`clearable`). Groups come from the `group` of each `NSelectOption`, or from the `groupField` of `NMultiSelect`.
- `NDatePicker` can be a field that opens the calendar, with `display="popup"`, `placeholder`, and `clearable`. `min`, `max`, and `disabledDates` limit the days that the user can select.
- Form controls share the same `label`, `hint`, `error`, `required`, and `disabled` inputs. 14 controls gained `error` and `hint`, and `NAutoComplete`, `NColorPicker`, `NDatePicker`, `NKnob`, `NListbox`, `NMultiSelect`, `NSelectButton`, and `NToggleButton` gained `disabled`. `NSlider` and `NKnob` have no `required` input, and `NToggleButton` only has `disabled`.
- Added a visible `label` to `NSwitch`, `NRating`, `NInputOtp`, `NSelectButton`, `NFileUpload`, and `NColorPicker`.
- Added `@neuralangular/angular-ui/ai/manifest.json`, a machine-readable description of every component, directive, service and type in the package, for editors and AI tools.
- Added safe area support for phones with a notch or system bars. Dialogs, drawers, toasts, the gallery lightbox, and `NScrollTop` stay clear of them, and `--n-safe-top`, `--n-safe-right`, `--n-safe-bottom`, and `--n-safe-left` are available for app layouts.
- Added an optional touch density. The class `n-density-touch` on `html`, or the `--n-touch-target` token, raises small controls to 44 pixels. Without it, controls keep their size.
- Added `NAppBar`, `NBottomNav`, and `NBottomSheet` for mobile screens. They leave room for notches and system bars. `NBottomSheet` can be dragged down to close it, and `NBottomSheetService` opens one from code. These three components are experimental.

### Improved

- Every component, directive, input and output has a description that editors show on hover. The component pages of the site list the complete API, generated from the source.
- Dialogs accept a position and can be maximized, drawers support a `full` position, and both can be non-modal.
- Toasts support a `center` position, sticky messages, and the `secondary` and `contrast` variants.
- Tooltips can open on hover, focus, or both, close with Escape, and link to their host through `aria-describedby`.
- Dialogs, drawers, popovers, and toasts play an exit animation before they are removed.
- `NTable` supports a global filter, expandable rows, a sticky header with a maximum height, a configurable pagination label, and RFC 4180 CSV export through `exportCsv()`.
- `NDataView` has an optional toolbar with filtering, sorting, and a layout switcher, plus pagination and a loading state. It shows a message when there are no items.
- `NTree` supports filtering, controls to expand or collapse all nodes, and a `nodeSelect` event when a node is clicked.
- `NPickList` supports filtering both lists, shows item counts in its headers, and moves an item on double click.
- `NTimeline` supports a horizontal layout and right or alternating alignment. Alternating alignment applies to the vertical layout.
- `NOrgChart` supports collapsible branches, node selection, and zoom controls.
- `NTree`, `NSplitButton`, `NSplitView`, and column sorting in `NTable` can be operated with the keyboard. `NTable` also reports the sorted column to screen readers.
- Added accessible name inputs to `NProgress`, `NSwitch`, `NSpeedDial`, `NSplitButton`, `NSplitView`, and `NTree`, and an `ariaLabel` field for breadcrumb items.
- `NCommandPalette` announces its options and the active option to screen readers.
- Secondary and muted text, badges, and the danger button have more contrast. The `--n-text-2` and `--n-text-3` tokens are lighter, so apps that use them will look slightly different.
- CI and the release workflow check every Storybook story against WCAG 2.1 A and AA with axe, in the dark and light themes. The release workflow also runs the package and browser tests before publishing.
- `NAccordion`, `NChat`, `NMultiSelect`, `NPromptInput`, and 21 more components and directives have a full documentation page in Storybook, with behavior, keyboard, accessibility, and theming notes.
- The release checks run ESLint with the Angular and accessibility rules. The consumer test uses every public component, renders the app on the server, and fails on any hydration error.
- `NKnob` can be dragged with a finger. `NKnob` and `NSplitView` no longer scroll the page while they are dragged.
- Hover styles apply only on devices that can hover, so controls do not stay highlighted after a tap.
- Full-height overlays use `dvh`, so the browser bars on phones do not cover their content.
- Required fields show an asterisk next to their label. If your labels already end in one, remove it.
- `NRadioGroup` uses the `radiogroup` role instead of `group`, so screen readers can announce it as required or invalid. Tests that look for the `group` role need the new one.
- `NSlider` shows a focus ring when it is used with the keyboard.
- Boolean inputs can be written as attributes in every component, such as `<n-table paginator>`. Before, some of them needed `[paginator]="true"`.

### Changed

- `NMultiSelect` takes its type from `options` instead of using `any`. `field` must be a property of the options, and a build can report type errors that were hidden before.
- `NRating` exposes its stars as a group of toggle buttons instead of a slider that could not receive focus. Tests that look for the `slider` role need the `group` role.
- `NVoiceOrb` shows its states in English by default, like the other components. They were in Spanish.
- `NPopoverComponent` moves focus into its content when it opens and returns it to the trigger when it closes.
- `nPopover` reports whether its panel is open, moves focus into the panel, and returns it to the trigger when it closes. With the `hover` or `focus` trigger, the panel describes the trigger instead.
- `NStepper` is a list that marks the active step with `aria-current="step"`. It used tab roles, but its steps could not be selected. Tests that look for the `tab` or `tabpanel` roles need `listitem` and `group`.

### Fixed

- The `NTable` pagination text uses “items” instead of the hardcoded “jobs”.
- `NDatePicker` shows the month of its `value` when it is used without Angular forms. It always started in the current month.
- `NAlert` with the `warning` variant no longer throws because of an unregistered icon. It uses the same icon as `NMessage` and `NToast`.
- `NTable` sorts numbers and dates by value. Negative numbers and `Date` values were sorted as text.
- The page size selector of `NTable` always includes the current `rows`. It showed another size when `rows` was not in `rowsPerPageOptions`.
- `NTable` headers follow the `align` value of their column.
- Selecting all rows of a large `NTable` no longer slows down with the square of the number of rows.
- The actions of a closed `NSpeedDial` can no longer receive focus.
- `NOrgChart` nodes can be selected with the keyboard.
- `NSplitButton` emits `click` once when the main action is pressed. Before, the handler ran twice.
- `nTooltip` describes its trigger for screen readers again, also on an `n-button`, and keeps the `aria-describedby` that the app sets.
- The content of a closed `NAccordion` section can no longer receive focus, and sections taller than 400px are no longer cut off.
- `NInput`, `NPassword`, and `NTextarea` no longer show “undefined” when they have no placeholder.
- `NChatMessage` shows `Date` timestamps as a time in the format of `LOCALE_ID` instead of an ISO string.
- Dialogs, drawers, popovers, and popup menus open again after the browser history closed them, and emit their close event. A confirmation closed this way is rejected with the reason `dismiss`.
- The default texts of `NPickList` and `NTree` follow `provideNeuralMessages()`.
- A quick drag of `NBottomSheet`, `NKnob`, `NSplitView`, `NSplitter` or `NImageCompare` with a finger no longer makes the browser ignore the next tap.
- The page scrolls when a finger moves over a disabled `NKnob`.
- The search fields of `NTree` and `NPickList` use their compact size, and the text of the `NTree` one no longer starts under its icon. The global input styles made them 44 pixels high.
- Component titles keep their weight, and tables, status dots, menus, and other components keep their size, when the app uses a CSS reset such as Tailwind Preflight.

## Angular Mobile 0.1.0

### Added

- First release of `@neuralangular/angular-mobile`, which connects an app to the phone with Capacitor. The Android back button closes open overlays and lists before it leaves the screen, the system bars follow the theme, and `NeuralMobileService` provides keyboard state and haptics. In a browser it does nothing. It needs Angular UI 0.3.0 or later.

## Angular UI 0.2.0

### Added

- Added `NCheckbox` and `NRadioGroup` with native controls, standalone bindings, and Reactive Forms support.
- Added Reactive Forms support to existing text, numeric, date, selection, and media controls. The components retain their standalone inputs and events.
- Added an external Angular consumer test that builds and exercises the `npm pack` tarball in Chromium. CI runs the same test.

### Improved

- Improved keyboard navigation and screen reader support in `NAutoComplete`, `NMultiSelect`, `NListbox`, `NSelect`, and `NDatePicker`. The calendar distinguishes today and range endpoints and supports month and year jumps with the keyboard.
- Updated the playground demos for data display, steppers, and VRAM history.

### Fixed

- Dialog and drawer close notifications emit once and complete, including when browser history closes an overlay.
- The theme follows changes to the system preference while system mode is active.
- `NECharts` updates its options and theme and disposes its chart and resize observer when the component is removed.

## Angular SSR 0.3.0

### Added

- Added the `@neuralangular/angular-ssr/server` entry point. `defineNeuralServerEnv` validates server environment variables at startup and returns secrets as `NeuralSecret` values that print `[redacted]` when serialized. The entry refuses to run in a browser.
- Added `defineNeuralApiRoute` and `toNeuralNodeHandler` to the server entry point. Routes refuse cross-origin unsafe requests, accept only size-limited JSON bodies, can rate limit per client, time out upstream calls, default to `private, no-store`, and log unexpected errors with secrets redacted.
- `defineNeuralServerEnv` writes its schema without secret values when `NEURAL_VERIFY_SCHEMA` is set. `describeNeuralServerEnv` also exposes the schema directly.
- The server entry point imports only Node.js built-ins, so it loads outside an Angular build. `neuralEnv.url({ allowLocalHttp: true })` accepts `http:` for localhost.
- Added shared rate limit stores: `createNeuralUpstashRateLimitStore` over Upstash's REST API, and `createNeuralRedisRateLimitStore` for any Redis client. Both count with one atomic script and store hashed keys. Routes sharing a store count apart, and `rateLimit.failOpen` chooses availability over the limit when the store fails.
- Added a canary secret end-to-end test to the SSR example, and a [security model](docs/architecture/security-model.md) that maps each rule to its test.
- Added request domain configuration and locale negotiation using `Accept-Language`.

### Fixed

- Hardened authenticated HTTP transfer cache handling and validated `Vary` header fields.

## Angular Adapters 0.2.0

### Added

- `neural-vercel-build` now scans the browser output before publishing it and fails if it finds a secret value, a known credential format, server-only code or files such as `.env`. The scan is also available as the `neural-secret-scan` command and from `@neuralangular/angular-adapters/security`.
- Added `neural-verify` to `@neuralangular/angular-adapters`. It runs the built app with canary secrets and fails if any reaches the browser output, a page, an API response, a header or the server's logs, including encoded or partial values and error paths. It also checks that the server refuses to start without its required secrets, that private routes and API responses are not publicly cacheable, that cacheable responses set no cookie and echo no credentials, that a foreign `Host` or `X-Forwarded-Host` is not trusted, and that API endpoints refuse cross-site requests and oversized bodies. It follows links from the rendered pages; `--strict` also fails on header warnings.
- Added configurable Node.js runtimes and standalone build output for the Vercel adapter.
- Added automated verification and cleanup for live Vercel cache tests.

### Fixed

- Preserved the public domain when resolving Vercel requests so SSR uses the same domain as the CDN cache key. Localized responses can vary by `Accept-Language`.

### Compatibility

- Requires `@neuralangular/angular-ssr` 0.3.x.
