import { dataComponentsCatalog } from './data-components-catalog';
import { extendedFormComponentsCatalog } from './form-components-catalog';
import { mediaFileUtilitiesCatalog } from './media-file-utilities-catalog';
import { siteConfig } from './site';

export interface ComponentSpecRow {
  prop: string;
  type: string;
  defaultVal: string;
  description: string;
}

export interface ComponentKeyRow {
  key: string;
  action: string;
}

export interface LiveStoryVariant {
  label: string;
  id: string;
}

export interface ComponentExampleRecipe {
  id: string;
  title: string;
  description: string;
  code: string;
  lang?: string;
}

export interface ComponentServiceApi {
  name: string;
  description: string;
  methods: ComponentSpecRow[];
}

export interface ComponentComparisonRow {
  component: string;
  bestFor: string;
  blocking: string;
  persistence: string;
}

export interface ComponentScientificMetric {
  label: string;
  value: string;
  note: string;
}

export interface ComponentScientificInvariant {
  title: string;
  formula?: string;
  detail: string;
}

export interface ComponentScientificSpec {
  heading?: string;
  summary: string;
  metrics: ComponentScientificMetric[];
  invariants: ComponentScientificInvariant[];
  presetMatrix?: {
    title: string;
    columns: [string, string, string, string];
    rows: [string, string, string, string][];
  };
}

export interface ComponentUseCase {
  id: string;
  domain: string;
  title: string;
  context: string;
  recommendedPattern: string;
  whyItWorks: string;
  antiPattern: string;
  snippet?: string;
}

export interface ComponentDoDontPair {
  doTitle: string;
  doDetail: string;
  dontTitle: string;
  dontDetail: string;
  codeGood?: string;
  codeBad?: string;
}

export interface ComponentEntry {
  slug: string;
  name: string;
  symbol: string;
  selector: string;
  category:
    | 'Actions'
    | 'Selection & Forms'
    | 'Data'
    | 'Media'
    | 'File'
    | 'Overlay'
    | 'Messages'
    | 'Panel'
    | 'Menu'
    | 'Misc'
    | 'Utilities'
    | 'Communication'
    | 'AI & Data';
  summary: string;
  heroTone: 'violet' | 'blue' | 'cyan' | 'emerald' | 'rose';
  badge?: 'New' | 'CVA';
  cvaSupported?: boolean;
  storybookPath: string;
  liveStories?: LiveStoryVariant[];
  liveHeight?: number;
  sourceDir: string;
  usageCode: string;
  examples?: ComponentExampleRecipe[];
  scientificSpec?: ComponentScientificSpec;
  useCases?: ComponentUseCase[];
  doDontPairs?: ComponentDoDontPair[];
  serviceApi?: ComponentServiceApi;
  comparison?: ComponentComparisonRow[];
  tokens: string[];
  classes: string[];
  dos: string[];
  donts: string[];
  a11yUseCases: string[];
  keyboard: ComponentKeyRow[];
  ariaNotes: string;
}

const sb = (path: string) => `${siteConfig.storybookUrl}?path=${path}`;

export const componentCategories: ComponentEntry['category'][] = [
  'Actions',
  'Selection & Forms',
  'Data',
  'Media',
  'File',
  'Overlay',
  'Messages',
  'Panel',
  'Menu',
  'Misc',
  'Utilities',
  'Communication',
  'AI & Data',
];

export const componentsCatalog: ComponentEntry[] = [
  {
    slug: 'button',
    name: 'Button',
    symbol: 'NButton',
    selector: 'n-button',
    category: 'Actions',
    summary: 'Runs an action, or opens a page with href. It has 11 variants, 4 sizes, icons, a loading state and a ripple.',
    heroTone: 'violet',
    storybookPath: sb('/docs/components-button--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Filled', id: 'components-button--gradient-filled' },
      { label: 'Outlined, tonal & quiet', id: 'components-button--outlined-tonal-ghost' },
      { label: 'Ripple', id: 'components-button--ripple' },
      { label: 'Toggle', id: 'components-button--toggle' },
      { label: 'Sizes', id: 'components-button--sizes' },
      { label: 'With icon', id: 'components-button--with-icon' },
      { label: 'States', id: 'components-button--states' },
      { label: 'Links', id: 'components-button--links' },
      { label: 'Your own colors', id: 'components-button--custom-colors' },
    ],
    sourceDir: 'packages/ui/src/button',
    usageCode: `import { NButton } from '@neuralangular/angular-ui';

<n-button variant="primary" size="md">Save changes</n-button>
<n-button variant="outline" href="/preview">Preview</n-button>
<n-button variant="primary" [loading]="isSaving()">Deploying</n-button>`,
    tokens: ['--n-button-background', '--n-button-color', '--n-button-border-color', '--n-ripple-opacity', '--n-gradient-primary-secondary', '--n-gradient-gemini', '--n-color-primary', '--n-radius-full', '--n-duration-base'],
    classes: ['.n-button', '.n-button--primary', '.n-button--outline', '.n-button--loading', '.n-button--ico'],
    dos: ['Use one primary or gemini CTA per screen section to keep visual hierarchy clear.', 'Always supply ariaLabel when iconOnly is enabled.', 'Use loading while the work runs. The button ignores presses and keeps the keyboard focus.'],
    donts: ['Do not open another page from (click) alone. Set href, so that people can open it in a new tab.', 'Avoid nesting interactive elements inside projected button content.', 'Do not use danger buttons for non-destructive secondary actions.'],
    useCases: [
      {
        id: 'uc-btn-async-submit',
        domain: 'Enterprise Form',
        title: 'Idempotent async form submission with busy feedback',
        context: 'Network mutations (deploying edge rules, saving settings) take 250ms–3s and risk duplicate POST requests if users double-click.',
        recommendedPattern: 'Bind [loading]="isSaving()" on variant="primary" while keeping the button width stable.',
        whyItWorks: 'Automatically disables pointer/keyboard re-submission, sets aria-busy="true" for screen readers, and displays the built-in spinner without layout shift.',
        antiPattern: 'Replacing the button text with a separate spinner element or removing the button from DOM, which breaks focus continuity.',
        snippet: `<n-button variant="primary" [loading]="isDeploying()" (click)="deploy()">
  Deploy Canary
</n-button>`,
      },
      {
        id: 'uc-btn-hierarchy',
        domain: 'AI Workspace',
        title: 'Calibrated action hierarchy in dense toolbars',
        context: 'Creative and telemetry toolbars often expose 4–6 actions side by side where visual noise degrades scanning speed.',
        recommendedPattern: 'Reserve variant="primary" or "gemini" for the single main action, pair secondary actions with variant="outline" or "tonal", and demote utilities to variant="ghost" + iconOnly.',
        whyItWorks: 'Creates a clear F-pattern visual anchor using the Neural luminance ladder while preserving 40px touch ergonomics.',
        antiPattern: 'Placing three gradient-filled primary buttons side by side in a modal footer or toolbar.',
      },
    ],
    doDontPairs: [
      {
        doTitle: 'Label icon-only buttons explicitly',
        doDetail: 'Provide ariaLabel on every [iconOnly]="true" button so assistive tech announces intent.',
        dontTitle: 'Leave icon buttons nameless',
        dontDetail: 'Icon-only buttons without ariaLabel announce only "button" to screen readers.',
        codeGood: '<n-button [iconOnly]="true" ariaLabel="Refresh telemetry"><n-icon name="rotate-ccw" /></n-button>',
        codeBad: '<n-button [iconOnly]="true"><n-icon name="rotate-ccw" /></n-button>',
      },
    ],
    a11yUseCases: ['Navigate to and activate the button via keyboard or assistive technology', 'Announce busy progress while loading is true', 'Identify icon-only actions through an accessible label'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus to the internal native <button>. A loading button stays in the tab order, and a disabled one does not.' },
      { key: 'Enter / Space', action: 'Activates the button unless disabled or loading.' },
    ],
    ariaNotes: 'Renders a real native <button> element, or a native link with href, sets aria-busy during loading, and preserves high-contrast focus-visible rings.',
  },
  {
    slug: 'login-button',
    name: 'Login button',
    symbol: 'NLoginButton',
    selector: 'n-login-button',
    category: 'Actions',
    summary: 'Signs people in with Google, GitHub, Apple, Claude and other accounts, with the logo, the colors and the text of each one.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/components-login-button--docs'),
    liveHeight: 380,
    liveStories: [
      { label: 'Providers', id: 'components-login-button--providers' },
      { label: 'Neutral', id: 'components-login-button--neutral' },
      { label: 'Claude', id: 'components-login-button--claude' },
      { label: 'Sign-in form', id: 'components-login-button--sign-in-form' },
      { label: 'Icon only', id: 'components-login-button--icon-only' },
    ],
    sourceDir: 'packages/ui/src/login-button',
    usageCode: `import { NLoginButton } from '@neuralangular/angular-ui';

<n-login-button provider="google" (click)="signIn('google')" />
<n-login-button provider="github" variant="neutral" />
<n-login-button provider="apple" iconOnly />`,
    tokens: ['--n-button-background', '--n-button-color', '--n-button-border-color', '--n-icon-size-sm'],
    classes: ['.n-login-button__logo', '.n-login-button--full'],
    dos: ['Show loading in the button that was pressed and disable the others until the provider answers.', 'Use variant="neutral" when there are many providers together.'],
    donts: ['Do not offer providers that your app does not support yet.', 'Do not publish without reading the brand rules of each provider.'],
    a11yUseCases: ['Read the name of the provider, also when only the logo is visible', 'Announce that the sign-in is in progress'],
    keyboard: [
      { key: 'Tab', action: 'Moves the focus to the button.' },
      { key: 'Enter / Space', action: 'Starts the sign-in unless the button is disabled or loading.' },
    ],
    ariaNotes: 'The logo is decorative. With iconOnly, the text becomes the accessible name.',
  },
  {
    slug: 'split-button',
    name: 'Split button',
    symbol: 'NSplitButton',
    selector: 'n-split-button',
    category: 'Actions',
    summary: 'Pairs a primary action with a contextual dropdown menu for secondary variants.',
    heroTone: 'blue',
    storybookPath: sb('/docs/components-split-button--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Variants', id: 'components-split-button--variants' },
      { label: 'With Icon', id: 'components-split-button--with-icon' },
      { label: 'Menu Model', id: 'components-split-button--menu-model' },
      { label: 'Disabled', id: 'components-split-button--disabled-states' },
    ],
    sourceDir: 'packages/ui/src/split-button',
    usageCode: `import { NSplitButton } from '@neuralangular/angular-ui';

<n-split-button
  label="Deploy production"
  variant="primary"
  [model]="deployActions"
  (click)="deploy()"
/>`,
    tokens: ['--n-color-primary', '--n-surface-2', '--n-border-1', '--n-radius-full'],
    classes: ['.nn-split-wrap', '.nn-split-main', '.nn-split-caret', '.nn-split-menu'],
    dos: ['Place the most frequent action on the main segment and infrequent variants in the menu.'],
    donts: ['Do not hide unrelated navigation links inside a split action menu.'],
    a11yUseCases: ['Activate the primary action independently from the dropdown trigger', 'Open, traverse, and dismiss the menu with keyboard arrows and Escape'],
    keyboard: [
      { key: 'Tab', action: 'Moves independently between primary button and menu trigger.' },
      { key: 'ArrowDown / ArrowUp', action: 'Opens the menu from its button, and moves focus across the items when open.' },
      { key: 'Escape', action: 'Closes the menu and restores focus to the trigger.' },
    ],
    ariaNotes: 'Exposes aria-haspopup="menu" and aria-expanded on the dropdown trigger button.',
  },
  {
    slug: 'speed-dial',
    name: 'Speed dial',
    symbol: 'NSpeedDial',
    selector: 'n-speed-dial',
    category: 'Actions',
    summary: 'Floating action trigger that expands related quick actions along a clean radial or linear rail.',
    heroTone: 'rose',
    storybookPath: sb('/docs/actions-menus-speeddial--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Semi-Circle Up', id: 'actions-menus-speeddial--semi-circle-up' },
      { label: 'Linear Up', id: 'actions-menus-speeddial--linear-up' },
      { label: 'Radial', id: 'actions-menus-speeddial--radial-up' },
    ],
    sourceDir: 'packages/ui/src/speed-dial',
    usageCode: `import { NSpeedDial, NSpeedDialItem } from '@neuralangular/angular-ui';

<n-speed-dial direction="up" ariaLabel="Quick actions">
  <button n-speed-dial-item icon="upload" title="Upload" (clickItem)="upload()"></button>
  <button n-speed-dial-item icon="trash-2" title="Delete" tone="danger" (clickItem)="remove()"></button>
</n-speed-dial>`,
    tokens: ['--n-gradient-gemini', '--n-elevation-4', '--n-z-overlay', '--n-transition-spring'],
    classes: ['.n-speed-dial', '.n-speed-dial__fab', '.n-speed-dial__item'],
    dos: ['Limit speed dial items to 3–5 concise, high-frequency actions.'],
    donts: ['Avoid using speed dial for primary navigation routes.'],
    a11yUseCases: ['Toggle the action list with keyboard activation', 'Read clear labels for every icon action'],
    keyboard: [
      { key: 'Enter / Space', action: 'Expands or collapses the action cluster.' },
      { key: 'Escape', action: 'Collapses the cluster and returns focus to the FAB. Pressing an action does the same.' },
    ],
    ariaNotes: 'Each expanded button carries an explicit label and honors prefers-reduced-motion transitions.',
  },
  {
    slug: 'input',
    name: 'Text fields',
    symbol: 'NInput',
    selector: 'n-input',
    category: 'Selection & Forms',
    summary: 'Standard text fields with labels, hints, validation errors, sizes, and full Reactive Forms support.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-input--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Text Inputs', id: 'forms-input--text-inputs' },
      { label: 'Variants', id: 'forms-input--variants' },
      { label: 'Sizes', id: 'forms-input--sizes' },
      { label: 'States', id: 'forms-input--states' },
    ],
    sourceDir: 'packages/ui/src/input',
    usageCode: `import { NInput } from '@neuralangular/angular-ui';

<n-input
  label="Canonical Origin"
  type="url"
  placeholder="https://shop.example"
  autocomplete="url"
  hint="Used by provideNeuralServerRuntime"
  formControlName="origin"
/>`,
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-focus-ring', '--n-color-danger'],
    classes: ['.n-field', '.n-field__label', '.n-field__control', '.n-field--invalid', '.n-field--disabled'],
    dos: ['Pair formControlName with clear error messages below the field.', 'Use native input types (email, url, search) for mobile keyboard hints.', 'Set autocomplete in fields about the user, so that the browser can fill them.'],
    donts: ['Do not rely on placeholder text alone in place of a visible label.'],
    a11yUseCases: ['Announce label, hint, and validation error via programmatic associations', 'Reflect required, readonly, and disabled states natively'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Enters and leaves the native input control.' },
    ],
    ariaNotes: 'Implements ControlValueAccessor, links errors via aria-invalid and aria-describedby, and hydrates cleanly under SSR.',
  },
  {
    slug: 'select',
    name: 'Select',
    symbol: 'NSelect',
    selector: 'n-select',
    category: 'Selection & Forms',
    summary: 'Dropdown that selects one option, with an optional search box, groups and clear button. Works with Angular forms.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-select--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Model Select', id: 'forms-select--model-select' },
      { label: 'Filter and Groups', id: 'forms-select--filter-and-groups' },
      { label: 'Sizes', id: 'forms-select--sizes' },
      { label: 'States', id: 'forms-select--states' },
    ],
    sourceDir: 'packages/ui/src/select',
    usageCode: `import { NSelect } from '@neuralangular/angular-ui';

<n-select
  label="Cache Preset"
  filter
  clearable
  [options]="cachePresets"
  formControlName="cache"
/>`,
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-elevation-4', '--n-color-primary'],
    classes: ['.n-select-field', '.n-select-field__control', '.n-select-field__panel', '.n-select-field__option'],
    dos: ['Use NSelect for 5–15 mutually exclusive choices; use NRadioGroup for 2–4 visible options.'],
    donts: ['Avoid truncating critical option labels without clear wording.'],
    a11yUseCases: ['Open the listbox, type-ahead to matching options, and select with keyboard only', 'Expose active descendant and expanded state to screen readers'],
    keyboard: [
      { key: 'Enter / Space / ArrowDown', action: 'Opens the option list and highlights the active item.' },
      { key: 'Home / End / Typeahead', action: 'Jumps to first, last, or typed prefix option. With a search box, typing filters the list.' },
      { key: 'Escape', action: 'Closes overlay and restores focus to trigger.' },
    ],
    ariaNotes: 'Audited in v0.2.0 with full keyboard navigation, typeahead search, and screen-reader listbox roles.',
  },
  {
    slug: 'checkbox',
    name: 'Checkbox',
    symbol: 'NCheckbox',
    selector: 'n-checkbox',
    category: 'Selection & Forms',
    summary: 'Native-backed boolean selection control supporting standalone bindings and Reactive Forms.',
    heroTone: 'emerald',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-checkbox--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Reactive Form', id: 'forms-checkbox--reactive-form' },
      { label: 'Select All', id: 'forms-checkbox--select-all' },
      { label: 'Basic', id: 'forms-checkbox--basic' },
      { label: 'States', id: 'forms-checkbox--states' },
    ],
    sourceDir: 'packages/ui/src/checkbox',
    usageCode: `import { NCheckbox } from '@neuralangular/angular-ui';

<n-checkbox
  label="Fail CI on neural-verify warnings (--strict)"
  formControlName="strict"
/>`,
    tokens: ['--n-color-primary', '--n-text-1', '--n-text-2', '--n-space-2', '--n-font-size-14'],
    classes: ['.n-checkbox', '.n-checkbox__input', '.n-checkbox--disabled'],
    dos: ['Use checkboxes for independent boolean settings or multi-select option lists.', 'Set indeterminate on a “select all” checkbox when only some options are checked.'],
    donts: ['Do not use checkboxes for mutually exclusive choices—use NRadioGroup instead.'],
    a11yUseCases: ['Toggle state cleanly using Space while preserving native focus rings', 'Click anywhere on the label text to toggle the control'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus directly to the native <input type="checkbox">.' },
      { key: 'Space', action: 'Toggles checked state and emits checkedChange / onChange.' },
    ],
    ariaNotes: 'New in v0.2.0. Uses native <input type="checkbox"> and implements ControlValueAccessor with automatic touched and disabled state sync.',
  },
  {
    slug: 'radio-group',
    name: 'Radio button',
    symbol: 'NRadioGroup',
    selector: 'n-radio-group',
    category: 'Selection & Forms',
    summary: 'Accessible native fieldset & radio group with typed values and SSR-safe unique group names.',
    heroTone: 'violet',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-radiogroup--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Reactive Form', id: 'forms-radiogroup--reactive-form' },
      { label: 'Descriptions', id: 'forms-radiogroup--descriptions' },
      { label: 'Horizontal', id: 'forms-radiogroup--horizontal' },
      { label: 'Basic', id: 'forms-radiogroup--basic' },
      { label: 'Disabled Options', id: 'forms-radiogroup--disabled-options' },
    ],
    sourceDir: 'packages/ui/src/radio-group',
    usageCode: `import { NRadioGroup, type NRadioOption } from '@neuralangular/angular-ui';

<n-radio-group
  label="Vercel Node.js Runtime"
  [options]="[
    { value: 'nodejs22.x', label: 'Node.js 22 (Default)' },
    { value: 'nodejs24.x', label: 'Node.js 24', description: 'Active support' }
  ]"
  formControlName="runtime"
/>`,
    tokens: ['--n-color-primary', '--n-text-1', '--n-text-2', '--n-font-weight-semibold', '--n-space-2'],
    classes: ['.n-radio-group', '.n-radio-group__legend', '.n-radio-group__option', '.n-radio-group__input'],
    dos: ['Use when 2–5 mutually exclusive options benefit from immediate side-by-side visibility.'],
    donts: ['Do not omit a clear group label; every fieldset needs an accessible legend.'],
    a11yUseCases: ['Announce group legend and position within the radio set', 'Move between options via Arrow keys without leaving the group'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus into the active radio option in the group.' },
      { key: 'ArrowUp / ArrowDown', action: 'Moves selection to the previous or next enabled radio option.' },
    ],
    ariaNotes: 'New in v0.2.0. Generates deterministic SSR-safe group names using Angular APP_ID and marks touched on group focusout.',
  },
  {
    slug: 'switch',
    name: 'Switch',
    symbol: 'NSwitch',
    selector: 'n-switch',
    category: 'Selection & Forms',
    summary: 'Binary toggle switch for immediate on/off preferences with Reactive Forms integration.',
    heroTone: 'cyan',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-switch--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Default', id: 'forms-switch--default' },
      { label: 'States', id: 'forms-switch--states' },
    ],
    sourceDir: 'packages/ui/src/switch',
    usageCode: `import { NSwitch } from '@neuralangular/angular-ui';

<n-switch label="Incremental hydration" formControlName="incrementalHydration" />`,
    tokens: ['--n-color-primary', '--n-ink', '--n-surface-1', '--n-focus-ring'],
    classes: ['.n-switch', '.n-switch--checked', '.n-switch--disabled'],
    dos: ['Use switches for settings that take effect immediately without a submit button.'],
    donts: ['Prefer NCheckbox when confirmation happens only on form submission.'],
    a11yUseCases: ['Communicate on/off switch role and current checked state', 'Toggle cleanly with Space or Enter'],
    keyboard: [
      { key: 'Space / Enter', action: 'Toggles switch state.' },
    ],
    ariaNotes: 'Implements ControlValueAccessor and honors reduced-motion preferences on thumb movement.',
  },
  {
    slug: 'datepicker',
    name: 'Date picker',
    symbol: 'NDatePicker',
    selector: 'n-datepicker',
    category: 'Selection & Forms',
    summary: 'Date and range picker, as a visible calendar or a field that opens it, with limits, blocked days and Reactive Forms support.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-datepicker--docs'),
    liveHeight: 400,
    liveStories: [
      { label: 'Popup Field', id: 'forms-datepicker--popup-field' },
      { label: 'Limits', id: 'forms-datepicker--limits-and-blocked-days' },
      { label: 'Date Range', id: 'forms-datepicker--date-range' },
      { label: 'Single Date', id: 'forms-datepicker--single-date' },
      { label: 'Playground', id: 'forms-datepicker--playground' },
    ],
    sourceDir: 'packages/ui/src/datepicker',
    usageCode: `import { NDatePicker } from '@neuralangular/angular-ui';

<n-datepicker
  label="Release Window"
  display="popup"
  [min]="today"
  formControlName="releaseDate"
/>`,
    tokens: ['--n-color-primary', '--n-surface-2', '--n-radius-md', '--n-field-border'],
    classes: ['.n-datepicker', '.n-datepicker__trigger', '.n-datepicker__grid', '.dp-day--blocked', '.dp-range'],
    dos: ['Clearly distinguish today and active range endpoints inside dense scheduling views.'],
    donts: ['Avoid forcing calendar browsing for distant birth dates when direct typing is faster.'],
    a11yUseCases: ['Navigate days, weeks, months, and years entirely via keyboard', 'Announce today and selected range endpoints clearly'],
    keyboard: [
      { key: 'Arrow keys', action: 'Moves focus by day or week across the calendar grid.' },
      { key: 'PageUp / PageDown', action: 'Jumps across months (with Shift for years).' },
      { key: 'Enter / Escape', action: 'Selects focused date or closes the popover.' },
    ],
    ariaNotes: 'Upgraded in v0.2.0 with distinct today/range endpoint visuals and full keyboard month/year jumps.',
  },
  ...extendedFormComponentsCatalog,
  {
    slug: 'confirm-dialog',
    name: 'ConfirmDialog',
    symbol: 'NConfirmDialog',
    selector: 'n-confirm-dialog',
    category: 'Overlay',
    summary: 'Service-driven and declarative alertdialog modal for destructive, warning, and release confirmations.',
    heroTone: 'rose',
    badge: 'New',
    storybookPath: sb('/docs/overlay-confirm-dialog--docs'),
    liveHeight: 380,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-confirm-dialog--preview-open' },
      { label: 'Interactive Service', id: 'overlay-confirm-dialog--basic' },
      { label: '9 Positions', id: 'overlay-confirm-dialog--positions' },
      { label: 'Initial Focus', id: 'overlay-confirm-dialog--initial-focus' },
    ],
    sourceDir: 'packages/ui/src/confirm-dialog',
    usageCode: `import { NConfirmDialog, NConfirmationService } from '@neuralangular/angular-ui';

// Template
<n-confirm-dialog />

// Component
this.confirmationService.confirm({
  header: 'Delete workspace permanently?',
  message: 'All edge cache rules and snapshots will be removed.',
  severity: 'danger',
  acceptLabel: 'Delete',
  accept: () => this.deleteWorkspace(),
});`,
    tokens: ['--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-backdrop-bg', '--n-color-danger', '--n-z-modal'],
    classes: ['.n-confirm-dialog', '.n-confirm-dialog--danger', '.n-confirm-dialog__badge', '.n-confirm-dialog__footer'],
    dos: ['Use severity="danger" for irreversible actions so the accept button uses destructive contrast.', 'Keep confirmation messages concise and explicit about consequences.', 'Leave the focus in the reject button for risky actions, and use defaultFocus="accept" only when a mistake costs nothing.'],
    donts: ['Do not use ConfirmDialog for multi-field forms—use NDialogComponent instead.'],
    a11yUseCases: ['Announce urgent confirmation prompts via role="alertdialog" and aria-modal="true"', 'Trap focus cleanly and dismiss via Escape or Cancel'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus strictly within the confirmation dialog.' },
      { key: 'Enter / Space', action: 'Presses the focused button, which is the reject button at the start.' },
      { key: 'Escape', action: 'Dismisses the prompt and invokes reject("dismiss").' },
    ],
    ariaNotes: 'Uses role="alertdialog", aria-labelledby, aria-describedby, CdkTrapFocus, and SSR-safe browser-only CDK portal mounting. Each request gets one answer: a new one with the same key dismisses the open one.',
  },
  {
    slug: 'confirm-popup',
    name: 'ConfirmPopup',
    symbol: 'NConfirmPopup',
    selector: 'n-confirm-popup',
    category: 'Overlay',
    summary: 'Lightweight inline confirmation anchored directly to the triggering button via CDK connected positioning.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/overlay-confirm-popup--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-confirm-popup--preview-open' },
      { label: 'Interactive Trigger', id: 'overlay-confirm-popup--basic' },
    ],
    sourceDir: 'packages/ui/src/confirm-popup',
    usageCode: `import { NButton, NConfirmPopup, NConfirmationService } from '@neuralangular/angular-ui';

// Template
<n-button variant="danger" (click)="confirmRevoke($event)">Revoke key</n-button>
<n-confirm-popup />

// Component
this.confirmationService.confirm({
  target: event.currentTarget,
  header: 'Revoke API key?',
  message: 'Edge workers using this key will fail immediately.',
  severity: 'danger',
  accept: () => this.revoke(),
});`,
    tokens: ['--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-color-warning'],
    classes: ['.n-confirm-popup', '.n-confirm-popup__content', '.n-confirm-popup__actions'],
    dos: ['Use ConfirmPopup for inline table row deletes or compact toolbar actions without dimming the whole page.'],
    donts: ['Use ConfirmDialog instead when the action impacts an entire workspace or needs full-screen attention.'],
    a11yUseCases: ['Anchor confirmation next to the user focus point with role="alertdialog"', 'Dismiss via Escape or clicking outside when dismissable is true'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Moves focus between Cancel and Confirm actions.' },
      { key: 'Escape', action: 'Dismisses the popup and calls reject("dismiss").' },
    ],
    ariaNotes: 'The title names the popup, or the message when there is no title. The focus starts in the reject button unless defaultFocus says otherwise.',
  },
  {
    slug: 'dialog',
    name: 'Dialog',
    symbol: 'NDialogComponent',
    selector: 'n-dialog',
    category: 'Overlay',
    summary: 'Declarative modal container with two-way [(visible)], header/footer slots, fullscreen maximize, and 9 positions.',
    heroTone: 'violet',
    storybookPath: sb('/docs/overlay-dialog--docs'),
    liveHeight: 400,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-dialog--preview-open' },
      { label: 'Declarative Modal', id: 'overlay-dialog--basic' },
      { label: '9 Positions', id: 'overlay-dialog--positions' },
      { label: 'Non-Modal', id: 'overlay-dialog--non-modal' },
    ],
    sourceDir: 'packages/ui/src/dialog',
    usageCode: `import { NDialogComponent, NButton } from '@neuralangular/angular-ui';

<n-dialog
  [(visible)]="open"
  header="Edit deployment profile"
  description="Configure default edge region and ISR TTL."
  size="md"
  [maximizable]="true"
>
  <!-- Projected body content -->
  <div nDialogFooter>
    <n-button variant="secondary" (click)="open = false">Cancel</n-button>
    <n-button variant="primary" (click)="save()">Save</n-button>
  </div>
</n-dialog>`,
    tokens: ['--n-overlay-panel-bg', '--n-overlay-backdrop-bg', '--n-dialog-width-md', '--n-z-modal'],
    classes: ['.n-dialog', '.n-dialog--fullscreen', '.n-dialog__header', '.n-dialog__content', '.n-dialog__footer-slot'],
    dos: ['Use declarative <n-dialog [(visible)]> when modal state belongs directly to the parent template.', 'Set ariaLabel when the dialog has no header, so screen readers can announce it.'],
    donts: ['Do not stack multiple dialogs on top of each other; prefer NDrawerComponent or multi-step flows inside one dialog.'],
    useCases: [
      {
        id: 'uc-dialog-focused-edit',
        domain: 'Configuration Modal',
        title: 'Focused multi-field configuration without losing parent context',
        context: 'Editing a route cache policy or API key requires 3–6 form fields while preserving the underlying dashboard scroll state.',
        recommendedPattern: 'Use <n-dialog [(visible)]="open" size="md" [maximizable]="true"> with projected [nDialogFooter] Cancel + Primary actions.',
        whyItWorks: 'CDK overlay isolates focus inside the dialog via CdkTrapFocus, locks background scroll, and plays GPU-composited .n-anim-scale-in/out transitions.',
        antiPattern: 'Using NDialogComponent for simple binary "Are you sure?" confirmations (use NConfirmDialog) or massive 20-field workflows (use a dedicated route or NDrawerComponent).',
      },
    ],
    doDontPairs: [
      {
        doTitle: 'Keep one clear primary action in [nDialogFooter]',
        doDetail: 'Pair a muted secondary Cancel action with a single primary Save/Apply verb.',
        dontTitle: 'Nest a second dialog on top of an open dialog',
        dontDetail: 'Stacked modals break spatial orientation and trap Escape key expectations.',
        codeGood: '<n-dialog [(visible)]="open" size="md"><n-stepper [activeStep]="step()">...</n-stepper></n-dialog>',
        codeBad: '<n-dialog [(visible)]="a"><n-dialog [(visible)]="b" /></n-dialog>',
      },
    ],
    a11yUseCases: ['Trap keyboard focus inside the modal while open', 'Support Escape dismissal and accessible aria-labelledby/aria-describedby links'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus within a modal dialog. With [modal]="false" it also moves to the page.' },
      { key: 'Escape', action: 'Closes the dialog when closeOnEscape is enabled.' },
    ],
    ariaNotes: 'The focus goes to the first control, or to the dialog when it only has text, and returns to the trigger. Supports both declarative <n-dialog [(visible)]> and imperative NDialogService.open(...) with single-emit afterClosed() completion.',
  },
  {
    slug: 'drawer',
    name: 'Drawer',
    symbol: 'NDrawerComponent',
    selector: 'n-drawer',
    category: 'Overlay',
    summary: 'Edge-anchored slide-over sheets (left, right, top, bottom, full) available declaratively and via NDrawerService.',
    heroTone: 'cyan',
    storybookPath: sb('/docs/overlay-drawer--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-drawer--preview-open' },
      { label: 'All 5 Positions', id: 'overlay-drawer--basic' },
    ],
    sourceDir: 'packages/ui/src/drawer',
    usageCode: `import { NDrawerComponent, NButton } from '@neuralangular/angular-ui';

<n-drawer
  [(visible)]="inspectorOpen"
  position="end"
  size="md"
  header="Route Inspector"
>
  <p>Active SSR render mode & cache telemetry.</p>
  <div nDrawerFooter>
    <n-button variant="primary" (click)="inspectorOpen = false">Done</n-button>
  </div>
</n-drawer>`,
    tokens: ['--n-overlay-panel-bg', '--n-drawer-width-md', '--n-z-modal', '--n-elevation-5'],
    classes: ['.n-drawer', '.n-drawer--left', '.n-drawer--top', '.n-drawer--bottom', '.n-drawer--full'],
    dos: ['Use drawers for secondary inspection, multi-field filters, or navigation without losing page context.'],
    donts: ['Do not leave a drawer without a header unless it has an ariaLabel.', 'Avoid using wide drawers for simple yes/no confirmations—use NConfirmDialog or NConfirmPopup.'],
    a11yUseCases: ['Trap focus while modal drawer is open', 'Close with Escape and restore focus cleanly'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus within the open drawer surface.' },
      { key: 'Escape', action: 'Closes the drawer and emits hide / completes afterClosed().' },
    ],
    ariaNotes: 'The focus goes to the first control, or to the drawer when it only has text, and returns to the trigger. Built on provideNeuralOverlay() with Angular CDK focus trapping and SSR-safe portal mounting.',
  },
  {
    slug: 'bottom-sheet',
    name: 'BottomSheet',
    symbol: 'NBottomSheet',
    selector: 'n-bottom-sheet',
    category: 'Overlay',
    summary: 'Modal panel for mobile screens that rises from the bottom edge, fits its content, and can be dragged down to close it.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/overlay-bottom-sheet--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-bottom-sheet--preview-open' },
      { label: 'From Code', id: 'overlay-bottom-sheet--from-code' },
    ],
    sourceDir: 'packages/ui/src/bottom-sheet',
    usageCode: `import { NBottomSheet, NButton } from '@neuralangular/angular-ui';

<n-bottom-sheet [(visible)]="filtersOpen" header="Filters">
  <p>Choose which deployments to show.</p>
  <div nBottomSheetFooter>
    <n-button (click)="filtersOpen = false">Apply</n-button>
  </div>
</n-bottom-sheet>`,
    tokens: ['--n-bottom-sheet-max-width', '--n-overlay-panel-bg', '--n-safe-bottom', '--n-radius-2xl'],
    classes: ['.n-bottom-sheet', '.n-bottom-sheet__handle', '.n-bottom-sheet__content', '.n-bottom-sheet__footer'],
    dos: ['Use it on phones for short tasks such as filters, sharing, or choosing one option.'],
    donts: ['Do not hide the close button unless the content has its own. People who use a screen reader may not be able to drag the sheet.'],
    a11yUseCases: ['Keep focus inside the sheet and return it to the trigger', 'Offer a close button as an alternative to dragging'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Moves focus inside the open sheet.' },
      { key: 'Escape', action: 'Closes the sheet.' },
    ],
    ariaNotes: 'Modal dialog named by its header, or by ariaLabel when there is no header.',
  },
  {
    slug: 'dynamic-dialog',
    name: 'DynamicDialog',
    symbol: 'NDynamicDialogService',
    selector: 'NDynamicDialogService',
    category: 'Overlay',
    summary: 'Programmatic service that dynamically mounts any standalone Angular component inside a modal with typed data and results.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/overlay-dynamic-dialog--docs'),
    liveHeight: 400,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-dynamic-dialog--preview-open' },
      { label: 'Interactive Picker', id: 'overlay-dynamic-dialog--basic' },
    ],
    sourceDir: 'packages/ui/src/dynamic-dialog',
    usageCode: `import {
  NDynamicDialogService,
  NDynamicDialogRef,
  N_DYNAMIC_DIALOG_DATA,
} from '@neuralangular/angular-ui';

const ref = this.dynamicDialog.open<RegionInput, RegionChoice>(
  RegionPickerComponent,
  { header: 'Select primary SSR region', size: 'md', data: { regions } },
);

ref.afterClosed().subscribe((choice) => { /* strongly typed result */ });`,
    serviceApi: {
      name: 'NDynamicDialogService',
      description: 'Opens a component or template in a dialog and returns a typed reference to it.',
      methods: [
        { prop: 'open(component, config)', type: 'NDynamicDialogRef<TResult>', defaultVal: '—', description: 'Mounts a standalone Angular component or TemplateRef into CDK Overlay.' },
        { prop: 'N_DYNAMIC_DIALOG_DATA', type: 'InjectionToken<TData>', defaultVal: '—', description: 'Injected inside the dynamic component to read typed config.data.' },
        { prop: 'NDynamicDialogRef', type: 'Class<TResult>', defaultVal: '—', description: 'Provides close(result?) and single-emit afterClosed() Observable.' },
        { prop: 'config', type: 'NDynamicDialogConfig<TData>', defaultVal: '{}', description: 'Supports header, ariaLabel, description, size, position, modal, maximizable, closable.' },
      ],
    },
    tokens: ['--n-dialog-width-md', '--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-backdrop-bg'],
    classes: ['.n-dialog-overlay-panel', '.n-dialog', '.n-overlay-backdrop'],
    dos: ['Use DynamicDialog when reusable modal workflows are triggered from services, menus, or deep table actions.'],
    donts: ['Avoid passing non-serializable DOM nodes in data; keep dialog payloads plain typed objects.'],
    a11yUseCases: ['Automatically trap focus inside the dynamically instantiated component', 'Complete afterClosed() once even when closed via browser back navigation'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus inside the dynamically mounted component.' },
      { key: 'Escape', action: 'Closes the dialog and completes afterClosed() with undefined.' },
    ],
    ariaNotes: 'Interoperable with NDialogService and N_DIALOG_DATA; disposes cleanly on route navigation.',
  },
  {
    slug: 'popover',
    name: 'Popover',
    symbol: 'NPopoverComponent',
    selector: 'n-popover / [nPopover]',
    category: 'Overlay',
    summary: 'Anchored floating panel supporting both declarative <n-popover #op> (toggle/show/hide) and [nPopover] directive triggers.',
    heroTone: 'violet',
    storybookPath: sb('/docs/overlay-popover--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-popover--preview-open' },
      { label: 'Declarative #op', id: 'overlay-popover--declarative' },
      { label: 'Directive Triggers', id: 'overlay-popover--popover-basic' },
      { label: 'Template Ref', id: 'overlay-popover--popover-template' },
    ],
    sourceDir: 'packages/ui/src/popover',
    usageCode: `import { NPopoverComponent, NButton } from '@neuralangular/angular-ui';

<n-button (click)="op.toggle($event)">Inspect Edge Node</n-button>
<n-popover #op ariaLabel="Edge node" position="bottom" [showCloseIcon]="true">
  <p>Streaming SSR · SWR 300s · Strict CSP Nonce</p>
</n-popover>`,
    tokens: ['--n-popover-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-text-1'],
    classes: ['.n-popover', '.n-popover--declarative', '.n-popover__close', '.n-popover-overlay-panel'],
    dos: ['Use Popover for rich contextual inspection, quick filters, or share panels anchored to a button.'],
    donts: ['Use Tooltip instead for short non-interactive text hints.'],
    a11yUseCases: ['Render with role="dialog" and close cleanly on Escape or outside click', 'Keep trigger focus predictable when dismissing'],
    keyboard: [
      { key: 'Enter / Space', action: 'Opens a click popover and moves the focus inside.' },
      { key: 'Tab', action: 'Focus on the trigger also opens a popover with nPopoverTrigger="hover" or "focus".' },
      { key: 'Escape', action: 'Closes the open popover and returns the focus to the trigger.' },
    ],
    ariaNotes: 'The trigger gets aria-haspopup and aria-expanded. Name an <n-popover> with ariaLabel. A hover popover stays open while the pointer is over it.',
  },
  {
    slug: 'tooltip',
    name: 'Tooltip',
    symbol: 'NTooltipDirective',
    selector: '[nTooltip]',
    category: 'Overlay',
    summary: 'Directional hover and focus tooltip directive with arrow indicator, configurable delays, and automatic aria-describedby.',
    heroTone: 'blue',
    storybookPath: sb('/docs/overlay-tooltip--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Preview Open', id: 'overlay-tooltip--preview-open' },
      { label: '4 Directions', id: 'overlay-tooltip--positions' },
      { label: 'Focus Trigger', id: 'overlay-tooltip--focus-event' },
      { label: 'Long & Changing Text', id: 'overlay-tooltip--long-and-changing-text' },
    ],
    sourceDir: 'packages/ui/src/tooltip',
    usageCode: `import { NTooltipDirective, NButton } from '@neuralangular/angular-ui';

<n-button
  nTooltip="Purge edge SWR cache tags"
  nTooltipPosition="top"
  [nTooltipShowDelay]="120"
>
  Purge cache
</n-button>`,
    tokens: ['--n-tooltip-bg', '--n-border-2', '--n-text-1'],
    classes: ['.n-tooltip', '.n-tooltip--top', '.n-tooltip--bottom', '.n-tooltip__arrow'],
    dos: ['Keep tooltip copy short (under 10 words) and supplemental rather than essential.'],
    donts: ['Never place clickable buttons or links inside a tooltip—use NPopoverComponent instead.'],
    a11yUseCases: ['Link host element to active tooltip via automatic aria-describedby', 'Allow dismissing hover/focus tooltips with Escape (WCAG 1.4.13)'],
    keyboard: [
      { key: 'Tab', action: 'Reveals tooltip on focus when nTooltipEvent is "both" or "focus".' },
      { key: 'Escape', action: 'Dismisses the visible tooltip without moving focus.' },
    ],
    ariaNotes: 'Attaches role="tooltip" in Angular CDK Overlay only in the browser, keeping SSR HTML deterministic. The tooltip stays open while the pointer is over it (WCAG 1.4.13).',
  },
  {
    slug: 'message',
    name: 'Message',
    symbol: 'NMessage',
    selector: 'n-message',
    category: 'Messages',
    summary: 'Inline contextual feedback component supporting 6 severities, filled/outlined/simple variants, 3 sizes, form validation, closable exit animations, and auto-dismiss life.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/messages-message--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Severities', id: 'messages-message--severities' },
      { label: 'Variants', id: 'messages-message--variants' },
      { label: 'Sizes', id: 'messages-message--sizes' },
      { label: 'Form Validation', id: 'messages-message--form-validation' },
      { label: 'Closable & Dynamic', id: 'messages-message--closable-and-dynamic' },
    ],
    sourceDir: 'packages/ui/src/message',
    usageCode: `import { NMessage } from '@neuralangular/angular-ui';

<n-message severity="success">Deployment promoted across 14 edge regions.</n-message>
<n-message severity="info">Incremental hydration is active for 8 route blocks.</n-message>
<n-message severity="warn">Canary rollout is pinned at 15%.</n-message>
<n-message severity="error">Missing OPENAI_API_KEY in staging environment.</n-message>`,
    examples: [
      {
        id: 'message-variants',
        title: 'Visual variants (Filled, Outlined & Simple)',
        description:
          'Choose filled for standard status callouts, outlined for lighter visual density on dark surfaces, or simple (borderless) for inline form field feedback.',
        lang: 'html',
        code: `<n-message severity="info" variant="filled">
  Filled tonal surface with matching semantic border.
</n-message>

<n-message severity="success" variant="outlined">
  Transparent background with crisp semantic outline.
</n-message>

<n-message severity="error" variant="simple" size="small">
  Canonical origin must start with https:// in production.
</n-message>`,
      },
      {
        id: 'message-form-validation',
        title: 'Reactive Forms inline validation',
        description:
          'Pair NMessage with Angular Reactive Forms and @if blocks using variant="simple" and size="small" for crisp, accessible field-level errors without layout jump.',
        lang: 'html',
        code: `<div class="field-group">
  <n-input label="Canonical Origin" formControlName="origin" />
  @if (form.controls.origin.touched && form.controls.origin.invalid) {
    <n-message severity="error" variant="simple" size="small">
      Enter a valid HTTPS origin (e.g. https://store.example).
    </n-message>
  }
</div>`,
      },
      {
        id: 'message-closable-life',
        title: 'Closable & auto-dismissing messages (life)',
        description:
          'Enable [closable]="true" to animate exit with n-scale-out and emit (close), or set [life]="4000" for transient inline notices that remove themselves automatically.',
        lang: 'html',
        code: `<!-- User-dismissible inline message -->
<n-message severity="warn" [closable]="true" (close)="onDismissed()">
  Edge cache purge is running in the background.
</n-message>

<!-- Auto-dismissing inline status (SSR-safe browser timer) -->
<n-message severity="success" [life]="4000">
  Route manifest synced cleanly.
</n-message>`,
      },
      {
        id: 'message-sizes-icons',
        title: 'Sizes & custom Lucide icons',
        description:
          'Scale messages with small, normal, or large, override the default severity icon via [icon], or suppress icons with [showIcon]="false".',
        lang: 'html',
        code: `<n-message severity="info" size="small">Compact helper hint</n-message>
<n-message severity="secondary" icon="shield">Custom Lucide icon override</n-message>
<n-message severity="contrast" size="large" [showIcon]="false">
  High-contrast announcement without icon
</n-message>`,
      },
    ],
    comparison: [
      { component: 'NMessage', bestFor: 'Inline form validation, section hints, compact status rows', blocking: 'No (in-flow)', persistence: 'Static, closable, or timed via life' },
      { component: 'NToastComponent', bestFor: 'Global async operation feedback (saves, deploys, errors)', blocking: 'No (floating overlay)', persistence: 'Auto-dismiss (default 3–4s) or sticky' },
      { component: 'NAlert', bestFor: 'Structured banners with title, description & action buttons', blocking: 'No (in-flow)', persistence: 'Persistent until resolved or closed' },
      { component: 'NConfirmDialog', bestFor: 'Irreversible or destructive user decisions', blocking: 'Yes (modal backdrop)', persistence: 'Until user clicks Accept or Cancel' },
    ],
    tokens: ['--n-color-success', '--n-color-primary-bright', '--n-color-warning', '--n-color-danger', '--n-surface-2', '--n-radius-md', '--n-ease-decelerate'],
    classes: ['.n-message', '.n-message--success', '.n-message--info', '.n-message--warn', '.n-message--error', '.n-message--secondary', '.n-message--contrast', '.n-message--outlined', '.n-message--simple', '.n-message--leaving'],
    dos: [
      'Use variant="simple" and size="small" directly underneath form controls for clean validation feedback.',
      'Choose warn/error severities only for genuine blockers or risks so screen-reader assertive announcements stay meaningful.',
      'Provide concise, actionable phrasing that explains both what happened and how to fix it.',
    ],
    donts: [
      'Do not use NMessage for transient global notifications after async saves—use NToastComponent instead.',
      'Avoid setting very short life timers (< 3000ms) on long error messages that users need time to read.',
    ],
    useCases: [
      {
        id: 'uc-msg-form-validation',
        domain: 'Enterprise Form',
        title: 'Inline reactive form validation directly below fields',
        context: 'Users need immediate, field-scoped correction guidance without shifting the entire page layout or triggering floating toast clutter.',
        recommendedPattern: 'Render <n-message severity="error" variant="simple" size="small"> bound to Angular FormControl invalid && touched state.',
        whyItWorks: 'Uses role="alert" automatically for error/warn severities while keeping visual weight light enough for dense forms.',
        antiPattern: 'Broadcasting field-level validation errors as floating NToastComponent notifications in the top-right corner.',
      },
    ],
    a11yUseCases: [
      'Automatically announce error and warning messages via role="alert" and aria-live="assertive"',
      'Announce informational and success feedback politely via role="status" and aria-live="polite"',
      'Dismiss closable messages via keyboard focus and Enter/Space on the close button',
    ],
    keyboard: [
      { key: 'Tab', action: 'Moves focus to the close button when [closable]="true".' },
      { key: 'Enter / Space', action: 'Triggers animated dismissal when the close button is focused.' },
    ],
    ariaNotes: 'Renders deterministic SSR HTML with aria-atomic="true". Browser-only auto-dismiss timers are guarded by isPlatformBrowser() and respect prefers-reduced-motion: reduce.',
  },
  {
    slug: 'toast',
    name: 'Toast',
    symbol: 'NToastComponent',
    selector: 'n-toast',
    category: 'Messages',
    summary: 'Non-blocking floating notification stack with directional enter/exit animations across 7 viewport positions, supporting both declarative <n-toast> + NMessageService and imperative NToastService.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/messages-toast--docs'),
    liveHeight: 380,
    liveStories: [
      { label: 'Preview Open', id: 'messages-toast--preview-open' },
      { label: 'Severities', id: 'messages-toast--basic' },
      { label: '7 Positions', id: 'messages-toast--positions' },
      { label: 'Sticky & Multiple', id: 'messages-toast--sticky-and-multiple' },
      { label: 'NToastService', id: 'messages-toast--service-api' },
    ],
    sourceDir: 'packages/ui/src/toast',
    usageCode: `import { Component, inject } from '@angular/core';
import { NButton, NMessageService, NToastComponent } from '@neuralangular/angular-ui';

@Component({
  standalone: true,
  imports: [NButton, NToastComponent],
  template: \`
    <n-toast position="top-end" />
    <n-button (click)="notify()">Deploy release</n-button>
  \`,
})
export class DeployBarComponent {
  private readonly messages = inject(NMessageService);

  notify() {
    this.messages.add({
      severity: 'success',
      summary: 'Deployment promoted',
      detail: 'Edge cache warmed across 14 global regions.',
      life: 4000,
    });
  }
}`,
    examples: [
      {
        id: 'toast-positions-keys',
        title: '7 viewport positions & targeted keys',
        description:
          'Anchor toasts to top-start, top-center, top-end, bottom-start, bottom-center, bottom-end, or center. `start` and `end` follow the reading direction. Use the key attribute to isolate multiple toast regions in one app.',
        lang: 'typescript',
        code: `<!-- Shell template -->
<n-toast position="top-end" key="global" />
<n-toast position="bottom-center" key="billing" />

// Target a specific region
this.messageService.add({
  key: 'billing',
  severity: 'info',
  summary: 'Invoice generated',
  detail: 'Receipt #INV-2026-091 sent to billing@acme.dev.',
});`,
      },
      {
        id: 'toast-sticky-batch-clear',
        title: 'Sticky notifications, batch addAll() & clear()',
        description:
          'Set sticky: true so critical alerts remain until manually closed, push multiple toasts in one call with addAll(), and clear a region with clear(key?).',
        lang: 'typescript',
        code: `// Persistent until user clicks close
this.messageService.add({
  severity: 'warn',
  summary: 'Manual rollback required',
  detail: 'Canary cohort B exceeded p95 latency SLA.',
  sticky: true,
});

// Batch multiple notifications
this.messageService.addAll([
  { severity: 'success', summary: 'Build passed', detail: '28.4 kB gzip' },
  { severity: 'info', summary: 'Canary verified', detail: '14 / 14 checks' },
]);

// Dismiss all active toasts
this.messageService.clear();`,
      },
      {
        id: 'toast-imperative-service',
        title: 'Zero-tag imperative API (NToastService)',
        description:
          'Prefer calling toasts directly from services or interceptors without placing <n-toast /> in templates? Inject NToastService backed by Angular CDK Overlay.',
        lang: 'typescript',
        code: `import { inject } from '@angular/core';
import { NToastService } from '@neuralangular/angular-ui';

const toast = inject(NToastService);

toast.success('Deployment live on Vercel Edge.', {
  title: 'Production updated',
  position: 'bottom-end',
  duration: 4000,
});

toast.error('Rate limit exceeded on /api/chat.', {
  title: '429 Too Many Requests',
  sticky: true,
});`,
      },
    ],
    serviceApi: {
      name: 'NMessageService & NToastService',
      description: 'Use NMessageService with declarative <n-toast /> (PrimeNG pattern) or NToastService for zero-template CDK overlay notifications.',
      methods: [
        { prop: 'NMessageService.add(msg)', type: '(message: NToastMessage) => void', defaultVal: '—', description: 'Pushes a single toast to matching <n-toast> containers.' },
        { prop: 'NMessageService.addAll(msgs)', type: '(messages: NToastMessage[]) => void', defaultVal: '—', description: 'Queues multiple toast notifications at once.' },
        { prop: 'NMessageService.clear(key?)', type: '(key?: string) => void', defaultVal: '—', description: 'Animatedly dismisses all toasts (or only those matching key).' },
        { prop: 'NToastService.show / success / info / warn / error', type: '(message: string, config?: NToastConfig) => NToastRef', defaultVal: '—', description: 'Imperatively opens a CDK-managed toast without a host tag.' },
        { prop: 'NToastService.dismissAll()', type: '() => void', defaultVal: '—', description: 'Dismisses all active CDK overlay toasts with exit animation.' },
      ],
    },
    comparison: [
      { component: 'NToastComponent', bestFor: 'Transient async feedback (saved, deployed, copied, network error)', blocking: 'No (floating overlay)', persistence: 'Auto-dismiss (3–4s) or sticky' },
      { component: 'NMessage', bestFor: 'Inline validation or contextual page-section notes', blocking: 'No (in-flow)', persistence: 'Stays inline in layout flow' },
      { component: 'NConfirmPopup', bestFor: 'Inline yes/no confirmation anchored to a button', blocking: 'Light dismiss', persistence: 'Until accepted or dismissed' },
      { component: 'NConfirmDialog', bestFor: 'High-stakes destructive actions requiring focus trap', blocking: 'Yes (modal backdrop)', persistence: 'Until accepted or cancelled' },
    ],
    tokens: ['--n-toast-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-z-toast', '--n-color-success', '--n-color-warning', '--n-color-danger'],
    classes: ['.n-toast-container', '.n-toast', '.n-toast--success', '.n-toast--info', '.n-toast--warn', '.n-toast--error', '.n-toast--secondary', '.n-toast--contrast', '.n-toast--leaving'],
    dos: [
      'Mount one global <n-toast position="top-end" /> in your root shell so route transitions never clip notifications.',
      'Enable [preventOpenDuplicates]="true" when polling or network retries could emit identical error toasts.',
      'Use sticky: true for critical failure messages that include recovery steps.',
    ],
    donts: [
      'Do not put multi-paragraph forms or required decisions inside a toast—use NDialogComponent or NConfirmDialog.',
      'Avoid firing more than 3–4 simultaneous toasts; group batch results into a single summary notification.',
    ],
    a11yUseCases: [
      'Announce warn/error toasts immediately with role="alert" and aria-live="assertive"',
      'Announce info/success toasts without interrupting speech via role="status" and aria-live="polite"',
      'Collapse directional slide animations cleanly under prefers-reduced-motion: reduce',
    ],
    keyboard: [
      { key: 'Tab', action: 'Reaches the dismiss button on active closable toasts.' },
      { key: 'Enter / Space', action: 'Dismisses the focused toast with animated exit.' },
    ],
    ariaNotes: '100% SSR-safe: timers and CDK overlays only run in the browser (isPlatformBrowser). Directional enter/exit animations respect prefers-reduced-motion: reduce.',
  },
  {
    slug: 'accordion',
    name: 'Accordion',
    symbol: 'NAccordion',
    selector: 'n-accordion',
    category: 'Panel',
    summary: 'Groups stacked collapsible sections with single or multiple active tabs, Lucide icons, and smooth reveal transitions.',
    heroTone: 'violet',
    storybookPath: sb('/docs/components-accordion--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Single Expand', id: 'components-accordion--default' },
      { label: 'Multiple Open', id: 'components-accordion--multiple' },
    ],
    sourceDir: 'packages/ui/src/accordion',
    usageCode: `import { NAccordion, NAccordionTab } from '@neuralangular/angular-ui';

<n-accordion [multiple]="false">
  <n-accordion-tab header="SSR Routing & Edge Cache" icon="sparkles" [selected]="true">
    <p>Define per-route render modes and localized Vary headers.</p>
  </n-accordion-tab>
  <n-accordion-tab header="Canary Security Verification" icon="shield">
    <p>Verify zero secret leaks across T1–T14 in CI.</p>
  </n-accordion-tab>
</n-accordion>`,
    examples: [
      {
        id: 'accordion-multiple',
        title: 'Multiple expanded sections',
        description: 'Set [multiple]="true" when users need to compare several sections simultaneously (such as regional telemetry or multi-group settings).',
        lang: 'html',
        code: `<n-accordion [multiple]="true">
  <n-accordion-tab header="Region: US East (iad1)" icon="activity" [selected]="true">
    TTFB p95: 38ms · Cache hit ratio: 98.6%
  </n-accordion-tab>
  <n-accordion-tab header="Region: EU Central (fra1)" icon="activity" [selected]="true">
    TTFB p95: 44ms · Cache hit ratio: 97.9%
  </n-accordion-tab>
</n-accordion>`,
      },
    ],
    tokens: ['--n-surface-1', '--n-border-subtle', '--n-radius-lg', '--n-text-1', '--n-text-2'],
    classes: ['.n-accordion', '.n-accordion-tab', '.n-accordion-tab--active'],
    dos: ['Use Accordions to progressively disclose dense documentation, FAQs, or inspector groups.'],
    donts: ['Avoid more than two levels of accordions. Use NTree for deep hierarchies.'],
    a11yUseCases: ['Expand and collapse sections using Enter or Space', 'Communicate expanded state clearly with aria-expanded'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus between accordion tab headers.' },
      { key: 'Enter / Space', action: 'Toggles the focused section open or closed.' },
    ],
    ariaNotes: 'Each header is a button with aria-expanded and aria-controls. Closed content cannot receive focus.',
  },
  {
    slug: 'card',
    name: 'Card',
    symbol: 'NCard',
    selector: 'n-card',
    category: 'Panel',
    summary: 'Composable surface container with header, title, content, footer slots, and interactive gradient borders.',
    heroTone: 'violet',
    storybookPath: sb('/docs/components-card--docs'),
    liveHeight: 380,
    liveStories: [
      { label: 'Variants', id: 'components-card--variants' },
      { label: 'Composition', id: 'components-card--composition' },
      { label: 'Basic', id: 'components-card--basic' },
    ],
    sourceDir: 'packages/ui/src/card',
    usageCode: `import { NCard, NCardHeader, NCardTitle, NCardContent, NCardFooter, NButton } from '@neuralangular/angular-ui';

<n-card [interactive]="true">
  <n-card-header>
    <n-card-title>SSR Runtime Health</n-card-title>
  </n-card-header>
  <n-card-content>All 14 canary checks passed with zero secret leaks.</n-card-content>
  <n-card-footer>
    <n-button variant="primary" size="sm">Inspect report</n-button>
  </n-card-footer>
</n-card>`,
    tokens: ['--n-surface-1', '--n-surface-2', '--n-border-1', '--n-gradient-border', '--n-radius-lg'],
    classes: ['.n-card', '.n-card--interactive', '.n-card__header', '.n-card__content', '.n-card__footer'],
    dos: ['Group related metadata, status, and actions into one scannable card surface.'],
    donts: ['interactive only adds the hover effect. Put a link or a button inside the card so it works with the keyboard.'],
    a11yUseCases: ['Preserve logical heading order inside NCardTitle', 'Maintain contrast across dark and light surfaces'],
    keyboard: [
      { key: 'Tab', action: 'Traverses interactive buttons or links within card actions.' },
    ],
    ariaNotes: 'Pure semantic container with zero unguarded browser globals for SSR safety.',
  },
  {
    slug: 'divider',
    name: 'Divider',
    symbol: 'NDivider',
    selector: 'n-divider',
    category: 'Panel',
    summary: 'Semantic horizontal or vertical separator supporting solid, dashed, and dotted strokes with aligned labels or badges.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/panel-divider--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Types & Alignment', id: 'panel-divider--types-and-alignment' },
      { label: 'Vertical Layout', id: 'panel-divider--vertical' },
    ],
    sourceDir: 'packages/ui/src/divider',
    usageCode: `import { NDivider, NBadge } from '@neuralangular/angular-ui';

<n-divider />
<n-divider type="dashed" align="center">
  <n-badge variant="primary" size="sm">OR</n-badge>
</n-divider>
<n-divider layout="vertical" align="center">OR</n-divider>`,
    examples: [
      {
        id: 'divider-vertical',
        title: 'Vertical flex split with centered label',
        description: 'Place layout="vertical" between flex siblings to separate side-by-side options cleanly.',
        lang: 'html',
        code: `<div style="display:flex; align-items:center; height:120px;">
  <div style="flex:1">SSR Node Function</div>
  <n-divider layout="vertical" align="center">OR</n-divider>
  <div style="flex:1">Edge Prerender Asset</div>
</div>`,
      },
    ],
    tokens: ['--n-border-1', '--n-text-3', '--n-space-4'],
    classes: ['.n-divider', '.n-divider--horizontal', '.n-divider--vertical', '.n-divider--dashed', '.n-divider--dotted', '.n-divider__content'],
    dos: ['Use dividers sparingly to separate distinct logical groups when spacing alone is insufficient.'],
    donts: ['Avoid placing dividers between every list item if zebra contrast or spacing already creates clarity.'],
    a11yUseCases: ['Expose role="separator" and aria-orientation cleanly to assistive technologies'],
    keyboard: [
      { key: 'None', action: 'Purely presentational/structural separator; skipped during keyboard tabbing.' },
    ],
    ariaNotes: 'The line is a separator with its orientation. Screen readers also read its text.',
  },
  {
    slug: 'fieldset',
    name: 'Fieldset',
    symbol: 'NFieldset',
    selector: 'n-fieldset',
    category: 'Panel',
    summary: 'Native semantic <fieldset> and <legend> container with optional smooth CSS grid-row toggleable collapse and custom legend slot.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/panel-fieldset--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Static & Toggleable', id: 'panel-fieldset--basic' },
      { label: 'Custom Legend Slot', id: 'panel-fieldset--custom-legend' },
    ],
    sourceDir: 'packages/ui/src/fieldset',
    usageCode: `import { NFieldset } from '@neuralangular/angular-ui';

<n-fieldset legend="Canary Security Policy" icon="shield" [toggleable]="true" [(collapsed)]="isCollapsed">
  Configure secret redaction, CSRF origin rules, and rate-limit stores.
</n-fieldset>`,
    examples: [
      {
        id: 'fieldset-custom-legend',
        title: 'Custom legend slot with status badge',
        description: 'Project badges, avatars, or counters into [nFieldsetLegend] while keeping native <legend> semantics.',
        lang: 'html',
        code: `<n-fieldset [toggleable]="true">
  <span nFieldsetLegend style="display:inline-flex;align-items:center;gap:8px">
    <span>Production Environment</span>
    <n-badge variant="success" size="sm">Verified</n-badge>
  </span>
  All 14 threat checks verified cleanly.
</n-fieldset>`,
      },
    ],
    tokens: ['--n-surface-1', '--n-surface-2', '--n-border-1', '--n-color-primary', '--n-transition-base'],
    classes: ['.n-fieldset', '.n-fieldset--toggleable', '.n-fieldset--collapsed', '.n-fieldset__legend', '.n-fieldset__toggle'],
    dos: ['Use NFieldset to group related form inputs or policy sections that benefit from a clear semantic legend.'],
    donts: ['Use NPanel instead when you need header action buttons and a structured footer bar.'],
    a11yUseCases: ['Group related form controls semantically via native <fieldset> + <legend>', 'Toggle content with aria-expanded and aria-controls when toggleable is enabled'],
    keyboard: [
      { key: 'Tab', action: 'Focuses the legend toggle button when [toggleable]="true".' },
      { key: 'Enter / Space', action: 'Smoothly collapses or expands the fieldset body.' },
    ],
    ariaNotes: 'A native fieldset, so screen readers say its legend with each field. The toggle reports its state with aria-expanded.',
  },
  {
    slug: 'panel',
    name: 'Panel',
    symbol: 'NPanel',
    selector: 'n-panel',
    category: 'Panel',
    summary: 'Structured container with header, subheader, icon badge, [nPanelIcons] action slot, [nPanelFooter], and smooth toggleable collapse.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/panel-panel--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Header, Icons & Footer', id: 'panel-panel--basic' },
      { label: 'Surface Variants', id: 'panel-panel--variants' },
    ],
    sourceDir: 'packages/ui/src/panel',
    usageCode: `import { NPanel, NBadge, NButton } from '@neuralangular/angular-ui';

<n-panel
  header="Edge Route Configuration"
  subheader="Localized CDN cache headers and SWR rules"
  icon="settings"
  variant="elevated"
  [toggleable]="true"
>
  <n-badge nPanelIcons variant="success" size="sm">Active</n-badge>
  <p>Routes matched by /products/:slug revalidate every 300s.</p>
  <div nPanelFooter>
    <span>Last verified 2m ago</span>
    <n-button variant="primary" size="sm">Sync manifest</n-button>
  </div>
</n-panel>`,
    comparison: [
      { component: 'NPanel', bestFor: 'Collapsible sections with header toolbars, subheaders, and footers', blocking: 'No', persistence: 'Collapsible in-flow' },
      { component: 'NCard', bestFor: 'Dashboard tiles, summary surfaces, and interactive grid cards', blocking: 'No', persistence: 'Always visible' },
      { component: 'NFieldset', bestFor: 'Grouped form controls requiring native <fieldset>/<legend>', blocking: 'No', persistence: 'Optionally collapsible' },
      { component: 'NAccordion', bestFor: 'Multiple mutually exclusive or stacked collapsible items', blocking: 'No', persistence: 'Single or multi-expand' },
    ],
    tokens: ['--n-surface-1', '--n-surface-2', '--n-border-1', '--n-elevation-3', '--n-transition-base'],
    classes: ['.n-panel', '.n-panel--outlined', '.n-panel--elevated', '.n-panel--collapsed', '.n-panel__header', '.n-panel__footer'],
    dos: ['Use NPanel for collapsible dashboard widgets or configuration panels with header actions and footers.'],
    donts: ['Use NCard for lightweight non-collapsible content tiles in multi-column grids.'],
    a11yUseCases: ['Expose aria-expanded and aria-controls on the collapse button', 'Respect prefers-reduced-motion on height and chevron transitions'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus across [nPanelIcons] controls and the collapse button.' },
      { key: 'Enter / Space', action: 'Toggles collapsed state when the collapse button has focus.' },
    ],
    ariaNotes: 'The title is a heading. Set headingLevel to fit the outline of the page. The collapse button takes its name from the title.',
  },
  {
    slug: 'scroll-area',
    name: 'ScrollArea',
    symbol: 'NScrollArea',
    selector: 'n-scroll-area',
    category: 'Panel',
    summary: 'SSR-safe custom scrollbar container supporting vertical, horizontal, and bidirectional overflow with keyboard focusability.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/panel-scroll-area--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Vertical Log', id: 'panel-scroll-area--basic' },
      { label: 'Horizontal Strip', id: 'panel-scroll-area--horizontal' },
    ],
    sourceDir: 'packages/ui/src/scroll-area',
    usageCode: `import { NScrollArea } from '@neuralangular/angular-ui';

<n-scroll-area height="240px" orientation="vertical" ariaLabel="SSR audit log">
  <!-- Long list, logs, or telemetry rows -->
</n-scroll-area>`,
    examples: [
      {
        id: 'scroll-area-horizontal',
        title: 'Horizontal card strip',
        description: 'Set orientation="horizontal" to create sleek horizontal scrolling trays for edge regions, media thumbnails, or filter chips.',
        lang: 'html',
        code: `<n-scroll-area orientation="horizontal" ariaLabel="Edge PoPs">
  <div style="display:flex; gap:12px; width:max-content;">
    @for (pop of edgePops; track pop) {
      <div class="pop-card">{{ pop }}</div>
    }
  </div>
</n-scroll-area>`,
      },
    ],
    tokens: ['--n-surface-1', '--n-border-1', '--n-color-primary-bright', '--n-focus-ring', '--n-radius-lg'],
    classes: ['.n-scroll-area', '.n-scroll-area--vertical', '.n-scroll-area--horizontal', '.n-scroll-area--both', '.n-scroll-area--md'],
    dos: ['Always provide a descriptive ariaLabel when wrapping logs, tables, or long lists in NScrollArea.'],
    donts: ['Avoid nesting multiple vertical scroll areas inside one another to prevent scroll trapping.'],
    a11yUseCases: ['Focus the scroll container via Tab (tabindex="0") and scroll using Arrow / PageUp / PageDown keys'],
    keyboard: [
      { key: 'Tab', action: 'Focuses the region when its content does not fit.' },
      { key: 'Arrow keys / PageUp / PageDown', action: 'Scrolls content smoothly along enabled axes.' },
    ],
    ariaNotes: 'The area is a tab stop only when its content does not fit. ariaLabel says what it holds.',
  },
  {
    slug: 'splitter',
    name: 'Splitter',
    symbol: 'NSplitter',
    selector: 'n-splitter',
    category: 'Panel',
    summary: 'Resizable horizontal, vertical, and nested split panes using Pointer Capture and full keyboard arrow resizing.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/panel-splitter--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Nested Layout', id: 'panel-splitter--nested' },
      { label: 'Horizontal', id: 'panel-splitter--horizontal' },
      { label: 'Vertical', id: 'panel-splitter--vertical' },
    ],
    sourceDir: 'packages/ui/src/splitter',
    usageCode: `import { NSplitter } from '@neuralangular/angular-ui';

<n-splitter layout="horizontal" [(size)]="leftPane" [minSize]="20" [maxSize]="80" (resizeEnd)="onResize($event)">
  <div nSplitterFirst>Routes sidebar ({{ leftPane }}%)</div>
  <div nSplitterSecond>Live SSR inspector</div>
</n-splitter>`,
    examples: [
      {
        id: 'splitter-nested',
        title: 'Nested IDE-style workspace',
        description: 'Nest a vertical <n-splitter> inside [nSplitterSecond] of a horizontal splitter for multi-pane developer tools.',
        lang: 'html',
        code: `<n-splitter layout="horizontal" [size]="35">
  <div nSplitterFirst>File Tree</div>
  <div nSplitterSecond>
    <n-splitter layout="vertical" [size]="60">
      <div nSplitterFirst>Code Editor</div>
      <div nSplitterSecond>Terminal & Telemetry</div>
    </n-splitter>
  </div>
</n-splitter>`,
      },
    ],
    tokens: ['--n-surface-1', '--n-border-1', '--n-color-primary-bright', '--n-radius-lg'],
    classes: ['.n-splitter', '.n-splitter--horizontal', '.n-splitter--vertical', '.n-splitter--dragging', '.n-splitter__gutter'],
    dos: ['Set sensible minSize/maxSize bounds so panes never collapse into unreadable slivers.'],
    donts: ['Avoid using NSplitter for simple fixed-width responsive layouts—use CSS Grid instead.'],
    a11yUseCases: ['Resize split panes completely via keyboard using role="separator" with aria-valuenow/min/max'],
    keyboard: [
      { key: 'ArrowLeft / ArrowRight', action: 'Adjusts horizontal split percentage by step (5%).' },
      { key: 'ArrowUp / ArrowDown', action: 'Adjusts vertical split percentage by step (5%).' },
      { key: 'Home / End', action: 'Snaps split directly to minSize or maxSize.' },
    ],
    ariaNotes: 'The divider is a separator with its orientation and value. Set ariaLabel to say what it resizes.',
  },
  {
    slug: 'stepper',
    name: 'Stepper',
    symbol: 'NStepper',
    selector: 'n-stepper',
    category: 'Panel',
    summary: 'Multi-step wizard and workflow progression bar with completed, active, and upcoming step states plus projected step content.',
    heroTone: 'emerald',
    storybookPath: sb('/docs/actions-menus-stepper--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Design System', id: 'actions-menus-stepper--design-system' },
      { label: 'Pipeline Steps', id: 'actions-menus-stepper--pipeline-steps' },
    ],
    sourceDir: 'packages/ui/src/stepper',
    usageCode: `import { NStepper, NStep, NButton } from '@neuralangular/angular-ui';

<n-stepper [activeStep]="step()">
  <n-step label="Configure" icon="settings" completedIcon="check">
    <p>Define routes and cache policy.</p>
    <n-button size="sm" (click)="step.set(1)">Next →</n-button>
  </n-step>
  <n-step label="Verify" icon="shield" completedIcon="check">
    <p>Run neural-verify canary checks.</p>
  </n-step>
  <n-step label="Deploy" icon="zap" completedIcon="check">
    <p>Ship to Vercel Build Output v3.</p>
  </n-step>
</n-stepper>`,
    tokens: ['--n-color-success', '--n-progress-fill-primary', '--n-surface-2', '--n-gradient-border-primary'],
    classes: ['.n-stepper', '.n-stepper__step--completed', '.n-stepper__step--active', '.n-stepper__connector', '.n-stepper__content'],
    dos: ['Use NStepper for linear multi-step onboarding, deployment wizards, or AI pipeline stages.'],
    donts: ['Use NTabs instead when users can freely jump between independent views in any order.'],
    a11yUseCases: ['Convey completed, current, and remaining step status clearly', 'Name the content of the active step after its label'],
    keyboard: [
      { key: 'Tab', action: 'Moves through controls and Next/Back buttons inside the active step panel.' },
    ],
    ariaNotes: 'The steps are a list. The active one has aria-current="step", and completed ones include the text “Completed” for screen readers. The content is a group named after the active step.',
  },
  {
    slug: 'tabs',
    name: 'Tabs',
    symbol: 'NTabs',
    selector: 'n-tabs',
    category: 'Panel',
    summary: 'Organize sibling views with underline (line) and segmented (pill) tab bars, icons, badges, animated NTabPanel reveals, and Reactive Forms CVA.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/panel-tabs--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Line Variant', id: 'panel-tabs--basic' },
      { label: 'Pill Variant', id: 'panel-tabs--pill-variant' },
      { label: 'Panels inside', id: 'panel-tabs--panels-inside' },
    ],
    sourceDir: 'packages/ui/src/tabs',
    usageCode: `import { NTabs, NTabItem, NTabPanel } from '@neuralangular/angular-ui';

<n-tabs value="overview" ariaLabel="Project">
  <n-tab-item value="overview" label="Overview" icon="info" />
  <n-tab-item value="routes" label="Routes" icon="link" badge="14" />
  <n-tab-item value="security" label="Security" icon="shield" />

  <n-tab-panel value="overview">Overview content…</n-tab-panel>
  <n-tab-panel value="routes">Routes content…</n-tab-panel>
  <n-tab-panel value="security">Security content…</n-tab-panel>
</n-tabs>`,
    examples: [
      {
        id: 'tabs-pill-cva',
        title: 'Segmented pill variant & Reactive Forms binding',
        description: 'NTabs implements ControlValueAccessor so you can bind active tab state directly to a FormControl.',
        lang: 'html',
        code: `<n-tabs variant="pill" size="sm" formControlName="deployTarget">
  <n-tab-item value="edge" label="Vercel Edge" icon="zap" />
  <n-tab-item value="node" label="Node 22" icon="cpu" />
  <n-tab-item value="static" label="Static SSG" icon="box" />
</n-tabs>`,
      },
    ],
    tokens: ['--n-color-primary-bright', '--n-gradient-primary-secondary', '--n-surface-2', '--n-border-1'],
    classes: ['.n-tabs', '.n-tabs--pill', '.n-tab-item', '.n-tab-item--selected', '.n-tab-panel'],
    dos: ['Keep tab labels concise (1–2 words) so tabs stay single-line without awkward wrapping.'],
    donts: ['Do not use tabs for sequential multi-step wizards—use NStepper instead.'],
    a11yUseCases: ['Expose role="tablist", role="tab", aria-selected, and role="tabpanel"', 'Preserve high-contrast focus-visible rings on every tab button'],
    keyboard: [
      { key: 'Tab', action: 'Goes to the active tab, and then to its content.' },
      { key: 'ArrowLeft / ArrowRight', action: 'Moves to the previous or next tab and selects it.' },
      { key: 'Home / End', action: 'Selects the first or last tab.' },
      { key: 'Enter / Space', action: 'Activates the focused tab and reveals its NTabPanel.' },
    ],
    ariaNotes: 'The active tab is the only tab stop. Panels inside n-tabs are linked to their tab. Set ariaLabel to name the group.',
  },
  {
    slug: 'toolbar',
    name: 'Toolbar',
    symbol: 'NToolbar',
    selector: 'n-toolbar',
    category: 'Panel',
    summary: 'Responsive frosted-glass action bar with [nToolbarStart], [nToolbarCenter], and [nToolbarEnd] projection slots, compact density, and sticky positioning.',
    heroTone: 'blue',
    storybookPath: sb('/docs/panel-toolbar--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Start / Center / End', id: 'panel-toolbar--basic' },
      { label: 'Compact Density', id: 'panel-toolbar--compact' },
      { label: 'Sticky', id: 'panel-toolbar--sticky' },
    ],
    sourceDir: 'packages/ui/src/toolbar',
    usageCode: `import { NToolbar, NButton, NBadge, NIcon } from '@neuralangular/angular-ui';

<n-toolbar density="comfortable" [bordered]="true" [sticky]="true">
  <div nToolbarStart>
    <n-button variant="secondary" size="sm">New Route</n-button>
  </div>
  <div nToolbarCenter>
    <span>neural-prod-edge</span>
    <n-badge variant="success" size="sm">v0.3.0</n-badge>
  </div>
  <div nToolbarEnd>
    <n-button variant="primary" size="sm">Deploy</n-button>
  </div>
</n-toolbar>`,
    tokens: ['--n-toolbar-bg', '--n-toolbar-border', '--n-z-sticky', '--n-space-5'],
    classes: ['.n-toolbar', '.n-toolbar--compact', '.n-toolbar--bordered', '.n-toolbar--sticky', '.n-toolbar__start', '.n-toolbar__center', '.n-toolbar__end'],
    dos: ['Group creation/navigation controls in [nToolbarStart], title/status in [nToolbarCenter], and primary CTA in [nToolbarEnd].'],
    donts: ['Avoid overcrowding toolbars with more than 4–5 primary controls; move secondary actions into NSplitButton or NPopoverComponent.'],
    a11yUseCases: ['Group action controls semantically inside <header role="toolbar">', 'Stack gracefully on mobile viewports under 700px'],
    keyboard: [
      { key: 'Tab', action: 'Moves cleanly across projected buttons and controls from start to end.' },
    ],
    ariaNotes: 'The bar has role="toolbar". Set ariaLabel when the page has more than one. Each control is a tab stop.',
  },
  {
    slug: 'breadcrumb',
    name: 'Breadcrumb',
    symbol: 'NBreadcrumb',
    selector: 'n-breadcrumb',
    category: 'Menu',
    summary: 'Contextual navigation trail supporting chevron, slash, and dot separators, home icons, gradient current segment, and link/button items.',
    heroTone: 'violet',
    storybookPath: sb('/docs/actions-menus-breadcrumb--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Design System', id: 'actions-menus-breadcrumb--design-system' },
      { label: 'Chevron', id: 'actions-menus-breadcrumb--chevron-separator' },
      { label: 'Slash', id: 'actions-menus-breadcrumb--slash-separator' },
      { label: 'Dot', id: 'actions-menus-breadcrumb--dot-separator' },
    ],
    sourceDir: 'packages/ui/src/breadcrumb',
    usageCode: `import { NBreadcrumb, type NBreadcrumbItem } from '@neuralangular/angular-ui';

items: NBreadcrumbItem[] = [
  { icon: 'home', ariaLabel: 'Home', url: '/' },
  { label: 'Projects', url: '/projects' },
  { label: 'Edge Deployment' },
];

<n-breadcrumb [items]="items" separator="chevron" [activeGradient]="true" />`,
    tokens: ['--n-text-1', '--n-text-3', '--n-text-4', '--n-color-primary-bright', '--n-progress-fill-primary'],
    classes: ['.n-breadcrumb', '.n-breadcrumb__link', '.n-breadcrumb__current', '.n-breadcrumb__current--gradient'],
    dos: ['Place breadcrumbs directly above page titles in hierarchical consoles and documentation portals.'],
    donts: ['Do not replace primary global navigation with breadcrumbs; keep them as secondary location context.'],
    a11yUseCases: ['Expose <nav aria-label="Breadcrumb"> with an ordered <ol> list', 'Mark the final active segment with aria-current="page"'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus across navigable ancestor links and buttons.' },
      { key: 'Enter', action: 'Navigates to the focused ancestor item.' },
    ],
    ariaNotes: 'Pure semantic <nav><ol> markup with automatic javascript: URL filtering and aria-current="page".',
  },
  {
    slug: 'command-menu',
    name: 'CommandMenu',
    symbol: 'NCommandPalette',
    selector: 'n-command-palette',
    category: 'Menu',
    summary: 'Keyboard-first command launcher (Ctrl/⌘K) with live search filtering, grouped actions, shortcut hints, and arrow-key navigation.',
    heroTone: 'blue',
    storybookPath: sb('/docs/components-command-palette--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Basic Palette', id: 'components-command-palette--basic' },
      { label: 'Interactive Search', id: 'components-command-palette--interactive-palette' },
    ],
    sourceDir: 'packages/ui/src/command-palette',
    usageCode: `import { NCommandPalette, NCommandPaletteGroup, NCommandPaletteItem } from '@neuralangular/angular-ui';

<n-command-palette placeholder="Search routes, commands, or docs…">
  <n-command-palette-group label="Actions">
    <n-command-palette-item value="deploy" label="Deploy to Vercel" icon="zap" shortcut="⌘D" />
    <n-command-palette-item value="verify" label="Run Canary Verify" icon="shield" shortcut="⌘V" />
  </n-command-palette-group>
</n-command-palette>`,
    tokens: ['--n-surface-2', '--n-gradient-border', '--n-text-1', '--n-text-3', '--n-color-primary-bright'],
    classes: ['.n-command-palette', '.n-command-palette__search', '.n-command-palette__list', '.n-command-palette__footer'],
    dos: ['Pair NCommandPalette with NDialogComponent or a global Ctrl/⌘K shortcut for power-user navigation.'],
    donts: ['Avoid overloading results with hundreds of ungrouped actions; organize items into clear groups.'],
    a11yUseCases: ['Filter commands as you type and traverse results using ArrowUp / ArrowDown', 'Execute with Enter and dismiss with Escape'],
    keyboard: [
      { key: 'ArrowUp / ArrowDown', action: 'Moves the active highlight through visible command items.' },
      { key: 'Enter', action: 'Executes the highlighted command item.' },
      { key: 'Escape', action: 'Emits close / clears focus.' },
    ],
    ariaNotes: 'The search field is a combobox that announces the active option and says when nothing matches. The pointer and the arrow keys share one highlight.',
  },
  {
    slug: 'context-menu',
    name: 'ContextMenu',
    symbol: 'NContextMenu',
    selector: 'n-context-menu',
    category: 'Menu',
    summary: 'Right-click pointer-anchored CDK overlay menu with nested submenus, keyboard shortcuts, danger actions, and animated pop-in/out.',
    heroTone: 'rose',
    badge: 'New',
    storybookPath: sb('/docs/menu-context-menu--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Preview Open', id: 'menu-context-menu--preview-open' },
      { label: 'Right-Click Zone', id: 'menu-context-menu--basic' },
    ],
    sourceDir: 'packages/ui/src/context-menu',
    usageCode: `import { NContextMenu, type NMenuItem } from '@neuralangular/angular-ui';

<div (contextmenu)="cm.show($event)">Right-click target</div>
<n-context-menu #cm [model]="items" (itemSelect)="onCommand($event)" />`,
    tokens: ['--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-color-danger'],
    classes: ['.n-context-menu', '.n-context-menu__item', '.n-context-menu__submenu', '.n-context-menu__item--danger'],
    dos: ['Use ContextMenu for power-user row actions in tables, canvas workspaces, and file trees.'],
    donts: ['Never hide the only way to reach a critical action inside a right-click menu; provide a visible button too.'],
    a11yUseCases: ['Render with role="menu" and role="menuitem" plus aria-haspopup/aria-expanded on submenus', 'Dismiss cleanly with Escape or clicking outside'],
    keyboard: [
      { key: 'ArrowDown / ArrowUp', action: 'Moves through the entries.' },
      { key: 'ArrowRight / ArrowLeft', action: 'Opens and closes a submenu.' },
      { key: 'Enter / Space', action: 'Runs the focused entry or opens its submenu.' },
      { key: 'Escape', action: 'Closes the submenu, and then the menu.' },
    ],
    ariaNotes: 'The menu and its submenus stay on the screen. The active entry has aria-current. Safe with SSR.',
  },
  {
    slug: 'dock',
    name: 'Dock',
    symbol: 'NDock',
    selector: 'n-dock',
    category: 'Menu',
    summary: 'Frosted-glass macOS-style navigation dock with spring hover magnification across hovered and adjacent icons, tooltips, and active dots.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/menu-dock--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Bottom Dock', id: 'menu-dock--basic' },
      { label: 'Left Dock', id: 'menu-dock--left' },
    ],
    sourceDir: 'packages/ui/src/dock',
    usageCode: `import { NDock, type NDockItem } from '@neuralangular/angular-ui';

items: NDockItem[] = [
  { label: 'Home', icon: 'home', active: true },
  { label: 'Security', icon: 'shield' },
  { label: 'AI Studio', icon: 'sparkles', active: true },
];

<n-dock [model]="items" position="bottom" (itemSelect)="launch($event)" />`,
    tokens: ['--n-surface-2', '--n-surface-3', '--n-overlay-panel-border', '--n-ease-spring', '--n-glow-primary-xs'],
    classes: ['.n-dock', '.n-dock__item--hovered', '.n-dock__item--neighbor', '.n-dock__btn', '.n-dock__dot'],
    dos: ['Use NDock in creative studios, media editors, or floating tool palettes with 4–8 distinct icon destinations.'],
    donts: ['Avoid placing 15+ icons in one dock—group secondary tools inside a submenu or command menu.'],
    a11yUseCases: ['Supply descriptive aria-label on every icon-only dock launcher', 'Disable magnification transforms automatically under prefers-reduced-motion: reduce'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus into the dock and out of it.' },
      { key: 'Arrow keys / Home / End', action: 'Move across the items and show the name of each one.' },
      { key: 'Enter / Space', action: 'Launches the focused dock item.' },
    ],
    ariaNotes: 'Pure CSS spring magnification with zero browser globals; 100% SSR-safe.',
  },
  {
    slug: 'mega-menu',
    name: 'MegaMenu',
    symbol: 'NMegaMenu',
    selector: 'n-mega-menu',
    category: 'Menu',
    summary: 'Multi-column grouped dropdown navigation bar supporting horizontal and vertical orientations plus [nMegaMenuStart] / [nMegaMenuEnd] slots.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/menu-mega-menu--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Horizontal', id: 'menu-mega-menu--basic' },
      { label: 'Vertical', id: 'menu-mega-menu--vertical' },
    ],
    sourceDir: 'packages/ui/src/mega-menu',
    usageCode: `import { NButton, NMegaMenu, type NMegaMenuItem } from '@neuralangular/angular-ui';

<n-mega-menu [model]="megaItems" orientation="horizontal">
  <strong nMegaMenuStart>Neural</strong>
  <n-button nMegaMenuEnd variant="primary" size="sm">Deploy</n-button>
</n-mega-menu>`,
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-z-overlay'],
    classes: ['.n-mega-menu', '.n-mega-menu--vertical', '.n-mega-menu__panel', '.n-mega-menu__grid'],
    dos: ['Use MegaMenu when top-level navigation categories hold 2–4 distinct columns of grouped links.'],
    donts: ['Use NMenubar instead for simple single-column dropdowns.'],
    a11yUseCases: ['Expose role="menubar", aria-haspopup="menu", and aria-expanded on root triggers', 'Close active mega panel cleanly via Escape'],
    keyboard: [
      { key: 'ArrowLeft / ArrowRight', action: 'Moves across the categories. An open panel follows the focus.' },
      { key: 'Enter / Space', action: 'Opens or toggles the focused root category panel.' },
      { key: 'Escape', action: 'Closes the open mega dropdown panel.' },
    ],
    ariaNotes: 'Uses animated n-pop-in panel transitions that respect prefers-reduced-motion: reduce.',
  },
  {
    slug: 'menu',
    name: 'Menu',
    symbol: 'NMenu',
    selector: 'n-menu',
    category: 'Menu',
    summary: 'Versatile vertical grouped navigation menu supporting both inline layout and animated CDK popup mode (#menu.toggle($event)).',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/menu-menu--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Inline Grouped', id: 'menu-menu--basic' },
      { label: 'Popup Mode', id: 'menu-menu--popup' },
    ],
    sourceDir: 'packages/ui/src/menu',
    usageCode: `import { NMenu, NButton, type NMenuItem } from '@neuralangular/angular-ui';

<!-- Inline menu -->
<n-menu [model]="items" />

<!-- Popup menu -->
<n-button (click)="menu.toggle($event)">Actions</n-button>
<n-menu #menu [popup]="true" [model]="items" (itemSelect)="onSelect($event)" />`,
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-border-1', '--n-color-primary-alpha-10', '--n-color-danger'],
    classes: ['.n-menu', '.n-menu--popup', '.n-menu__item', '.n-menu__item--active', '.n-menu__item--danger'],
    dos: ['Use [popup]="true" for overflow action menus triggered from buttons or table rows.'],
    donts: ['Use NTieredMenu when you need multi-level nested flyout submenus.'],
    a11yUseCases: ['Render semantic role="menu", role="group", role="separator", and role="menuitem"', 'Dismiss popup mode cleanly via Escape or outside click'],
    keyboard: [
      { key: 'ArrowDown / ArrowUp / Home / End', action: 'Moves through the items. A letter jumps to the next item that starts with it.' },
      { key: 'Enter / Space', action: 'Activates the focused item.' },
      { key: 'Escape', action: 'Closes popup menu with animated exit.' },
    ],
    ariaNotes: 'The button that opens the popup gets aria-haspopup and aria-expanded. The active item has aria-current. All the menus share NMenuItem.',
  },
  {
    slug: 'menubar',
    name: 'Menubar',
    symbol: 'NMenubar',
    selector: 'n-menubar',
    category: 'Menu',
    summary: 'Horizontal application navigation bar with dropdown submenus, badges, shortcuts, and [nMenubarStart] / [nMenubarEnd] slots.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/menu-menubar--docs'),
    liveHeight: 320,
    liveStories: [
      { label: 'Application Bar', id: 'menu-menubar--basic' },
    ],
    sourceDir: 'packages/ui/src/menubar',
    usageCode: `import { NMenubar, NButton, type NMenuItem } from '@neuralangular/angular-ui';

<n-menubar [model]="items">
  <strong nMenubarStart>Neural</strong>
  <n-button nMenubarEnd variant="primary" size="sm">Publish</n-button>
</n-menubar>`,
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-border-1', '--n-z-overlay'],
    classes: ['.n-menubar', '.n-menubar__trigger', '.n-menubar__dropdown', '.n-menubar__subitem'],
    dos: ['Use NMenubar for top-level desktop application bars with 3–6 primary categories and a right-aligned CTA.'],
    donts: ['Use NSidebar instead when an application has deep multi-section navigation hierarchies.'],
    a11yUseCases: ['Expose role="menubar", role="menu", and aria-expanded on dropdown triggers', 'Close open dropdowns via Escape'],
    keyboard: [
      { key: 'ArrowLeft / ArrowRight', action: 'Moves across the bar. An open dropdown follows the focus.' },
      { key: 'Enter / Space', action: 'Toggles the focused top-level dropdown or activates a direct link.' },
      { key: 'Escape', action: 'Closes any open dropdown menu.' },
    ],
    ariaNotes: '100% SSR-safe navigation bar with zero direct browser global dependencies.',
  },
  {
    slug: 'navbar',
    name: 'Navbar',
    symbol: 'NNavbar',
    selector: 'n-navbar',
    category: 'Menu',
    summary: 'Main navigation at the top of a site or app. It finds the link of the current URL, slides its indicator to it, and becomes a menu in a narrow space.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/menu-navbar--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Line', id: 'menu-navbar--basic' },
      { label: 'Pill', id: 'menu-navbar--pill' },
      { label: 'Narrow', id: 'menu-navbar--narrow' },
      { label: 'Buttons', id: 'menu-navbar--buttons' },
    ],
    sourceDir: 'packages/ui/src/navbar',
    usageCode: `import { RouterLink } from '@angular/router';
import { NButton, NNavbar, NNavbarItem } from '@neuralangular/angular-ui';

<n-navbar sticky>
  <a nNavbarBrand routerLink="/">Neural</a>
  <a n-navbar-item routerLink="/">Home</a>
  <a n-navbar-item routerLink="/docs">Docs</a>
  <a n-navbar-item routerLink="/blog" badge="New">Blog</a>
  <div nNavbarEnd><n-button size="sm">Sign in</n-button></div>
</n-navbar>`,
    tokens: ['--n-navbar-height', '--n-toolbar-bg', '--n-gradient-primary-secondary', '--n-transition-spatial-default'],
    classes: ['.n-navbar', '.n-navbar__indicator', '.n-navbar__panel', '.n-navbar-item', '.n-navbar-item--active'],
    dos: ['Put n-navbar-item on links with routerLink. The navbar finds the current one, so routerLinkActive is not needed.'],
    donts: ['Do not use it for commands with submenus. Use NMenubar, and NSidebar for many sections.'],
    a11yUseCases: ['Expose a navigation landmark with aria-current on the current link', 'Keep the links of a closed menu out of the tab order'],
    keyboard: [
      { key: 'Tab', action: 'Moves through the links and the actions.' },
      { key: 'Enter', action: 'Opens the focused link.' },
      { key: 'Escape', action: 'Closes the menu of a narrow bar and returns the focus to its button.' },
    ],
    ariaNotes: 'The current link has aria-current="page", or "true" when the page is below it. The server marks it too.',
  },
  {
    slug: 'app-bar',
    name: 'AppBar',
    symbol: 'NAppBar',
    selector: 'n-app-bar',
    category: 'Menu',
    summary: 'Top bar of a mobile screen with a title, a back button, and actions. It stays on one row and leaves room for the status bar.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/menu-app-bar--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Back and Actions', id: 'menu-app-bar--basic' },
      { label: 'Subtitle', id: 'menu-app-bar--subtitle' },
      { label: 'Centered Title', id: 'menu-app-bar--centered' },
      { label: 'Sticky', id: 'menu-app-bar--sticky' },
    ],
    sourceDir: 'packages/ui/src/app-bar',
    usageCode: `import { NAppBar, NButton, NIcon } from '@neuralangular/angular-ui';

<n-app-bar title="Deployments" subtitle="3 running" showBack (back)="goBack()">
  <div nAppBarEnd>
    <n-button variant="ghost" iconOnly ariaLabel="Search">
      <n-icon name="search" />
    </n-button>
  </div>
</n-app-bar>`,
    tokens: ['--n-app-bar-height', '--n-safe-top', '--n-surface-1', '--n-border-1'],
    classes: ['.n-app-bar', '.n-app-bar--bordered', '.n-app-bar__title', '.n-app-bar__subtitle', '.n-app-bar__back'],
    dos: ['Keep one or two actions in the bar and move the rest to a menu or a bottom sheet.'],
    donts: ['Do not use it for desktop action rows. Use NToolbar, which can wrap.'],
    a11yUseCases: ['Expose the screen title as a heading', 'Give the back button an accessible name'],
    keyboard: [
      { key: 'Tab', action: 'Moves through the back button and the actions.' },
    ],
    ariaNotes: 'The title is a level 1 heading. Change headingLevel when the page already has one.',
  },
  {
    slug: 'bottom-nav',
    name: 'BottomNav',
    symbol: 'NBottomNav',
    selector: 'n-bottom-nav',
    category: 'Menu',
    summary: 'Bottom bar of a mobile app to move between its three to five main screens, with icons, labels, and badges.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/menu-bottom-nav--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Buttons and Badge', id: 'menu-bottom-nav--basic' },
      { label: 'Badges', id: 'menu-bottom-nav--badges' },
      { label: 'Links', id: 'menu-bottom-nav--links' },
    ],
    sourceDir: 'packages/ui/src/bottom-nav',
    usageCode: `import { NBottomNav, NBottomNavItem } from '@neuralangular/angular-ui';

<n-bottom-nav>
  <n-bottom-nav-item icon="home" label="Home" [active]="true" />
  <n-bottom-nav-item icon="message-square" label="Chat" [badge]="3" badgeLabel="3 unread messages" />
  <n-bottom-nav-item icon="user" label="Profile" />
</n-bottom-nav>`,
    tokens: ['--n-bottom-nav-height', '--n-safe-bottom', '--n-color-primary-bright', '--n-surface-1'],
    classes: ['.n-bottom-nav', '.n-bottom-nav--fixed', '.n-bottom-nav-item', '.n-bottom-nav-item--active'],
    dos: ['Show the three to five main screens, always in the same order.'],
    donts: ['Do not put actions such as "Save" in it, and do not use it on wide screens. Use NSidebar there.'],
    a11yUseCases: ['Expose a navigation landmark with aria-current="page" on the active item'],
    keyboard: [
      { key: 'Tab', action: 'Moves through the items.' },
      { key: 'Enter', action: 'Opens the focused item.' },
    ],
    ariaNotes: 'Each item is a link with href, or a button without it. badgeLabel says what the number or the dot means.',
  },
  {
    slug: 'sidebar',
    name: 'Sidebar',
    symbol: 'NSidebar',
    selector: 'n-sidebar',
    category: 'Menu',
    summary: 'Structured vertical navigation rail with [nSidebarBrand], [nSidebarFooter], grouped <n-sidebar-section>, badges, and collapsed rail mode.',
    heroTone: 'violet',
    storybookPath: sb('/docs/menu-sidebar--docs'),
    liveHeight: 400,
    liveStories: [
      { label: 'App Shell Sidebar', id: 'menu-sidebar--basic' },
      { label: 'Collapsed', id: 'menu-sidebar--collapsed' },
    ],
    sourceDir: 'packages/ui/src/sidebar',
    usageCode: `import { NSidebar, NSidebarSection, NSidebarItem } from '@neuralangular/angular-ui';

<n-sidebar size="md">
  <div nSidebarBrand><strong>Neural Console</strong></div>
  <n-sidebar-section label="Core">
    <n-sidebar-item icon="home" label="Overview" [active]="true" />
    <n-sidebar-item icon="link" label="SSR Routes" badge="14" />
  </n-sidebar-section>
</n-sidebar>`,
    tokens: ['--n-bg-base', '--n-sidebar-border', '--n-sidebar-width-md', '--n-gradient-primary-secondary'],
    classes: ['.n-sidebar', '.n-sidebar--floating', '.n-sidebar--collapsed', '.n-sidebar-item--active'],
    dos: ['Organize persistent dashboard navigation into 2–4 concise NSidebarSection groups.'],
    donts: ['Use NDrawerComponent instead for temporary mobile or overlay navigation sheets.'],
    a11yUseCases: ['Expose <nav aria-label="Main navigation"> and aria-current="page" on active items'],
    keyboard: [
      { key: 'Tab', action: 'Traverses sidebar links and buttons sequentially.' },
      { key: 'Enter', action: 'Navigates to or activates the focused sidebar item.' },
    ],
    ariaNotes: 'In the collapsed rail the labels become tooltips, and screen readers still read them. Below 860px the sidebar takes the whole row.',
  },
  {
    slug: 'tiered-menu',
    name: 'TieredMenu',
    symbol: 'NTieredMenu',
    selector: 'n-tiered-menu',
    category: 'Menu',
    summary: 'Recursive multi-level flyout menu supporting arbitrarily nested submenus inline or as an animated CDK popup (#tm.toggle($event)).',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/menu-tiered-menu--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Nested Flyouts', id: 'menu-tiered-menu--basic' },
      { label: 'Popup Mode', id: 'menu-tiered-menu--popup' },
    ],
    sourceDir: 'packages/ui/src/tiered-menu',
    usageCode: `import { NButton, NTieredMenu, type NMenuItem } from '@neuralangular/angular-ui';

<!-- Inline nested flyouts -->
<n-tiered-menu [model]="tieredItems" />

<!-- Popup tiered menu -->
<n-button (click)="tm.toggle($event)">Regions</n-button>
<n-tiered-menu #tm [popup]="true" [model]="tieredItems" />`,
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-z-overlay'],
    classes: ['.n-tiered-menu', '.n-tiered-menu--popup', '.n-tiered-menu__flyout', '.n-tiered-menu__item--open'],
    dos: ['Use NTieredMenu when hierarchical actions exceed 1 level of nesting without needing full-width MegaMenu grids.'],
    donts: ['Avoid nesting deeper than 3 levels to keep pointer hover ergonomics comfortable.'],
    a11yUseCases: ['Expose aria-haspopup="menu" and aria-expanded on every parent node', 'Dismiss popup mode cleanly with Escape or outside click'],
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', action: 'Opens and closes a submenu.' },
      { key: 'Enter / Space', action: 'Opens nested flyout submenus or executes leaf commands.' },
      { key: 'Escape', action: 'Closes the popup tiered menu.' },
    ],
    ariaNotes: 'Uses recursive Angular NgTemplateOutlet rendering and SSR-guarded CDK Overlay attachment.',
  },
  {
    slug: 'animate-on-scroll',
    name: 'AnimateOnScroll',
    symbol: 'NAnimateOnScrollDirective',
    selector: '[nAnimateOnScroll]',
    category: 'Misc',
    summary: 'SSR-safe, off-main-thread IntersectionObserver directive composing GPU-accelerated enter/leave motion keyframes, custom [scrollRoot] containers, and real-time intersectionRatio telemetry.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/misc-animate-on-scroll--docs'),
    liveHeight: 500,
    liveStories: [
      { label: 'Hero Reveal', id: 'misc-animate-on-scroll--hero-reveal' },
      { label: 'Enter & Leave', id: 'misc-animate-on-scroll--enter-and-leave' },
      { label: 'Staggered Avatars', id: 'misc-animate-on-scroll--staggered-avatars' },
      { label: 'Telemetry Metrics', id: 'misc-animate-on-scroll--telemetry-metrics' },
      { label: 'Motion Physics Lab', id: 'misc-animate-on-scroll--motion-physics' },
    ],
    sourceDir: 'packages/ui/src/animate-on-scroll',
    scientificSpec: {
      heading: 'Scientific execution model & motion physics',
      summary:
        'NAnimateOnScrollDirective replaces scroll-event listeners (which block the main thread and trigger forced synchronous layout) with asynchronous IntersectionObserver callbacks scoped to either the document viewport or an explicit [scrollRoot] container.',
      metrics: [
        {
          label: 'Compositing Layer',
          value: 'GPU Only',
          note: 'transform3d + opacity · 0 layout reflow',
        },
        {
          label: 'Observation Thread',
          value: 'Async IO',
          note: 'Zero scroll listeners on main thread',
        },
        {
          label: 'SSR Hydration',
          value: 'afterNextRender',
          note: 'Deterministic server/client DOM parity',
        },
        {
          label: 'WCAG 2.3.3',
          value: 'Auto Bypass',
          note: 'Immediate reveal on reduced-motion',
        },
      ],
      invariants: [
        {
          title: 'Intersection Geometry Threshold',
          formula: 'r = Area(Element ∩ RootBox(rootMargin)) / Area(Element) >= threshold',
          detail:
            'Entry fires only when the visible intersection ratio meets or exceeds threshold (default 0.15) after applying rootMargin inset/outset. Measured 2-decimal ratios are emitted via (intersectionRatio) for telemetry or lazy hydration.',
        },
        {
          title: 'Deterministic Enter / Leave State Machine',
          formula: 'idle(opacity: 0) → entered(enterClass) ↔ left(leaveClass | opacity: 0)',
          detail:
            'An internal hasEntered guard prevents leaveClass from running during initial above-the-fold mount. When once="true", observer.disconnect() frees native browser handles immediately after first reveal.',
        },
        {
          title: 'Reduced-Motion & SSR Safety',
          formula: 'isPlatformBrowser(id) && !matchMedia("(prefers-reduced-motion: reduce)")',
          detail:
            'Server rendering emits clean static markup with zero browser global access. In the browser, reduced-motion users receive immediate opacity: 1 visibility with 0.01ms transition clamp.',
        },
      ],
      presetMatrix: {
        title: 'Scroll animation preset matrix',
        columns: ['Utility class', 'Keyframe physics', 'Compositor cost', 'Recommended pattern'],
        rows: [
          ['.n-anim-slide-up / -down', 'translate3d(0, ±22px, 0) → 0 + opacity', 'GPU transform + opacity', 'Editorial sections, pricing & tier cards'],
          ['.n-anim-slide-left / -right', 'translate3d(±32px, 0, 0) → 0 + opacity', 'GPU transform + opacity', 'Bidirectional Enter & Leave grids'],
          ['.n-anim-zoom-in / -out', 'scale3d(0.86) ↔ scale3d(1) + opacity', 'GPU transform + opacity', 'Staggered avatar & feature spotlights'],
          ['.n-anim-flip-up', 'perspective(900px) rotateX(16deg) → 0deg', 'GPU 3D layer', 'KPI telemetry & gradient metric cards'],
          ['.n-anim-blur-in', 'blur(8px) translate3d(0, 14px, 0) → sharp', 'GPU filter layer', 'Hero headlines & focal announcements'],
          ['.n-anim-fade-in / -out', 'opacity 0 ↔ 1', 'Lowest GPU cost', 'Subtle disclosures & exit transitions'],
        ],
      },
    },
    usageCode: `import { NAnimateOnScrollDirective } from '@neuralangular/angular-ui';

<!-- Ensure @neuralangular/angular-ui/styles (or styles/motion) is loaded -->
<section
  nAnimateOnScroll
  enterClass="n-anim-blur-in n-duration-700"
  [threshold]="0.25"
  [once]="true"
>
  <h2>Deterministic Angular SSR at Edge Scale.</h2>
</section>`,
    examples: [
      {
        id: 'example-enter-leave',
        title: 'Enter & Leave directional vectors',
        description:
          'Set [once]="false" with enterClass and leaveClass to smoothly animate elements in from opposing vectors as the user scrolls down, and fade/scale them out on scroll exit.',
        code: `<div class="grid">
  <article
    nAnimateOnScroll
    enterClass="n-anim-slide-right n-duration-700"
    leaveClass="n-anim-fade-out"
    [threshold]="0.2"
    [once]="false"
  >
    Single Edge Node
  </article>

  <article
    nAnimateOnScroll
    enterClass="n-anim-slide-left n-duration-700"
    leaveClass="n-anim-fade-out"
    [threshold]="0.2"
    [once]="false"
  >
    Regional Mesh
  </article>

  <article
    nAnimateOnScroll
    enterClass="n-anim-slide-up n-duration-700 n-delay-150"
    leaveClass="n-anim-scale-out"
    [threshold]="0.2"
    [once]="false"
  >
    Sovereign Enterprise
  </article>
</div>`,
      },
      {
        id: 'example-stagger-avatars',
        title: 'Staggered zoom-in with delay cascade',
        description:
          'Combine .n-anim-zoom-in with .n-delay-100 / 200 / 300 and .n-duration-700 to create rhythmic multi-card reveals.',
        code: `<article nAnimateOnScroll enterClass="n-anim-zoom-in n-duration-700 n-delay-100" leaveClass="n-anim-zoom-out" [once]="false">
  <n-avatar name="Elena Vance" variant="blue-violet" size="lg" status="online" />
  <strong>Dr. Elena Vance</strong>
</article>

<article nAnimateOnScroll enterClass="n-anim-zoom-in n-duration-700 n-delay-200" leaveClass="n-anim-zoom-out" [once]="false">
  <n-avatar name="Kenji Sato" variant="violet-pink" size="lg" status="online" />
  <strong>Dr. Kenji Sato</strong>
</article>

<article nAnimateOnScroll enterClass="n-anim-zoom-in n-duration-700 n-delay-300" leaveClass="n-anim-zoom-out" [once]="false">
  <n-avatar name="Amara Okafor" variant="gemini" size="lg" status="online" />
  <strong>Dr. Amara Okafor</strong>
</article>`,
      },
      {
        id: 'example-scroll-root',
        title: 'Scoped scroll container & telemetry callbacks',
        description:
          'Pass a template reference [scrollRoot]="stage", CSS selector, or "@closest-scroll" to observe intersections inside an internal dashboard panel and capture exact intersectionRatio readings.',
        code: `<div #stage class="telemetry-scroll-pane">
  <article
    nAnimateOnScroll
    [scrollRoot]="stage"
    enterClass="n-anim-flip-up n-duration-700"
    leaveClass="n-anim-fade-out"
    [once]="false"
    (entered)="onReveal()"
    (left)="onExit()"
    (intersectionRatio)="lastRatio.set($event)"
  >
    <strong>Bandwidth: 14.2 GB/s</strong>
  </article>
</div>`,
      },
    ],
    tokens: ['--n-ease-decelerate', '--n-ease-spring', '--n-duration-slow', '--n-anim-duration', '--n-anim-delay'],
    classes: [
      '.n-anim-slide-up',
      '.n-anim-slide-left',
      '.n-anim-slide-right',
      '.n-anim-zoom-in',
      '.n-anim-zoom-out',
      '.n-anim-flip-up',
      '.n-anim-blur-in',
      '.n-anim-fade-out',
      '.n-duration-700',
      '.n-delay-100',
      '.n-delay-200',
      '.n-delay-300',
    ],
    dos: [
      'Compose GPU-composited .n-anim-* presets with .n-delay-* and .n-duration-* modifiers to maintain 60/120fps frame pacing.',
      'Use [scrollRoot] or "@closest-scroll" whenever animating items inside split-view panels, drawers, or overflow containers.',
      'Keep [once]="true" on long editorial pages so readers do not experience distracting re-animations while scanning.',
    ],
    donts: [
      'Avoid hiding critical above-the-fold LCP hero headlines behind high thresholds (> 0.5).',
      'Never animate layout-triggering CSS properties (top, height, margin) inside custom enterClass keyframes.',
    ],
    useCases: [
      {
        id: 'uc-aos-editorial',
        domain: 'Editorial & Product Landing',
        title: 'Progressive section reveals without harming LCP',
        context:
          'Long-form technical architecture pages or product showcases need below-the-fold visual cadence while keeping first-paint metrics fast.',
        recommendedPattern:
          'Apply [nAnimateOnScroll] with enterClass="n-anim-slide-up n-duration-700" and [once]="true" strictly to below-the-fold sections.',
        whyItWorks:
          'IntersectionObserver runs off the main thread and disconnects immediately after reveal, eliminating scroll-listener jank and keeping memory overhead near zero.',
        antiPattern:
          'Wrapping the above-the-fold H1 hero in [initialHidden]="true" delays Largest Contentful Paint (LCP) until client hydration completes.',
        snippet: `<section nAnimateOnScroll enterClass="n-anim-slide-up n-duration-700" [threshold]="0.15" [once]="true">
  <h2>Edge Cache Telemetry</h2>
</section>`,
      },
      {
        id: 'uc-aos-dashboard-pane',
        domain: 'Data Operations',
        title: 'Bidirectional telemetry cards inside split-view scroll containers',
        context:
          'Dashboard sidebars and split inspectors scroll independently of window.scrollY; default viewport observation fails to clip against inner panes.',
        recommendedPattern:
          'Pass [scrollRoot]="stage" (or scrollRoot="@closest-scroll") with [once]="false", paired enterClass/leaveClass, and (intersectionRatio) telemetry.',
        whyItWorks:
          'Scoping the root bounding box to the inner scroll pane guarantees exact enter/exit transitions and exposes real-time visibility ratios for lazy chart hydration.',
        antiPattern:
          'Leaving scrollRoot unset inside an overflow-y: auto panel causes off-screen cards to fire prematurely when they align with the outer browser window.',
      },
    ],
    doDontPairs: [
      {
        doTitle: 'Compose GPU-only transform & opacity presets',
        doDetail: 'Use .n-anim-slide-up, .n-anim-zoom-in, .n-anim-flip-up, or .n-anim-blur-in paired with .n-delay-* stagger classes.',
        dontTitle: 'Animate layout-triggering geometry properties',
        dontDetail: 'Animating margin-top, height, or top forces synchronous reflow on every frame and drops below 60fps on mobile devices.',
        codeGood: 'enterClass="n-anim-zoom-in n-duration-700 n-delay-150"',
        codeBad: 'enterClass="animate-height-expand animate-margin-top"',
      },
    ],
    a11yUseCases: [
      'Automatically reveal elements with opacity: 1 and clamped 0.01ms animations under prefers-reduced-motion: reduce (WCAG 2.3.3)',
      'Maintain logical DOM & Tab order regardless of directional slide transforms',
    ],
    keyboard: [{ key: '—', action: 'Passive viewport observer; preserves native keyboard focus and scroll landmarks.' }],
    ariaNotes: 'Zero browser global access during SSR; IntersectionObserver initializes strictly inside afterNextRender and disconnects cleanly on destroy.',
  },
  {
    slug: 'auto-focus',
    name: 'AutoFocus',
    symbol: 'NAutoFocusDirective',
    selector: '[nAutoFocus]',
    category: 'Misc',
    summary: 'SSR-safe directive that focuses an input or interactive element cleanly after hydration using afterNextRender.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/misc-autofocus--docs'),
    liveHeight: 280,
    liveStories: [{ label: 'Auto-Focused Input', id: 'misc-autofocus--basic' }],
    sourceDir: 'packages/ui/src/auto-focus',
    usageCode: `import { NAutoFocusDirective } from '@neuralangular/angular-ui';

<input nAutoFocus [selectOnFocus]="true" placeholder="Ready to type..." />`,
    tokens: ['--n-color-primary-bright', '--n-border-2'],
    classes: ['.n-input', ':focus-visible'],
    dos: ['Use inside newly opened dialogs, search palettes, or inline editors where typing is the immediate action.'],
    donts: ['Do not place multiple [nAutoFocus] directives on the same view or hijack focus mid-page on initial load.'],
    a11yUseCases: ['Prevent hydration mismatches by deferring native focus() strictly to browser afterNextRender'],
    keyboard: [{ key: 'Tab', action: 'Continues naturally from the auto-focused field.' }],
    ariaNotes: 'Automatically targets the first nested focusable control if applied to a wrapper component.',
  },
  {
    slug: 'avatar',
    name: 'Avatar',
    symbol: 'NAvatar',
    selector: 'n-avatar',
    category: 'Misc',
    summary: 'User and workspace identity badge supporting images, initials, icons, status indicators, and stacked <n-avatar-group> collections.',
    heroTone: 'violet',
    storybookPath: sb('/docs/components-avatar--docs'),
    liveHeight: 320,
    liveStories: [
      { label: 'Sizes & Variants', id: 'components-avatar--sizes-and-variants' },
      { label: 'With Status', id: 'components-avatar--with-status' },
      { label: 'Stacked Group', id: 'components-avatar--stacked-group' },
      { label: 'Group With Limit', id: 'components-avatar--group-with-limit' },
    ],
    sourceDir: 'packages/ui/src/avatar',
    usageCode: `import { NAvatar, NAvatarGroup } from '@neuralangular/angular-ui';

<n-avatar name="Ana Ruiz" size="md" status="online" />

<n-avatar-group>
  <n-avatar name="Ana Ruiz" variant="blue-violet" />
  <n-avatar name="Mei Sato" variant="violet-pink" />
  <n-avatar name="Kai Lund" variant="gemini" />
</n-avatar-group>`,
    tokens: ['--n-surface-2', '--n-color-primary', '--n-color-success', '--n-radius-full'],
    classes: ['.n-avatar', '.n-avatar__status', '.n-avatar-group'],
    dos: ['Always supply meaningful alt text or initials so avatars remain informative when images fail to load.'],
    donts: ['Avoid cramming more than 2–3 characters into initials.'],
    a11yUseCases: ['Render descriptive alt text for portraits and aria-label for initials-only avatars'],
    keyboard: [{ key: '—', action: 'Decorative or identity display element unless wrapped in a button.' }],
    ariaNotes: 'The accessible name includes the status. When the image cannot load, the initials appear.',
  },
  {
    slug: 'badge',
    name: 'Badge',
    symbol: 'NBadge',
    selector: 'n-badge',
    category: 'Misc',
    summary: 'Compact semantic status pills and notification counters for versions, health checks, and inline metadata.',
    heroTone: 'emerald',
    storybookPath: sb('/docs/components-badge--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Variants', id: 'components-badge--variants' },
      { label: 'With Dot', id: 'components-badge--with-dot' },
      { label: 'Notification Badges', id: 'components-badge--notification-badges' },
      { label: 'Limited Count', id: 'components-badge--limited-count' },
    ],
    sourceDir: 'packages/ui/src/badge',
    usageCode: `import { NBadge } from '@neuralangular/angular-ui';

<n-badge variant="success">Verified</n-badge>
<n-badge variant="warning">Strict</n-badge>
<n-badge variant="danger">Blocked</n-badge>`,
    tokens: ['--n-color-success', '--n-color-warning', '--n-color-danger', '--n-radius-full'],
    classes: ['.n-badge', '.n-badge--success', '.n-badge--warning', '.n-badge--danger'],
    dos: ['Use concise 1–2 word status text alongside meaningful semantic color.'],
    donts: ['Never rely on color alone without clear status text.'],
    a11yUseCases: ['Ensure sufficient text contrast on tinted semantic surfaces'],
    keyboard: [{ key: '—', action: 'Non-interactive status indicator.' }],
    ariaNotes: 'Screen readers read the text. For nBadge, nBadgeLabel says what the number or the dot means.',
  },
  {
    slug: 'bind',
    name: 'Bind',
    symbol: 'NBindDirective',
    selector: '[nBind]',
    category: 'Misc',
    summary: 'Adds attributes, classes, styles, and event listeners from one object, and takes them back when the object changes.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/misc-bind--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Dynamic Binding', id: 'misc-bind--basic' },
      { label: 'Event Listeners', id: 'misc-bind--listeners' },
    ],
    sourceDir: 'packages/ui/src/bind',
    usageCode: `import { NBindDirective, type NBindValue } from '@neuralangular/angular-ui';

readonly attrs: NBindValue = {
  'data-region': 'eu-west-1',
  'aria-busy': false,
  class: ['card', { 'n-hover-lift': true }],
  style: { borderColor: 'var(--n-color-primary-bright)', '--card-gap': '12px' },
  onClick: () => this.inspect(),
};

<div [nBind]="attrs">Bound host element</div>`,
    tokens: ['--n-border-2', '--n-surface-1'],
    classes: ['(dynamic user-supplied classes)'],
    dos: ['Use when forwarding dynamic pass-through attributes, telemetry data-* flags, or headless hook bindings onto host elements.'],
    donts: ['Do not use it for one fixed attribute. An Angular binding is shorter.', 'Do not pass an object that a user or a server can write freely.'],
    a11yUseCases: ['Write ARIA states as "true" or "false", and remove them when the object no longer has them'],
    keyboard: [{ key: '—', action: 'Listens to keyboard events with keys such as onKeydown.' }],
    ariaNotes: 'Text cannot run code: inline handlers, srcdoc, and javascript: URLs are ignored.',
  },
  {
    slug: 'block-ui',
    name: 'BlockUI',
    symbol: 'NBlockUI',
    selector: 'n-block-ui',
    category: 'Misc',
    summary: 'Frosted loading overlay that blocks pointer and keyboard interaction on a target panel or full viewport while async work completes.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/misc-blockui--docs'),
    liveHeight: 340,
    liveStories: [{ label: 'Blocked Panel', id: 'misc-blockui--basic' }],
    sourceDir: 'packages/ui/src/block-ui',
    usageCode: `import { NBlockUI, NCard } from '@neuralangular/angular-ui';

<n-block-ui [blocked]="isDeploying()" label="Verifying 14 canary checks…">
  <n-card>
    <p>Release manifest controls are inert while blocked.</p>
  </n-card>
</n-block-ui>`,
    tokens: ['--n-overlay-backdrop-bg', '--n-overlay-panel-border', '--n-z-modal'],
    classes: ['.n-block-ui', '.n-block-ui__content--blocked', '.n-block-ui__mask', '.n-block-ui__mask--fullscreen'],
    dos: ['Keep local blocking scoped to the mutating panel so users can still inspect other regions of the dashboard.'],
    donts: ['Avoid full-screen blocking for background refreshes that do not prevent navigation.'],
    a11yUseCases: ['Apply aria-busy="true" and native inert on blocked content so focus cannot enter disabled fields'],
    keyboard: [{ key: 'Tab', action: 'Skips all controls inside blocked content via the HTML inert attribute.' }],
    ariaNotes: 'The mask is a status region that says the label, or “Loading”. When the block ends, focus returns to the control that had it.',
  },
  {
    slug: 'chip',
    name: 'Chip',
    symbol: 'NChip',
    selector: 'n-chip',
    category: 'Misc',
    summary: 'Compact interactive filters and removable entity chips with active gradient border treatment.',
    heroTone: 'cyan',
    storybookPath: sb('/docs/components-chip--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Filter Chips', id: 'components-chip--filter-chips' },
      { label: 'Tag Variants', id: 'components-chip--tag-variants' },
      { label: 'Removable', id: 'components-chip--removable' },
    ],
    sourceDir: 'packages/ui/src/chip',
    usageCode: `import { NChip } from '@neuralangular/angular-ui';

<n-chip [selected]="true">angular-ssr</n-chip>
<n-chip mode="tag" [removable]="true">Accept-Language</n-chip>`,
    tokens: ['--n-gradient-border', '--n-surface-2', '--n-radius-full'],
    classes: ['.n-chip', '.n-chip--selected', '.n-chip__remove'],
    dos: ['Use chips for scannable facet filters and active query tokens.'],
    donts: ['Avoid replacing primary submit buttons with chips.'],
    a11yUseCases: ['Toggle selected state via keyboard', 'Remove tags with an explicitly labeled dismiss control'],
    keyboard: [{ key: 'Enter / Space', action: 'Toggles filter selection or activates remove control.' }, { key: 'Delete / Backspace', action: 'Removes a removable filter chip.' }],
    ariaNotes: 'Filter chips are buttons with aria-pressed. Each remove button is named after its chip.',
  },
  {
    slug: 'class-names',
    name: 'ClassNames',
    symbol: 'NClassNamesDirective',
    selector: '[nClassNames]',
    category: 'Misc',
    summary: 'Conditional CSS class composer directive accepting strings, nested arrays, and boolean record maps cleanly via Renderer2.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/misc-classnames--docs'),
    liveHeight: 300,
    liveStories: [{ label: 'Conditional Classes', id: 'misc-classnames--basic' }],
    sourceDir: 'packages/ui/src/class-names',
    usageCode: `import { NClassNamesDirective } from '@neuralangular/angular-ui';

<div
  [nClassNames]="[
    'n-card-surface',
    { 'n-hover-lift': interactive(), 'n-anim-pulse-subtle': live() },
    extraClasses()
  ]"
>
  Composed utility surface
</div>`,
    tokens: ['--n-border-2', '--n-color-primary-bright'],
    classes: ['.n-hover-lift', '.n-anim-pulse-subtle', '(any custom utility class)'],
    dos: ['Use when combining static classes, conditional object maps, and consumer-provided class arrays cleanly in one binding.'],
    donts: ['Avoid mutating the same class object in place—pass a fresh expression or signal value so change detection diffs cleanly.'],
    a11yUseCases: ['Keep the classes that the template already has, also when a condition turns the same class off'],
    keyboard: [{ key: '—', action: 'Pure styling utility directive.' }],
    ariaNotes: 'Fully SSR-safe via Angular Renderer2 class diffing.',
  },
  {
    slug: 'fluid',
    name: 'Fluid',
    symbol: 'NFluid',
    selector: 'n-fluid',
    category: 'Misc',
    summary: 'Layout wrapper that stretches nested form inputs, selects, buttons, and controls to 100% container width.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/misc-fluid--docs'),
    liveHeight: 320,
    liveStories: [{ label: 'Full-Width Form Controls', id: 'misc-fluid--basic' }],
    sourceDir: 'packages/ui/src/fluid',
    usageCode: `import { NFluid, NInput, NButton } from '@neuralangular/angular-ui';

<n-fluid>
  <n-input label="API Key" placeholder="na_live_..." />
  <n-button variant="primary">Save Configuration</n-button>
</n-fluid>`,
    tokens: ['--n-space-3'],
    classes: ['.n-fluid', '.n-fluid--active'],
    dos: ['Wrap narrow sidebar forms, dialogs, and mobile drawers in <n-fluid> instead of adding width:100% to every field.'],
    donts: ['Avoid wrapping horizontal toolbars where inline compact button widths are desired.'],
    a11yUseCases: ['Preserves logical DOM order while providing generous full-width touch targets'],
    keyboard: [{ key: 'Tab', action: 'Standard sequential form navigation.' }],
    ariaNotes: 'Pure CSS layout container with zero runtime DOM overhead and full SSR compatibility.',
  },
  {
    slug: 'focus-trap',
    name: 'FocusTrap',
    symbol: 'NFocusTrapDirective',
    selector: '[nFocusTrap]',
    category: 'Misc',
    summary: 'Keyboard focus containment directive keeping Tab / Shift+Tab cycling inside a modal region, drawer, or security prompt.',
    heroTone: 'rose',
    badge: 'New',
    storybookPath: sb('/docs/misc-focus-trap--docs'),
    liveHeight: 340,
    liveStories: [{ label: 'Interactive Trap', id: 'misc-focus-trap--basic' }],
    sourceDir: 'packages/ui/src/focus-trap',
    usageCode: `import { NFocusTrapDirective } from '@neuralangular/angular-ui';

<div [nFocusTrap]="trapped()" [nFocusTrapAutoFocus]="true">
  <input placeholder="First focusable field" />
  <button type="button" (click)="trapped.set(false)">Release Trap</button>
</div>`,
    tokens: ['--n-color-primary-bright', '--n-border-2'],
    classes: [':focus-visible'],
    dos: ['Always provide a clear Escape key handler or visible close button so users are never permanently trapped.'],
    donts: ['Never enable FocusTrap on a container with zero focusable controls.'],
    a11yUseCases: ['Prevent keyboard focus from escaping active dialogs, drawers, or high-risk confirmation workflows'],
    keyboard: [
      { key: 'Tab', action: 'Wraps focus from the last focusable child back to the first.' },
      { key: 'Shift + Tab', action: 'Wraps focus from the first focusable child back to the last.' },
    ],
    ariaNotes: 'When the trap turns off, focus returns to the control that had it. Set nFocusTrapRestore to false to avoid it.',
  },
  {
    slug: 'icon',
    name: 'Icon',
    symbol: 'NIcon',
    selector: 'n-icon',
    category: 'Misc',
    summary: 'SSR-safe SVG icon primitive powered by ng-icons with 74 curated icons, tokenized sizes (xs–xl), strokeWidth, spin animation, and custom SVG registration.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/components-icon--docs'),
    liveHeight: 320,
    liveStories: [
      { label: 'Basic', id: 'components-icon--basic' },
      { label: 'Size Scale', id: 'components-icon--size-scale' },
      { label: 'Stroke Weights', id: 'components-icon--stroke-weights' },
      { label: 'Semantic Colors', id: 'components-icon--semantic-colors' },
      { label: 'Registry Gallery', id: 'components-icon--registry-gallery' },
      { label: 'Playground', id: 'components-icon--playground' },
    ],
    sourceDir: 'packages/ui/src/icon',
    usageCode: `import { NIcon } from '@neuralangular/angular-ui';

<n-icon name="sparkles" size="md" />
<n-icon name="loader-circle" size="sm" [spin]="true" />
<n-icon name="shield" size="lg" [strokeWidth]="1.75" [decorative]="false" label="Verified" />`,
    examples: [
      {
        id: 'provider-extra',
        title: 'Add icons or your own SVG',
        description: 'Add any icon from an ng-icons package, or the code of your own SVG, with the name that you want to use. Browse all 74 built-in glyphs in Foundations → Icons (/foundations/icons).',
        lang: 'typescript',
        code: `import { lucideRocket } from '@ng-icons/lucide';
import { provideNeuralIcons } from '@neuralangular/angular-ui';

const neuralHex =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l9 5v10l-9 5-9-5V7z"/></svg>';

export const appConfig = {
  providers: [
    provideNeuralIcons({
      extra: { rocket: lucideRocket, 'neural-hex': neuralHex },
    }),
  ],
};`,
      },
      {
        id: 'inline-svg',
        title: 'Project a one-off inline SVG',
        description: 'Omit the [name] input to project any custom SVG inside <n-icon> while keeping tokenized sizing, currentColor, spin, and accessibility attributes.',
        lang: 'html',
        code: `<n-icon size="lg" [decorative]="false" label="Custom emblem">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="12" cy="12" r="9" />
  </svg>
</n-icon>`,
      },
    ],
    tokens: [
      '--n-icon-size-xs',
      '--n-icon-size-sm',
      '--n-icon-size-md',
      '--n-icon-size-lg',
      '--n-icon-size-xl',
      '--n-transition-fast',
    ],
    classes: ['.n-icon', '.n-icon--custom'],
    dos: [
      'Register provideNeuralIcons() once in app.config.ts and use the Foundations Icons explorer (/foundations/icons) to copy verified icon names.',
      'Set [decorative]="false" and a clear label whenever an icon conveys meaning without visible adjacent text.',
    ],
    donts: [
      'Do not import entire icon-font CSS bundles when inline SVG glyphs via <n-icon> avoid FOUT and hydration mismatch.',
      'Avoid setting [spin]="true" on non-loading status icons; reserve continuous rotation for active progress indicators.',
    ],
    a11yUseCases: [
      'Decorative icons next to button text automatically emit aria-hidden="true"',
      'Standalone semantic icons emit role="img" with explicit or derived aria-label',
      'Spin animation slows automatically under prefers-reduced-motion: reduce',
    ],
    keyboard: [
      { key: 'Non-interactive', action: 'Icons are non-focusable glyphs (focusable="false"); wrap in <n-button> or <button> for interactive triggers.' },
    ],
    ariaNotes: 'Defaults to decorative=true (aria-hidden="true"). Setting decorative=false applies role="img" and resolves aria-label from label or a humanized icon name.',
  },
  {
    slug: 'button-group',
    name: 'ButtonGroup',
    symbol: 'NButtonGroup',
    selector: 'n-button-group',
    category: 'Actions',
    summary: 'Joins related buttons in one piece. The selected or pressed button changes its corners with a spring.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Connected', id: 'components-expressive--connected-button-group' },
      { label: 'Layouts', id: 'components-expressive--button-group-layouts' },
    ],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NButton, NButtonGroup } from '@neuralangular/angular-ui';

<n-button-group ariaLabel="Calendar view">
  @for (item of views; track item) {
    <n-button variant="secondary" [selected]="view() === item" (click)="view.set(item)">
      {{ item }}
    </n-button>
  }
</n-button-group>`,
    tokens: ['--n-morph-pill', '--n-spring-spatial-fast', '--n-duration-spring-fast', '--n-radius-sm', '--n-radius-md'],
    classes: ['.n-button-group', '.n-button-group--connected', '.n-button-group--vertical', '.n-button-group--full'],
    dos: ['Use the same variant in every button. [selected] gives the active one its own color and shape.', 'Use fullWidth on phones, so that every button has the same width.'],
    donts: ['Do not use it for the value of a form. NSelectButton works with Angular forms.', 'Do not put a destructive action next to unrelated ones.'],
    a11yUseCases: ['The group has role="group" and the name that you give in ariaLabel', 'A selected button has aria-pressed, and a selected link has aria-current'],
    keyboard: [{ key: 'Tab', action: 'Moves to the next button.' }, { key: 'Enter / Space', action: 'Presses the button.' }],
    ariaNotes: 'Applies role="group". Each NButton has its own aria-pressed through [selected].',
  },
  {
    slug: 'floating-toolbar',
    name: 'FloatingToolbar',
    symbol: 'NFloatingToolbar',
    selector: 'n-floating-toolbar',
    category: 'Menu',
    summary: 'Round bar with the actions for the content next to it. It works with the arrow keys, and scrolls when the actions do not fit.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Floating Toolbar', id: 'components-expressive--floating-toolbar' },
    ],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NButton, NFloatingToolbar, NIcon } from '@neuralangular/angular-ui';

<n-floating-toolbar tone="vibrant" [sticky]="true" ariaLabel="Canvas actions">
  <n-button variant="ghost" [iconOnly]="true" [expressive]="true" ariaLabel="Enhance">
    <n-icon name="sparkles" size="sm" />
  </n-button>
  <n-button variant="primary" [expressive]="true">Publish</n-button>
</n-floating-toolbar>`,
    tokens: ['--n-surface-2', '--n-border-2', '--n-elevation-4', '--n-glow-primary-sm', '--n-radius-full'],
    classes: ['.n-floating-toolbar-host', '.n-floating-toolbar-host--vibrant', '.n-floating-toolbar-host--sticky'],
    dos: ['Keep 3 to 5 actions, so that the bar does not cover the content.', 'Give the bar an ariaLabel, and one to each button that only has an icon.'],
    donts: ['Do not use it for the main navigation of the app.'],
    a11yUseCases: ['The bar is one tab stop, so people with a keyboard reach the content sooner', 'An action that is added or enabled later joins the arrow keys'],
    keyboard: [{ key: 'Tab', action: 'Enters the bar at the last used action, and leaves it.' }, { key: 'Arrow keys', action: 'Move between the actions: left and right, or up and down in a vertical bar.' }, { key: 'Home / End', action: 'Go to the first or the last action.' }],
    ariaNotes: 'Applies role="toolbar" and aria-orientation. With a text field, a list or a slider inside, Tab goes through every control.',
  },
  {
    slug: 'morph-loader',
    name: 'MorphLoader',
    symbol: 'NMorphLoader',
    selector: 'n-morph-loader',
    category: 'Misc',
    summary: 'Loading indicator that turns one shape into the next, only with CSS.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 220,
    liveStories: [{ label: 'Morph Loaders', id: 'components-expressive--morph-loaders' }],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NMorphLoader } from '@neuralangular/angular-ui';

<n-morph-loader label="Loading messages" />
<n-morph-loader size="sm" [contained]="false" />`,
    tokens: ['--n-morph-loader-fill', '--n-color-primary', '--n-color-secondary', '--n-color-tertiary', '--n-color-primary-alpha-10', '--n-spring-spatial-default'],
    classes: ['.n-morph-loader--contained', '.n-morph-loader__stage', '.n-morph-loader__shape'],
    dos: ['Give it a label if no text on the page says what is loading.'],
    donts: ['When you know how much is done, use NWavyProgress or NProgress.'],
    a11yUseCases: ['With label, it is a status that screen readers announce. Without it, they skip it', 'With reduced motion, one shape fades instead of turning'],
    keyboard: [{ key: 'Non-interactive', action: 'Status indicator only; does not capture focus.' }],
    ariaNotes: 'Applies role="status" with label, and aria-hidden without it.',
  },
  {
    slug: 'shape',
    name: 'Shape',
    symbol: 'NShape',
    selector: 'n-shape',
    category: 'Misc',
    summary: 'Eight shapes with the colors of the theme, for an icon, initials or decoration.',
    heroTone: 'rose',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Shapes', id: 'components-expressive--shapes-gallery' },
      { label: 'With content', id: 'components-expressive--shape-content' },
    ],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NIcon, NShape } from '@neuralangular/angular-ui';

<n-shape shape="cookie" tone="surface">JO</n-shape>
<n-shape shape="clover" size="xl" label="Neural assistant">
  <n-icon name="sparkles" size="lg" />
</n-shape>`,
    tokens: ['--n-color-primary', '--n-color-secondary', '--n-color-tertiary', '--n-spring-spatial-fast', '--n-duration-spring-fast'],
    classes: ['.n-shape--interactive', '.n-shape__svg', '.n-shape__content'],
    dos: ['Put initials or an icon inside. The text grows with the shape.'],
    donts: ['Do not use flower or starburst in the rows of a table, where they make reading harder.', 'Do not run an action from the shape. Put it inside a button.'],
    a11yUseCases: ['Without label, screen readers only read the content', 'With label, the shape is one image with that name'],
    keyboard: [{ key: 'Non-interactive', action: 'Wrap in a button if used as a clickable trigger.' }],
    ariaNotes: 'Applies role="img" and aria-label when it has a label.',
  },
  {
    slug: 'wavy-progress',
    name: 'WavyProgress',
    symbol: 'NWavyProgress',
    selector: 'n-wavy-progress',
    category: 'Misc',
    summary: 'Progress bar with the shape of a wave. It works like NProgress, with a value or without one.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 220,
    liveStories: [
      { label: 'Wavy Progress', id: 'components-expressive--wavy-progress' },
      { label: 'Values', id: 'components-expressive--wavy-progress-values' },
    ],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NWavyProgress } from '@neuralangular/angular-ui';

<n-wavy-progress label="Uploading files" [value]="3" [max]="8" showValue />
<n-wavy-progress ariaLabel="Loading" indeterminate />`,
    tokens: ['--n-color-primary', '--n-color-secondary', '--n-color-tertiary', '--n-color-success', '--n-color-warning', '--n-color-danger', '--n-spring-effects-default'],
    classes: ['.n-wavy__bar', '.n-wavy__bar--indeterminate', '.n-wavy__wave', '.n-wavy__track'],
    dos: ['Say what is in progress with label, or with ariaLabel if the text is already on the page.', 'Use indeterminate when you do not know how long it takes.'],
    donts: ['Do not put many waves together, such as one in each row of a table.'],
    a11yUseCases: ['It is a progressbar with its value and its maximum', 'With reduced motion, the wave stays still, and fades if there is no value'],
    keyboard: [{ key: 'Non-interactive', action: 'Progress status readout only.' }],
    ariaNotes: 'Applies role="progressbar" with aria-valuemin, aria-valuemax and aria-valuenow. An indeterminate bar has none of them.',
  },
  {
    slug: 'expressive-morph',
    name: 'ExpressiveMorph',
    symbol: 'NExpressiveMorphDirective',
    selector: '[nExpressiveMorph]',
    category: 'Misc',
    summary: 'Makes the corners of your own button, chip or link less round while it is pressed or selected.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 220,
    liveStories: [
      { label: 'Shape on press', id: 'components-expressive--expressive-morph' },
    ],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NExpressiveMorphDirective } from '@neuralangular/angular-ui';

<button type="button" nExpressiveMorph [nExpressiveSelected]="pinned()" (click)="togglePin()">
  Pin
</button>`,
    tokens: ['--n-morph-pill', '--n-spring-spatial-fast', '--n-duration-spring-fast', '--n-radius-md'],
    classes: ['.n-expressive-morph', '.is-selected'],
    dos: ['Set --n-morph-pill to half of the height in an element taller than 56px.'],
    donts: ['Do not use it in NButton, which has expressive.', 'Do not set --n-morph-pill to 9999px. The corners flash.'],
    a11yUseCases: ['With nExpressiveSelected, a button has aria-pressed and a selected link has aria-current', 'With reduced motion, the corners change at once'],
    keyboard: [{ key: 'Enter / Space', action: 'Press the element, as always.' }],
    ariaNotes: 'Only adds classes, and aria-pressed or aria-current. The rest of the element stays the same.',
  },
  {
    slug: 'fab-menu',
    name: 'FabMenu',
    symbol: 'NFabMenu',
    selector: 'n-fab-menu',
    category: 'Misc',
    summary: 'Expressive Floating Action Button (FAB) menu that expands staggered pill actions using spring spatial/effects physics and adapts to custom [nMotionScope] schemes.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 280,
    liveStories: [{ label: 'FAB Menu Motion Schemes', id: 'components-expressive--fab-menu-motion-schemes' }],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NFabMenu } from '@neuralangular/angular-ui';

<n-fab-menu
  [items]="[
    { id: 'doc', label: 'Document', icon: 'file-text' },
    { id: 'msg', label: 'Message', icon: 'message-square' },
    { id: 'folder', label: 'Folder', icon: 'folder' }
  ]"
  tone="vibrant"
  ariaLabel="Create item"
  (itemSelect)="onCreate($event)"
/>`,
    tokens: ['--n-spring-spatial-fast', '--n-spring-spatial-default', '--n-spring-effects-fast', '--n-duration-spring-fast', '--n-duration-spring-default'],
    classes: ['.n-fab-menu', '.n-fab-menu--open', '.n-fab-menu__trigger', '.n-fab-menu__item'],
    dos: ['Use <n-fab-menu> for 2–5 related primary creation actions and pair with [nMotionScope] to customize spring stiffness.'],
    donts: ['Avoid putting more than 6 pill actions in a single FAB menu; use a full menu or command palette instead.'],
    a11yUseCases: ['Manages aria-expanded, aria-controls, role="menu", and Escape-to-close focus return to the trigger button'],
    keyboard: [
      { key: 'Enter / Space', action: 'Toggles the FAB menu or activates the focused pill action.' },
      { key: 'Escape', action: 'Closes the expanded stack and returns focus to the FAB trigger.' },
    ],
    ariaNotes: '100% SSR-safe pure CSS spring animation with deterministic DI-scoped menu IDs and reduced-motion clamping.',
  },
  {
    slug: 'motion-scope',
    name: 'MotionScope',
    symbol: 'NMotionScopeDirective',
    selector: '[nMotionScope]',
    category: 'Misc',
    summary: 'Subtree directive that scopes a built-in ("standard" | "expressive") or custom defineNeuralMotionScheme() 6-slot spring scheme to any container or component.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/components-expressive--docs'),
    liveHeight: 280,
    liveStories: [{ label: 'FAB Menu Motion Schemes', id: 'components-expressive--fab-menu-motion-schemes' }],
    sourceDir: 'packages/ui/src/expressive',
    usageCode: `import { NMotionScopeDirective, NFabMenu, NEURAL_MOTION_SCHEMES } from '@neuralangular/angular-ui';

<section [nMotionScope]="NEURAL_MOTION_SCHEMES.extraStiff">
  <n-fab-menu [items]="items" ariaLabel="Quick actions" />
</section>`,
    tokens: ['--n-spring-spatial-fast', '--n-spring-spatial-default', '--n-spring-spatial-slow', '--n-spring-effects-fast', '--n-spring-effects-default', '--n-spring-effects-slow'],
    classes: ['.n-motion-expressive'],
    dos: ['Use [nMotionScope] to compare or override spring stiffness locally without mutating the root document motion scheme.'],
    donts: ['Avoid nesting conflicting motion schemes unnecessarily inside the same micro-interaction.'],
    a11yUseCases: ['Inherits global prefers-reduced-motion clamping across all scoped descendants'],
    keyboard: [{ key: 'Non-interactive', action: 'Pure CSS custom property scope directive.' }],
    ariaNotes: 'Zero DOM observers or browser globals; binds deterministic --n-spring-* tokens during SSR and hydration.',
  },
  {
    slug: 'inplace',
    name: 'Inplace',
    symbol: 'NInplace',
    selector: 'n-inplace',
    category: 'Misc',
    summary: 'Click-to-edit inline container switching seamlessly between a lightweight read-only display and an active editor.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/misc-inplace--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Click to Edit', id: 'misc-inplace--basic' },
      { label: 'Active Editor', id: 'misc-inplace--active-editor' },
    ],
    sourceDir: 'packages/ui/src/inplace',
    usageCode: `import { NInplace, NInput } from '@neuralangular/angular-ui';

<n-inplace [closable]="true" [(active)]="editing">
  <span nInplaceDisplay>{{ alias() }}</span>
  <div nInplaceContent>
    <n-input [value]="alias()" (valueChange)="alias.set($event)" />
  </div>
</n-inplace>`,
    tokens: ['--n-surface-1', '--n-border-2', '--n-color-primary-bright', '--n-ease-decelerate'],
    classes: ['.n-inplace', '.n-inplace--active', '.n-inplace__display', '.n-inplace__content', '.n-inplace__close'],
    dos: ['Use for lightweight metadata edits such as deployment aliases, titles, or lazy-loaded details.'],
    donts: ['Use a dedicated form or Dialog for multi-field edits requiring cross-field validation.'],
    a11yUseCases: ['Render a native <button> trigger in display mode and an aria-labeled close button in active mode'],
    keyboard: [
      { key: 'Enter / Space', action: 'Activates the inline editor from the display trigger.' },
      { key: 'Tab', action: 'Moves between projected editor inputs and the optional close button.' },
      { key: 'Escape', action: 'Closes the editor when closable is set.' },
    ],
    ariaNotes: 'Uses content projection slots ([nInplaceDisplay] and [nInplaceContent]) and animates cleanly via n-scale-in.',
  },
  {
    slug: 'meter-group',
    name: 'MeterGroup',
    symbol: 'NMeterGroup',
    selector: 'n-meter-group',
    category: 'Misc',
    summary: 'Multi-segment scalar meter visualizing proportional storage, VRAM, or edge quota allocations with color-coded legends.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/misc-metergroup--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Horizontal Quota', id: 'misc-metergroup--horizontal' },
      { label: 'Vertical Stack', id: 'misc-metergroup--vertical' },
    ],
    sourceDir: 'packages/ui/src/meter-group',
    usageCode: `import { NMeterGroup, type NMeterItem } from '@neuralangular/angular-ui';

readonly quota: NMeterItem[] = [
  { label: 'Edge Cache', value: 32, icon: 'zap', color: '#8b5cf6' },
  { label: 'SSR Bundles', value: 24, icon: 'box', color: '#38bdf8' },
  { label: 'Static Assets', value: 18, icon: 'image', color: '#22c55e' },
];

<n-meter-group [value]="quota" [max]="100" orientation="horizontal" />`,
    tokens: ['--n-progress-bg', '--n-color-primary-bright', '--n-color-secondary', '--n-color-success', '--n-font-mono'],
    classes: ['.n-meter-group', '.n-meter-group--vertical', '.n-meter-group__track', '.n-meter-group__bar', '.n-meter-group__labels'],
    dos: ['Limit groups to 3–5 distinct categories so each bar segment and legend swatch remains immediately legible.'],
    donts: ['Use NProgress instead when tracking a single linear completion percentage.'],
    a11yUseCases: ['Expose role="meter" with aria-valuemin, aria-valuemax, and computed aria-valuenow plus ordered legend labels'],
    keyboard: [{ key: '—', action: 'Read-only scalar data visualization.' }],
    ariaNotes: 'The bar is a meter with a text for its value. The legend gives each part as text, so color is never the only clue.',
  },
  {
    slug: 'progress',
    name: 'ProgressBar',
    symbol: 'NProgress',
    selector: 'n-progress',
    category: 'Misc',
    summary: 'Determinate linear bars, indeterminate waves, and segmented progress meters.',
    heroTone: 'blue',
    storybookPath: sb('/docs/components-progress--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Variants', id: 'components-progress--variants' },
      { label: 'Indeterminate', id: 'components-progress--indeterminate' },
      { label: 'Segmented', id: 'components-progress--segmented' },
    ],
    sourceDir: 'packages/ui/src/progress',
    usageCode: `import { NProgress } from '@neuralangular/angular-ui';

<n-progress [value]="68" label="Uploading bundle" [showValue]="true" />
<n-progress [indeterminate]="true" variant="secondary" />`,
    tokens: ['--n-progress-bg', '--n-progress-fill-primary', '--n-progress-fill-gemini'],
    classes: ['.n-progress', '.n-progress__track', '.n-progress__bar', '.n-progress--indeterminate'],
    dos: ['Prefer determinate progress whenever total steps or bytes are known.'],
    donts: ['Avoid spinning indicators for sub-150ms local state changes.'],
    a11yUseCases: ['Communicate current percentage via aria-valuenow, aria-valuemin, and aria-valuemax'],
    keyboard: [{ key: '—', action: 'Read-only status meter.' }],
    ariaNotes: 'A progressbar with a name and a value. Segmented bars say their steps. With less motion, moving bars fade instead.',
  },
  {
    slug: 'progress-spinner',
    name: 'ProgressSpinner',
    symbol: 'NSpinner',
    selector: 'n-spinner',
    category: 'Misc',
    summary: 'Animated SVG circular loading indicator supporting indeterminate spins and determinate radial rings.',
    heroTone: 'violet',
    storybookPath: sb('/docs/components-spinner--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Variants', id: 'components-spinner--variants' },
      { label: 'Sizes', id: 'components-spinner--sizes' },
      { label: 'Modes', id: 'components-spinner--modes' },
    ],
    sourceDir: 'packages/ui/src/spinner',
    usageCode: `import { NSpinner } from '@neuralangular/angular-ui';

<n-spinner variant="primary" size="md" />
<n-spinner mode="dots" size="sm" label="Loading results" />`,
    tokens: ['--n-color-primary-bright', '--n-color-secondary', '--n-color-success'],
    classes: ['.n-spinner', '.n-spinner__svg', '.n-spinner__track', '.n-spinner__arc'],
    dos: ['Use for compact inline loading feedback inside buttons, BlockUI overlays, or card headers.'],
    donts: ['Prefer NSkeleton for full-card or list layout placeholders during initial data fetches.'],
    a11yUseCases: ['Expose role="progressbar" with an accessible label for ongoing background work'],
    keyboard: [{ key: '—', action: 'Read-only activity indicator.' }],
    ariaNotes: 'Pure SVG animation with zero layout shift and automatic reduced-motion handling.',
  },
  {
    slug: 'ripple',
    name: 'Ripple',
    symbol: 'NRippleDirective',
    selector: '[nRipple]',
    category: 'Misc',
    summary: 'Draws a wave where an element is pressed. The buttons of the library already have it.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/misc-ripple--docs'),
    liveHeight: 280,
    liveStories: [{ label: 'Interactive Surfaces', id: 'misc-ripple--basic' }],
    sourceDir: 'packages/ui/src/ripple',
    usageCode: `import { NRippleDirective } from '@neuralangular/angular-ui';

<button type="button" nRipple nRippleColor="var(--n-color-primary)">
  Deploy to Edge
</button>`,
    tokens: ['--n-ripple-opacity', '--n-ease-standard'],
    classes: ['.n-ripple-host', '.n-ripple-ink', '.n-ripple-ink--out'],
    dos: ['Apply to clickable cards, toolbar tiles, and custom buttons to give crisp tactile confirmation at pointer coordinates.'],
    donts: ['Avoid adding ripple waves to non-interactive containers.'],
    a11yUseCases: ['Automatically suppressed under prefers-reduced-motion: reduce via neural-motion.css'],
    keyboard: [{ key: '—', action: 'Visual pointer feedback; pair with native <button> focus-visible rings for keyboard users.' }],
    ariaNotes: 'Cleans up ephemeral ink nodes automatically on completion and component destroy; 100% SSR-safe.',
  },
  {
    slug: 'scroll-top',
    name: 'ScrollTop',
    symbol: 'NScrollTop',
    selector: 'n-scroll-top',
    category: 'Misc',
    summary: 'Floating back-to-top action button that reveals automatically past a configurable scroll threshold for the window or a parent container.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/misc-scrolltop--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Parent Container', id: 'misc-scrolltop--parent-container' },
      { label: 'Scroll Threshold', id: 'misc-scrolltop--scroll-threshold' },
    ],
    sourceDir: 'packages/ui/src/scroll-top',
    usageCode: `import { NScrollTop } from '@neuralangular/angular-ui';

<!-- Window scroll -->
<n-scroll-top [threshold]="320" behavior="smooth" />

<!-- Scoped inside a scrollable container -->
<div class="log-panel">
  ...
  <n-scroll-top target="parent" [threshold]="80" />
</div>`,
    tokens: ['--n-gradient-primary-secondary', '--n-elevation-4', '--n-glow-primary-xs', '--n-z-overlay'],
    classes: ['.n-scroll-top', '.n-scroll-top--parent'],
    dos: ['Use target="parent" inside scrollable telemetry logs or documentation panes and target="window" on long editorial pages.'],
    donts: ['Avoid placing multiple window-level ScrollTop controls on the same route.'],
    a11yUseCases: ['Render a native <button type="button"> with customizable ariaLabel ("Scroll back to top")'],
    keyboard: [{ key: 'Enter / Space', action: 'Scrolls the target container smoothly back to the top.' }],
    ariaNotes: 'A button with a name. showProgress adds a ring with the part already read. With less motion, the page jumps.',
  },
  {
    slug: 'skeleton',
    name: 'Skeleton',
    symbol: 'NSkeleton',
    selector: 'n-skeleton',
    category: 'Misc',
    summary: 'Shimmering placeholder primitive mirroring text lines, avatars, cards, and media layouts during async SSR/client loading.',
    heroTone: 'cyan',
    storybookPath: sb('/docs/components-skeleton--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Composite Layout', id: 'components-skeleton--composite-layout' },
      { label: 'Shapes', id: 'components-skeleton--shapes' },
      { label: 'Basic', id: 'components-skeleton--basic' },
      { label: 'Text Lines', id: 'components-skeleton--text-lines' },
    ],
    sourceDir: 'packages/ui/src/skeleton',
    usageCode: `import { NSkeleton } from '@neuralangular/angular-ui';

<div style="display:flex;gap:12px;align-items:center">
  <n-skeleton shape="circle" width="44px" height="44px" />
  <div style="flex:1;display:grid;gap:8px">
    <n-skeleton width="48%" height="14px" />
    <n-skeleton width="82%" height="12px" />
  </div>
</div>`,
    tokens: ['--n-surface-2', '--n-surface-3', '--n-radius-md'],
    classes: ['.n-skeleton', '.n-skeleton--circle', '.n-skeleton--wave', '.n-skeleton--pulse'],
    dos: ['Match skeleton dimensions closely to final content geometry to keep Cumulative Layout Shift (CLS) near zero.'],
    donts: ['Avoid showing skeletons for cached or instant local transitions under 150ms.'],
    a11yUseCases: ['Mark decorative skeleton blocks aria-hidden="true" while pairing the container with aria-busy="true"'],
    keyboard: [{ key: '—', action: 'Non-interactive loading placeholder.' }],
    ariaNotes: 'Screen readers skip it. Set aria-busy in the region that loads. The shimmer stops with less motion.',
  },
  {
    slug: 'style-class',
    name: 'StyleClass',
    symbol: 'NStyleClassDirective',
    selector: '[nStyleClass]',
    category: 'Misc',
    summary: 'Declarative click directive toggling CSS utility classes or enter/leave animations on relative (@next, @parent) or CSS-selector targets.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/misc-styleclass--docs'),
    liveHeight: 320,
    liveStories: [{ label: 'Toggle & Animate', id: 'misc-styleclass--toggle-and-animate' }],
    sourceDir: 'packages/ui/src/style-class',
    usageCode: `import { NStyleClassDirective, NButton } from '@neuralangular/angular-ui';

<n-button
  variant="primary"
  nStyleClass="#details-panel"
  enterActiveClass="n-anim-scale-in"
  leaveActiveClass="n-anim-scale-out"
  [hideOnEscape]="true"
>
  Toggle Panel
</n-button>

<div id="details-panel">Animated target content</div>`,
    tokens: ['--n-ease-decelerate', '--n-ease-standard'],
    classes: ['.n-hidden', '.n-anim-scale-in', '.n-anim-scale-out', '.n-hover-lift'],
    dos: ['Use for lightweight disclosure toggles, utility class switches, and micro-interactions without boilerplate signals.'],
    donts: ['Use NDialogComponent, NDrawerComponent, or NPopoverComponent when focus trapping, backdrop dismissal, or overlay positioning is needed.'],
    a11yUseCases: ['Supports Escape dismissal via [hideOnEscape]="true" and clean DOM hiding via .n-hidden'],
    keyboard: [
      { key: 'Enter / Space', action: 'Triggers click toggling when attached to a native button.' },
      { key: 'Escape', action: 'With hideOnEscape, hides the element from the host or from inside it, and returns focus to the host.' },
    ],
    ariaNotes: 'The host has aria-expanded when it shows and hides an element. hideOnOutsideClick also hides it with a press anywhere else.',
  },
  {
    slug: 'tag',
    name: 'Tag',
    symbol: 'NTag',
    selector: 'n-tag',
    category: 'Misc',
    summary: 'Categorization and taxonomy label supporting 7 semantic severities, pill rounding, and optional Lucide icons.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/misc-tag--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'All Severities', id: 'misc-tag--severities' },
      { label: 'Rounded With Icons', id: 'misc-tag--rounded-with-icons' },
    ],
    sourceDir: 'packages/ui/src/tag',
    usageCode: `import { NTag } from '@neuralangular/angular-ui';

<n-tag value="Edge Ready" severity="primary" icon="zap" [rounded]="true" />
<n-tag value="Verified" severity="success" icon="circle-check" />
<n-tag value="Rate Limited" severity="warn" />`,
    tokens: ['--n-color-primary-bright', '--n-color-success', '--n-color-warning', '--n-color-danger', '--n-radius-full'],
    classes: ['.n-tag', '.n-tag--primary', '.n-tag--success', '.n-tag--warn', '.n-tag--danger', '.n-tag--rounded'],
    dos: ['Use NTag for immutable category/status labels inside tables, release logs, and metadata rows.'],
    donts: ['Use NChip when users need to select, toggle, or remove tags interactively.'],
    a11yUseCases: ['Maintains high-contrast text on translucent semantic fills across dark and light modes'],
    keyboard: [{ key: '—', action: 'Non-interactive semantic label.' }],
    ariaNotes: 'Plain text for screen readers; the icon is decorative. A text that does not fit ends with an ellipsis.',
  },
  {
    slug: 'terminal',
    name: 'Terminal',
    symbol: 'NTerminal',
    selector: 'n-terminal',
    category: 'Misc',
    summary: 'Interactive text-based command console with command history (ArrowUp/Down), built-in clear, and RxJS NTerminalService request/response streams.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/misc-terminal--docs'),
    liveHeight: 360,
    liveStories: [{ label: 'Interactive Console', id: 'misc-terminal--interactive' }],
    sourceDir: 'packages/ui/src/terminal',
    usageCode: `import { NTerminal, NTerminalService } from '@neuralangular/angular-ui';

// Subscribe to commands and reply via NTerminalService
this.terminalService.commandHandler.subscribe((cmd) => {
  if (cmd === 'verify') {
    this.terminalService.sendResponse('PASS · 14/14 canary checks verified');
  }
});

<n-terminal
  title="neural-edge-cli"
  prompt="neural@edge:~$"
  welcomeMessage="Type 'help', 'status', 'verify', or 'clear'"
/>`,
    serviceApi: {
      name: 'NTerminalService',
      description: 'Injectable RxJS command/response bus shared between <n-terminal> and your command handlers.',
      methods: [
        { prop: 'commandHandler', type: 'Observable<string>', defaultVal: '—', description: 'Stream emitting every non-empty command entered by the user.' },
        { prop: 'responseHandler', type: 'Observable<string>', defaultVal: '—', description: 'Stream observed by <n-terminal> to print responses.' },
        { prop: 'sendCommand(cmd)', type: '(command: string) => void', defaultVal: '—', description: 'Programmatically dispatches a command onto the bus.' },
        { prop: 'sendResponse(res)', type: '(response: string) => void', defaultVal: '—', description: 'Appends output text to the latest command entry.' },
      ],
    },
    tokens: ['--n-border-2', '--n-font-mono', '--n-color-primary-bright', '--n-color-success', '--n-elevation-3'],
    classes: ['.n-terminal', '.n-terminal__bar', '.n-terminal__screen', '.n-terminal__prompt', '.n-terminal__response'],
    dos: ['Support a "help" command listing valid operations and keep responses concise and scannable.'],
    donts: ['Avoid executing unsanitized user commands directly on backend shells without strict allowlisting.'],
    a11yUseCases: ['Announce new command responses politely via role="log" and aria-live="polite"', 'Navigate previous commands with Up/Down arrows'],
    keyboard: [
      { key: 'Enter', action: 'Submits the current command (built-in "clear" resets the output buffer).' },
      { key: 'ArrowUp / ArrowDown', action: 'Moves through the earlier commands, also after clear.' },
      { key: 'Ctrl + L', action: 'Empties the screen.' },
    ],
    ariaNotes: 'Output log uses role="log" with aria-live="polite", and the text input carries a configurable ariaLabel.',
  },
  {
    slug: 'alert',
    name: 'Alert banners',
    symbol: 'NAlert',
    selector: 'n-alert',
    category: 'Communication',
    summary: 'Inline contextual feedback banners for info, success, warning, and error states.',
    heroTone: 'rose',
    storybookPath: sb('/docs/components-alert--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Severities', id: 'components-alert--severities' },
      { label: 'With Actions', id: 'components-alert--with-actions' },
      { label: 'Closable', id: 'components-alert--closable' },
    ],
    sourceDir: 'packages/ui/src/alert',
    usageCode: `import { NAlert } from '@neuralangular/angular-ui';

<n-alert
  variant="success"
  title="Canary verification passed"
  description="All 14 security invariants verified with 0 leaks."
/>`,
    tokens: ['--n-color-success-alpha-10', '--n-color-warning-alpha-10', '--n-color-danger-alpha-10', '--n-radius-md'],
    classes: ['.n-alert', '.n-alert--info', '.n-alert--success', '.n-alert--warning', '.n-alert--danger'],
    dos: ['Place inline alerts close to the section or form action they describe.'],
    donts: ['Do not stack more than two alerts at the top of a page.'],
    a11yUseCases: ['Announce urgent error alerts via role="alert" without stealing focus'],
    keyboard: [{ key: 'Tab', action: 'Moves focus to optional dismiss or action buttons inside the banner.' }],
    ariaNotes: 'info and success are status messages. warning and danger are alerts, which interrupt screen readers.',
  },
  {
    slug: 'ai-pipeline',
    name: 'AI pipeline',
    symbol: 'NAIPipeline',
    selector: 'n-ai-pipeline',
    category: 'AI & Data',
    summary: 'Vertical and horizontal multi-step AI execution timelines with live step status and progress.',
    heroTone: 'violet',
    storybookPath: sb('/docs/app-patterns-ai-pipeline--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Vertical Inspector', id: 'app-patterns-ai-pipeline--default' },
      { label: 'Horizontal Job Card', id: 'app-patterns-ai-pipeline--horizontal' },
    ],
    sourceDir: 'packages/ui/src/ai-pipeline',
    usageCode: `import { NAIPipeline } from '@neuralangular/angular-ui';

<n-ai-pipeline [steps]="pipelineSteps" orientation="vertical" />`,
    tokens: ['--n-pipeline-line', '--n-pipeline-step-bg', '--n-color-success', '--n-color-primary'],
    classes: ['.n-ai-pipeline', '.n-ai-pipeline__step', '.n-ai-pipeline__rail'],
    dos: ['Use vertical mode inside side inspectors and horizontal mode inside compact job cards.'],
    donts: ['Avoid overloading each step with multi-paragraph logs—link to details instead.'],
    a11yUseCases: ['Read ordered stage status (completed, active, pending) linearly with screen readers'],
    keyboard: [{ key: 'Tab', action: 'Moves across any interactive retry or inspect controls.' }],
    ariaNotes: 'Each step says its status as text. The running step has aria-current="step".',
  },
  {
    slug: 'image-compare',
    name: 'Compare',
    symbol: 'NImageCompare',
    selector: 'n-image-compare, n-compare',
    category: 'Media',
    summary: 'Interactive before/after split comparison slider with horizontal/vertical modes, 0%/50%/100% snap HUD, and CVA.',
    heroTone: 'cyan',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/app-patterns-image-compare--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Horizontal Split', id: 'app-patterns-image-compare--default' },
      { label: 'Vertical Split', id: 'app-patterns-image-compare--vertical' },
    ],
    sourceDir: 'packages/ui/src/image-compare',
    usageCode: `import { NImageCompare } from '@neuralangular/angular-ui';

<n-compare
  beforeSrc="/images/original.jpg"
  afterSrc="/images/enhanced.jpg"
  beforeLabel="1080p Original"
  afterLabel="4K Enhanced"
  [showSnapControls]="true"
  [(value)]="position"
/>`,
    tokens: ['--n-image-compare-handle-bg', '--n-image-compare-handle-border', '--n-radius-lg'],
    classes: ['.n-image-compare', '.n-image-compare__divider', '.n-image-compare__handle', '.n-image-compare__snaps'],
    dos: ['Provide clear before/after labels and enable [showSnapControls]="true" for rapid QA splits.'],
    donts: ['Do not compare assets with mismatched aspect ratios.'],
    a11yUseCases: ['Adjust split divider position with keyboard Left/Right arrows as well as pointer drag'],
    keyboard: [
      { key: 'ArrowLeft / ArrowRight', action: 'Decrements or increments divider position smoothly.' },
      { key: 'Home / End', action: 'Jumps divider to 0% or 100%.' },
    ],
    ariaNotes: 'Implements slider ARIA semantics (aria-valuenow) and ControlValueAccessor.',
  },
  ...mediaFileUtilitiesCatalog,
  ...dataComponentsCatalog,
  {
    slug: 'table',
    name: 'Table',
    symbol: 'NTable',
    selector: 'n-table',
    category: 'Data',
    summary: 'High-density sortable, selectable, filterable, and expandable data tables with sticky headers, CSV export, and CVA.',
    heroTone: 'emerald',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/components-table--docs'),
    liveHeight: 420,
    liveStories: [
      { label: 'Sortable', id: 'components-table--sortable' },
      { label: 'Selectable', id: 'components-table--selectable' },
      { label: 'Paged', id: 'components-table--paged' },
      { label: 'Loading', id: 'components-table--loading' },
    ],
    sourceDir: 'packages/ui/src/table',
    usageCode: `import { NTable, NTemplate } from '@neuralangular/angular-ui';

<n-table
  [columns]="columns"
  [data]="deployments"
  [globalFilter]="true"
  [expandable]="true"
  [stickyHeader]="true"
  selectionMode="multiple"
  [paginator]="true"
  paginatorLabel="deployments"
/>`,
    tokens: ['--n-table-header-bg', '--n-table-border', '--n-table-row-hover-bg', '--n-radius-md'],
    classes: ['.n-table', '.n-table__head', '.n-table__row', '.n-table__cell'],
    dos: ['Use monospace formatting for numeric metrics, timestamps, and file sizes.'],
    donts: ['Avoid hiding critical primary identifiers off-screen without sticky columns.'],
    useCases: [
      {
        id: 'uc-table-audit',
        domain: 'Data Operations',
        title: 'High-density audit logs & batch export selection',
        context: 'Operators scan dozens of deployment runs, timestamps, latency metrics, and status badges simultaneously and select batches for export.',
        recommendedPattern: 'Combine <n-table selectionMode="multiple"> with JetBrains Mono numeric columns, semantic <n-tag> status cells, and Reactive Forms CVA selection.',
        whyItWorks: 'Tabular monospace alignment lets human eyes compare P95 latencies vertically in milliseconds while native <table> semantics preserve screen-reader cell coordinates.',
        antiPattern: 'Rendering multi-paragraph prose or complex nested forms directly inside narrow table cells instead of opening a detail NDrawerComponent.',
      },
    ],
    a11yUseCases: ['Navigate semantic <table> headers and cells predictably with assistive technology'],
    keyboard: [
      { key: 'Tab', action: 'Moves across sortable headers, selection checkboxes, and row actions.' },
    ],
    ariaNotes: 'A native table. Sortable headers report their order, the pages use aria-current, and loading sets aria-busy.',
  },
];
