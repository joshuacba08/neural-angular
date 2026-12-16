import { dataComponentsCatalog } from './data-components-catalog';
import { extendedFormComponentsCatalog } from './form-components-catalog';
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
    | 'Overlay'
    | 'Messages'
    | 'Panel'
    | 'Menu'
    | 'Misc'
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
  specs: ComponentSpecRow[];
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
  'Overlay',
  'Messages',
  'Panel',
  'Menu',
  'Misc',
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
    summary: 'Buttons prompt actions with gradient fills, tonal surfaces, ghost styles, and loading states.',
    heroTone: 'violet',
    storybookPath: sb('/docs/components-button--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Gradient Filled', id: 'components-button--gradient-filled' },
      { label: 'Outlined & Tonal', id: 'components-button--outlined-tonal-ghost' },
      { label: 'Sizes', id: 'components-button--sizes' },
      { label: 'States', id: 'components-button--states' },
    ],
    sourceDir: 'packages/ui/src/button',
    usageCode: `import { NButton } from '@neuralangular/angular-ui';

<n-button variant="primary" size="md">Save changes</n-button>
<n-button variant="outline">Preview</n-button>
<n-button variant="primary" [loading]="isSaving">Deploying</n-button>`,
    specs: [
      { prop: 'variant', type: "'primary' | 'gemini' | 'accent' | 'danger' | 'outline' | 'tonal' | 'ghost' | 'secondary'", defaultVal: "'primary'", description: 'Visual emphasis level.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", defaultVal: "'md'", description: 'Control height (32px to 56px).' },
      { prop: 'loading', type: 'boolean', defaultVal: 'false', description: 'Disables interaction, sets aria-busy, and renders spinner.' },
      { prop: 'iconOnly', type: 'boolean', defaultVal: 'false', description: 'Circular 1:1 icon button mode (requires ariaLabel).' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Native disabled button state.' },
    ],
    tokens: ['--n-gradient-primary-secondary', '--n-gradient-gemini', '--n-color-primary', '--n-radius-full', '--n-duration-base'],
    classes: ['.n-button', '.n-button--primary', '.n-button--outline', '.n-button--loading', '.n-button--ico'],
    dos: ['Use one primary or gemini CTA per screen section to keep visual hierarchy clear.', 'Always supply ariaLabel when iconOnly is enabled.'],
    donts: ['Avoid nesting interactive elements inside projected button content.', 'Do not use danger buttons for non-destructive secondary actions.'],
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
      { key: 'Tab', action: 'Moves focus to the internal native <button>.' },
      { key: 'Enter / Space', action: 'Activates the button unless disabled or loading.' },
    ],
    ariaNotes: 'Renders a real native <button> element, sets aria-busy during loading, and preserves high-contrast focus-visible rings.',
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
    ],
    sourceDir: 'packages/ui/src/split-button',
    usageCode: `import { NSplitButton } from '@neuralangular/angular-ui';

<n-split-button
  label="Deploy production"
  [items]="deployActions"
  (primaryClick)="deploy()"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: "''", description: 'Primary action button label.' },
      { prop: 'items', type: 'NSplitButtonItem[]', defaultVal: '[]', description: 'Menu items rendered in the secondary overlay.' },
      { prop: 'variant', type: "'primary' | 'secondary' | 'outline'", defaultVal: "'primary'", description: 'Visual treatment shared across both halves.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables both primary and menu trigger controls.' },
    ],
    tokens: ['--n-color-primary', '--n-surface-2', '--n-border-1', '--n-radius-full'],
    classes: ['.n-split-button', '.n-split-button__primary', '.n-split-button__trigger', '.n-split-button__menu'],
    dos: ['Place the most frequent action on the main segment and infrequent variants in the menu.'],
    donts: ['Do not hide unrelated navigation links inside a split action menu.'],
    a11yUseCases: ['Activate the primary action independently from the dropdown trigger', 'Open, traverse, and dismiss the menu with keyboard arrows and Escape'],
    keyboard: [
      { key: 'Tab', action: 'Moves independently between primary button and menu trigger.' },
      { key: 'ArrowDown / ArrowUp', action: 'Moves focus across menu items when open.' },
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
    usageCode: `import { NSpeedDial } from '@neuralangular/angular-ui';

<n-speed-dial
  [items]="quickActions"
  direction="up"
  ariaLabel="Quick actions"
/>`,
    specs: [
      { prop: 'items', type: 'NSpeedDialItem[]', defaultVal: '[]', description: 'Action nodes shown when expanded.' },
      { prop: 'direction', type: "'up' | 'down' | 'left' | 'right'", defaultVal: "'up'", description: 'Expansion direction relative to the FAB.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Prevents expanding the dial.' },
    ],
    tokens: ['--n-gradient-gemini', '--n-elevation-4', '--n-z-overlay', '--n-transition-spring'],
    classes: ['.n-speed-dial', '.n-speed-dial__fab', '.n-speed-dial__item'],
    dos: ['Limit speed dial items to 3–5 concise, high-frequency actions.'],
    donts: ['Avoid using speed dial for primary navigation routes.'],
    a11yUseCases: ['Toggle the action list with keyboard activation', 'Read clear labels for every icon action'],
    keyboard: [
      { key: 'Enter / Space', action: 'Expands or collapses the action cluster.' },
      { key: 'Escape', action: 'Collapses the cluster and returns focus to the FAB.' },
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
  placeholder="https://tienda.example"
  hint="Used by provideNeuralServerRuntime"
  formControlName="origin"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: 'undefined', description: 'Visible field label linked to the input.' },
      { prop: 'type', type: "'text' | 'email' | 'url' | 'search' | 'tel' | 'password'", defaultVal: "'text'", description: 'Native HTML input type.' },
      { prop: 'variant', type: "'default' | 'filled' | 'ghost'", defaultVal: "'default'", description: 'Field surface treatment.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Control height rhythm.' },
      { prop: 'hint / error', type: 'string', defaultVal: 'undefined', description: 'Helper text or invalid feedback message.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-focus-ring', '--n-color-danger'],
    classes: ['.n-field', '.n-field__label', '.n-field__control', '.n-field--invalid', '.n-field--disabled'],
    dos: ['Pair formControlName with clear error messages below the field.', 'Use native input types (email, url, search) for mobile keyboard hints.'],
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
    summary: 'Keyboard-navigable dropdown selection backed by Angular CDK overlays and ControlValueAccessor.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-select--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Model Select', id: 'forms-select--model-select' },
      { label: 'Sizes', id: 'forms-select--sizes' },
      { label: 'States', id: 'forms-select--states' },
    ],
    sourceDir: 'packages/ui/src/select',
    usageCode: `import { NSelect } from '@neuralangular/angular-ui';

<n-select
  label="Cache Preset"
  [options]="cachePresets"
  formControlName="cache"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: 'undefined', description: 'Visible label above the trigger.' },
      { prop: 'options', type: 'NSelectOption[]', defaultVal: '[]', description: 'Selectable label/value entries.' },
      { prop: 'placeholder', type: 'string', defaultVal: 'undefined', description: 'Text displayed when no value is chosen.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Prevents opening or changing value.' },
    ],
    tokens: ['--n-field-bg', '--n-surface-3', '--n-overlay-panel-shadow', '--n-color-primary'],
    classes: ['.n-select', '.n-select__trigger', '.n-select__panel', '.n-select__option'],
    dos: ['Use NSelect for 5–15 mutually exclusive choices; use NRadioGroup for 2–4 visible options.'],
    donts: ['Avoid truncating critical option labels without clear wording.'],
    a11yUseCases: ['Open the listbox, type-ahead to matching options, and select with keyboard only', 'Expose active descendant and expanded state to screen readers'],
    keyboard: [
      { key: 'Enter / Space / ArrowDown', action: 'Opens the option list and highlights the active item.' },
      { key: 'Home / End / Typeahead', action: 'Jumps to first, last, or typed prefix option.' },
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
      { label: 'Basic', id: 'forms-checkbox--basic' },
      { label: 'States', id: 'forms-checkbox--states' },
    ],
    sourceDir: 'packages/ui/src/checkbox',
    usageCode: `import { NCheckbox } from '@neuralangular/angular-ui';

<n-checkbox
  label="Fail CI on neural-verify warnings (--strict)"
  formControlName="strict"
/>`,
    specs: [
      { prop: 'label', type: 'string (required)', defaultVal: '—', description: 'Visible label wrapped around the native checkbox.' },
      { prop: 'checked', type: 'boolean', defaultVal: 'false', description: 'Checked state for standalone usage.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables interaction (synced with Angular Forms).' },
      { prop: 'checkedChange', type: 'OutputEmitterRef<boolean>', defaultVal: '—', description: 'Emits updated boolean value on toggle.' },
    ],
    tokens: ['--n-color-primary', '--n-text-1', '--n-text-2', '--n-space-2', '--n-font-size-14'],
    classes: ['.n-checkbox', '.n-checkbox__input', '.n-checkbox--disabled'],
    dos: ['Use checkboxes for independent boolean settings or multi-select option lists.'],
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
      { label: 'Basic', id: 'forms-radiogroup--basic' },
      { label: 'Disabled Options', id: 'forms-radiogroup--disabled-options' },
    ],
    sourceDir: 'packages/ui/src/radio-group',
    usageCode: `import { NRadioGroup, type NRadioOption } from '@neuralangular/angular-ui';

<n-radio-group
  label="Vercel Node.js Runtime"
  [options]="[
    { value: 'nodejs22.x', label: 'Node.js 22 (Default)' },
    { value: 'nodejs24.x', label: 'Node.js 24' }
  ]"
  formControlName="runtime"
/>`,
    specs: [
      { prop: 'label', type: 'string (required)', defaultVal: '—', description: 'Rendered as semantic <legend> for the group.' },
      { prop: 'options', type: 'readonly NRadioOption<T>[] (required)', defaultVal: '—', description: 'Typed choices supporting per-option disabled flag.' },
      { prop: 'value', type: 'T | null', defaultVal: 'null', description: 'Currently selected value.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables the entire <fieldset>.' },
    ],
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

<n-switch formControlName="incrementalHydration" />`,
    specs: [
      { prop: 'checked', type: 'boolean', defaultVal: 'false', description: 'Active on/off toggle state.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Prevents toggling.' },
    ],
    tokens: ['--n-gradient-primary-secondary', '--n-surface-3', '--n-transition-fast'],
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
    summary: 'Calendar date and range picker with keyboard month/year jumps and Reactive Forms support.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-datepicker--docs'),
    liveHeight: 400,
    liveStories: [
      { label: 'Date Range', id: 'forms-datepicker--date-range' },
      { label: 'Single Date', id: 'forms-datepicker--single-date' },
      { label: 'Playground', id: 'forms-datepicker--playground' },
    ],
    sourceDir: 'packages/ui/src/datepicker',
    usageCode: `import { NDatePicker } from '@neuralangular/angular-ui';

<n-datepicker label="Release Window" formControlName="releaseDate" />`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: 'undefined', description: 'Visible field label.' },
      { prop: 'mode', type: "'single' | 'range'", defaultVal: "'single'", description: 'Single date or start/end range selection.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables calendar trigger and input.' },
    ],
    tokens: ['--n-color-primary', '--n-surface-2', '--n-radius-md', '--n-border-1'],
    classes: ['.n-datepicker', '.n-datepicker__calendar', '.n-datepicker__day--today', '.n-datepicker__day--range'],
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
    specs: [
      { prop: 'visible', type: 'ModelSignal<boolean>', defaultVal: 'false', description: 'Optional two-way declarative open state.' },
      { prop: 'key', type: 'string | undefined', defaultVal: 'undefined', description: 'Matches targeted confirmation requests from NConfirmationService.' },
      { prop: 'severity', type: "'info' | 'warning' | 'danger' | 'success'", defaultVal: "'info'", description: 'Controls badge icon tone and default accept button variant.' },
      { prop: 'position', type: 'NConfirmDialogPosition (9 positions)', defaultVal: "'center'", description: 'CDK global viewport anchor position.' },
      { prop: 'acceptLabel / rejectLabel', type: 'string', defaultVal: "'Confirm' / 'Cancel'", description: 'Action labels rendered inside the footer.' },
    ],
    tokens: ['--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-backdrop-bg', '--n-color-danger', '--n-z-modal'],
    classes: ['.n-confirm-dialog', '.n-confirm-dialog--danger', '.n-confirm-dialog__badge', '.n-confirm-dialog__footer'],
    dos: ['Use severity="danger" for irreversible actions so the accept button uses destructive contrast.', 'Keep confirmation messages concise and explicit about consequences.'],
    donts: ['Do not use ConfirmDialog for multi-field forms—use NDialogComponent instead.'],
    a11yUseCases: ['Announce urgent confirmation prompts via role="alertdialog" and aria-modal="true"', 'Trap focus cleanly and dismiss via Escape or Cancel'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus strictly within the confirmation dialog.' },
      { key: 'Escape', action: 'Dismisses the prompt and invokes reject("dismiss").' },
    ],
    ariaNotes: 'Uses role="alertdialog", aria-labelledby, aria-describedby, CdkTrapFocus, and SSR-safe browser-only CDK portal mounting.',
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
    usageCode: `import { NConfirmPopup, NConfirmationService } from '@neuralangular/angular-ui';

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
    specs: [
      { prop: 'key', type: 'string | undefined', defaultVal: 'undefined', description: 'Optional key to isolate multiple popup instances.' },
      { prop: 'position', type: "'top' | 'bottom' | 'left' | 'right'", defaultVal: "'bottom'", description: 'Preferred connected placement with automatic viewport flip.' },
      { prop: 'severity', type: "'info' | 'warning' | 'danger' | 'success'", defaultVal: "'warning'", description: 'Severity icon and accept button styling.' },
      { prop: 'dismissable', type: 'boolean', defaultVal: 'true', description: 'Closes popup when clicking outside.' },
    ],
    tokens: ['--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-color-warning'],
    classes: ['.n-confirm-popup', '.n-confirm-popup__content', '.n-confirm-popup__actions'],
    dos: ['Use ConfirmPopup for inline table row deletes or compact toolbar actions without dimming the whole page.'],
    donts: ['Use ConfirmDialog instead when the action impacts an entire workspace or needs full-screen attention.'],
    a11yUseCases: ['Anchor confirmation next to the user focus point with role="alertdialog"', 'Dismiss via Escape or clicking outside when dismissable is true'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Moves focus between Cancel and Confirm actions.' },
      { key: 'Escape', action: 'Dismisses the popup and calls reject("dismiss").' },
    ],
    ariaNotes: 'Resolves target elements SSR-safely without touching browser globals during server rendering.',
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
    specs: [
      { prop: 'visible', type: 'ModelSignal<boolean>', defaultVal: 'false', description: 'Two-way bound open state for declarative usage.' },
      { prop: 'header / description', type: 'string', defaultVal: 'undefined', description: 'Accessible heading and subtitle in the dialog header.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg' | 'xl' | 'fullscreen'", defaultVal: "'md'", description: 'Maps to --n-dialog-width-* tokens.' },
      { prop: 'position', type: 'NDialogPosition (9 positions)', defaultVal: "'center'", description: 'Global CDK overlay anchor.' },
      { prop: 'maximizable', type: 'boolean', defaultVal: 'false', description: 'Adds fullscreen toggle button to the header.' },
      { prop: 'modal / dismissableMask', type: 'boolean', defaultVal: 'true / true', description: 'Controls backdrop scrim, scroll blocking, and mask dismissal.' },
    ],
    tokens: ['--n-overlay-panel-bg', '--n-overlay-backdrop-bg', '--n-dialog-width-md', '--n-z-modal'],
    classes: ['.n-dialog', '.n-dialog--fullscreen', '.n-dialog__header', '.n-dialog__content', '.n-dialog__footer-slot'],
    dos: ['Use declarative <n-dialog [(visible)]> when modal state belongs directly to the parent template.'],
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
        codeGood: '<n-dialog [(visible)]="open" size="md"><n-stepper ... /></n-dialog>',
        codeBad: '<n-dialog [(visible)]="a"><n-dialog [(visible)]="b" /></n-dialog>',
      },
    ],
    a11yUseCases: ['Trap keyboard focus inside the modal while open', 'Support Escape dismissal and accessible aria-labelledby/aria-describedby links'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus within dialog controls via CdkTrapFocus.' },
      { key: 'Escape', action: 'Closes the dialog when closeOnEscape is enabled.' },
    ],
    ariaNotes: 'Supports both declarative <n-dialog [(visible)]> and imperative NDialogService.open(...) with single-emit afterClosed() completion.',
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
  position="right"
  size="md"
  header="Route Inspector"
>
  <p>Active SSR render mode & cache telemetry.</p>
  <div nDrawerFooter>
    <n-button variant="primary" (click)="inspectorOpen = false">Done</n-button>
  </div>
</n-drawer>`,
    specs: [
      { prop: 'visible', type: 'ModelSignal<boolean>', defaultVal: 'false', description: 'Two-way bound open state for declarative drawers.' },
      { prop: 'position', type: "'left' | 'right' | 'top' | 'bottom' | 'full'", defaultVal: "'right'", description: 'Viewport edge or full-screen overlay mode.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", defaultVal: "'md'", description: 'Maps to --n-drawer-width-* tokens (320px to 720px).' },
      { prop: 'modal / closable / dismissableMask', type: 'boolean', defaultVal: 'true', description: 'Controls backdrop scrim, close button, and mask dismissal.' },
    ],
    tokens: ['--n-overlay-panel-bg', '--n-drawer-width-md', '--n-z-modal', '--n-elevation-5'],
    classes: ['.n-drawer', '.n-drawer--left', '.n-drawer--top', '.n-drawer--bottom', '.n-drawer--full'],
    dos: ['Use drawers for secondary inspection, multi-field filters, or navigation without losing page context.'],
    donts: ['Avoid using wide drawers for simple yes/no confirmations—use NConfirmDialog or NConfirmPopup.'],
    a11yUseCases: ['Trap focus while modal drawer is open', 'Close with Escape and restore focus cleanly'],
    keyboard: [
      { key: 'Tab / Shift+Tab', action: 'Cycles focus within the open drawer surface.' },
      { key: 'Escape', action: 'Closes the drawer and emits hide / completes afterClosed().' },
    ],
    ariaNotes: 'Built on provideNeuralOverlay() with Angular CDK focus trapping and SSR-safe portal mounting.',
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
    specs: [
      { prop: 'open(component, config)', type: 'NDynamicDialogRef<TResult>', defaultVal: '—', description: 'Mounts a standalone Angular component or TemplateRef into CDK Overlay.' },
      { prop: 'N_DYNAMIC_DIALOG_DATA', type: 'InjectionToken<TData>', defaultVal: '—', description: 'Injected inside the dynamic component to read typed config.data.' },
      { prop: 'NDynamicDialogRef', type: 'Class<TResult>', defaultVal: '—', description: 'Provides close(result?) and single-emit afterClosed() Observable.' },
      { prop: 'config', type: 'NDynamicDialogConfig<TData>', defaultVal: '{}', description: 'Supports header, description, size, position, modal, maximizable, closable.' },
    ],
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
<n-popover #op position="bottom" [showCloseIcon]="true">
  <p>Streaming SSR · SWR 300s · Strict CSP Nonce</p>
</n-popover>`,
    specs: [
      { prop: 'toggle(event) / show(event) / hide()', type: 'Method', defaultVal: '—', description: 'Imperative methods on <n-popover #op> to anchor and toggle visibility.' },
      { prop: 'position / nPopoverPosition', type: "'top' | 'bottom' | 'left' | 'right'", defaultVal: "'bottom'", description: 'Connected overlay placement with viewport push.' },
      { prop: 'dismissable / showCloseIcon', type: 'boolean', defaultVal: 'true / false', description: 'Controls click-outside dismissal and optional close button.' },
      { prop: 'nPopoverTrigger', type: "'click' | 'hover' | 'focus'", defaultVal: "'click'", description: 'Trigger event when using the [nPopover] attribute directive.' },
    ],
    tokens: ['--n-popover-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-text-1'],
    classes: ['.n-popover', '.n-popover--declarative', '.n-popover__close', '.n-popover-overlay-panel'],
    dos: ['Use Popover for rich contextual inspection, quick filters, or share panels anchored to a button.'],
    donts: ['Use Tooltip instead for short non-interactive text hints.'],
    a11yUseCases: ['Render with role="dialog" and close cleanly on Escape or outside click', 'Keep trigger focus predictable when dismissing'],
    keyboard: [
      { key: 'Escape', action: 'Closes the open popover immediately.' },
    ],
    ariaNotes: 'Guarded by isPlatformBrowser() so server-side renders produce zero DOM side effects.',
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
    specs: [
      { prop: 'nTooltip', type: 'string', defaultVal: "''", description: 'Text content displayed inside the tooltip bubble.' },
      { prop: 'nTooltipPosition', type: "'top' | 'bottom' | 'left' | 'right'", defaultVal: "'top'", description: 'Preferred placement and arrow direction.' },
      { prop: 'nTooltipEvent', type: "'both' | 'hover' | 'focus'", defaultVal: "'both'", description: 'Interaction trigger mode (use focus for form inputs).' },
      { prop: 'nTooltipShowDelay / nTooltipHideDelay', type: 'number (ms)', defaultVal: '120 / 80', description: 'Debounce timing before attaching or detaching overlay.' },
      { prop: 'nTooltipDisabled', type: 'boolean', defaultVal: 'false', description: 'Suppresses tooltip display when true.' },
    ],
    tokens: ['--n-tooltip-bg', '--n-border-2', '--n-text-1'],
    classes: ['.n-tooltip', '.n-tooltip--top', '.n-tooltip--bottom', '.n-tooltip__arrow'],
    dos: ['Keep tooltip copy short (under 10 words) and supplemental rather than essential.'],
    donts: ['Never place clickable buttons or links inside a tooltip—use NPopoverComponent instead.'],
    a11yUseCases: ['Link host element to active tooltip via automatic aria-describedby', 'Allow dismissing hover/focus tooltips with Escape (WCAG 1.4.13)'],
    keyboard: [
      { key: 'Tab', action: 'Reveals tooltip on focus when nTooltipEvent is "both" or "focus".' },
      { key: 'Escape', action: 'Dismisses the visible tooltip without moving focus.' },
    ],
    ariaNotes: 'Attaches role="tooltip" in Angular CDK Overlay only in the browser, keeping SSR HTML deterministic.',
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
    specs: [
      { prop: 'severity', type: "'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast' | 'warning' | 'danger'", defaultVal: "'info'", description: 'Semantic visual tone and ARIA urgency (warn/error use role="alert").' },
      { prop: 'variant', type: "'filled' | 'outlined' | 'simple'", defaultVal: "'filled'", description: 'Surface treatment: tonal fill, border-only outline, or borderless inline text.' },
      { prop: 'size', type: "'small' | 'normal' | 'large' | 'sm' | 'md' | 'lg'", defaultVal: "'normal'", description: 'Padding, typography scale, and icon dimension.' },
      { prop: 'text', type: 'string | undefined', defaultVal: 'undefined', description: 'Optional plain-text content (alternative to projected <ng-content>).' },
      { prop: 'icon', type: 'NIconName | undefined', defaultVal: 'auto by severity', description: 'Overrides the default Lucide icon (circle-check, info, alert-circle, circle-x).' },
      { prop: 'showIcon', type: 'boolean', defaultVal: 'true', description: 'Shows or hides the leading severity icon.' },
      { prop: 'closable', type: 'boolean', defaultVal: 'false', description: 'Displays a dismiss button that plays exit animation and emits (close).' },
      { prop: 'life', type: 'number | undefined', defaultVal: 'undefined', description: 'Optional auto-dismiss timeout in milliseconds (runs only in browser).' },
      { prop: 'close', type: 'OutputEmitterRef<void>', defaultVal: '—', description: 'Emitted after the message completes its exit animation.' },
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
    <n-toast position="top-right" />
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
          'Anchor toasts to top-left, top-center, top-right, bottom-left, bottom-center, bottom-right, or center. Use the key attribute to isolate multiple toast regions in one app.',
        lang: 'typescript',
        code: `<!-- Shell template -->
<n-toast position="top-right" key="global" />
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
  position: 'bottom-right',
  duration: 4000,
});

toast.error('Rate limit exceeded on /api/chat.', {
  title: '429 Too Many Requests',
  sticky: true,
});`,
      },
    ],
    specs: [
      { prop: 'position', type: "'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center' | 'center'", defaultVal: "'top-right'", description: 'Viewport corner or edge anchor (also controls directional slide-in animation).' },
      { prop: 'key', type: 'string | undefined', defaultVal: 'undefined', description: 'Filters NMessageService messages targeting this specific container.' },
      { prop: 'life', type: 'number (ms)', defaultVal: '3000', description: 'Default auto-dismiss timeout unless overridden per message or sticky: true.' },
      { prop: 'closable', type: 'boolean', defaultVal: 'true', description: 'Displays close button on each toast item.' },
      { prop: 'preventOpenDuplicates', type: 'boolean', defaultVal: 'false', description: 'Ignores incoming messages matching an already-open toast severity, summary, and detail.' },
      { prop: 'baseZIndex', type: 'number', defaultVal: '0 (uses --n-z-toast: 500)', description: 'Optional explicit z-index override for custom stacking contexts.' },
      { prop: 'onClose', type: 'OutputEmitterRef<NToastMessage>', defaultVal: '—', description: 'Emitted after a toast finishes its exit animation.' },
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
      'Mount one global <n-toast position="top-right" /> in your root shell so route transitions never clip notifications.',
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
    specs: [
      { prop: 'multiple', type: 'boolean', defaultVal: 'false', description: 'Allows more than one NAccordionTab to remain open concurrently.' },
      { prop: 'header (NAccordionTab)', type: 'string', defaultVal: "''", description: 'Section header title inside the collapsible trigger.' },
      { prop: 'icon (NAccordionTab)', type: 'NIconName | undefined', defaultVal: 'undefined', description: 'Optional leading Lucide icon.' },
      { prop: 'selected (NAccordionTab)', type: 'boolean', defaultVal: 'false', description: 'Initial or controlled expanded state of the tab.' },
      { prop: 'disabled (NAccordionTab)', type: 'boolean', defaultVal: 'false', description: 'Prevents toggling the section.' },
    ],
    tokens: ['--n-surface-1', '--n-border-subtle', '--n-radius-lg', '--n-text-1', '--n-text-2'],
    classes: ['.n-accordion', '.n-accordion-tab', '.n-accordion-tab--selected'],
    dos: ['Use Accordions to progressively disclose dense documentation, FAQs, or inspector groups.'],
    donts: ['Avoid nesting accordions inside other accordions—use NTree or NPanel instead.'],
    a11yUseCases: ['Expand and collapse sections using Enter or Space', 'Communicate expanded state clearly with aria-expanded'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus between accordion tab headers.' },
      { key: 'Enter / Space', action: 'Toggles the focused section open or closed.' },
    ],
    ariaNotes: 'Renders deterministic SSR markup with pure component state and accessible button triggers.',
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
    specs: [
      { prop: 'variant', type: "'default' | 'primary' | 'accent' | 'flat'", defaultVal: "'default'", description: 'Surface and border emphasis.' },
      { prop: 'interactive', type: 'boolean', defaultVal: 'false', description: 'Enables hover elevation and gradient border shift.' },
    ],
    tokens: ['--n-surface-1', '--n-surface-2', '--n-border-1', '--n-gradient-border', '--n-radius-lg'],
    classes: ['.n-card', '.n-card--interactive', '.n-card__header', '.n-card__content', '.n-card__footer'],
    dos: ['Group related metadata, status, and actions into one scannable card surface.'],
    donts: ['Do not nest multiple clickable controls inside an interactive link card.'],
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
    specs: [
      { prop: 'layout', type: "'horizontal' | 'vertical'", defaultVal: "'horizontal'", description: 'Divider orientation and ARIA aria-orientation value.' },
      { prop: 'type', type: "'solid' | 'dashed' | 'dotted'", defaultVal: "'solid'", description: 'CSS border stroke style.' },
      { prop: 'align', type: "'left' | 'center' | 'right' | 'top' | 'bottom'", defaultVal: "'center'", description: 'Position of projected content along the divider.' },
    ],
    tokens: ['--n-border-1', '--n-text-3', '--n-space-4'],
    classes: ['.n-divider', '.n-divider--horizontal', '.n-divider--vertical', '.n-divider--dashed', '.n-divider--dotted', '.n-divider__content'],
    dos: ['Use dividers sparingly to separate distinct logical groups when spacing alone is insufficient.'],
    donts: ['Avoid placing dividers between every list item if zebra contrast or spacing already creates clarity.'],
    a11yUseCases: ['Expose role="separator" and aria-orientation cleanly to assistive technologies'],
    keyboard: [
      { key: 'None', action: 'Purely presentational/structural separator; skipped during keyboard tabbing.' },
    ],
    ariaNotes: '100% SSR-safe pure CSS component with role="separator" and dynamic aria-orientation.',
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
    specs: [
      { prop: 'legend', type: 'string | undefined', defaultVal: 'undefined', description: 'Text caption rendered inside the native <legend> pill.' },
      { prop: 'icon', type: 'NIconName | undefined', defaultVal: 'undefined', description: 'Optional Lucide icon displayed next to the legend.' },
      { prop: 'toggleable', type: 'boolean', defaultVal: 'false', description: 'Turns the legend into an accessible collapse/expand button.' },
      { prop: 'collapsed', type: 'ModelSignal<boolean>', defaultVal: 'false', description: 'Two-way bound collapsed state.' },
      { prop: 'afterToggle', type: 'OutputEmitterRef<boolean>', defaultVal: '—', description: 'Emits the new collapsed boolean on toggle.' },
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
    ariaNotes: 'Uses pure CSS grid-template-rows animation that collapses cleanly under prefers-reduced-motion: reduce.',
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
    specs: [
      { prop: 'header / subheader', type: 'string | undefined', defaultVal: 'undefined', description: 'Title and subtitle rendered in the panel header.' },
      { prop: 'icon', type: 'NIconName | undefined', defaultVal: 'undefined', description: 'Optional leading Lucide icon rendered in a tinted badge.' },
      { prop: 'variant', type: "'default' | 'outlined' | 'elevated'", defaultVal: "'default'", description: 'Surface elevation and border emphasis.' },
      { prop: 'toggleable', type: 'boolean', defaultVal: 'false', description: 'Renders a header chevron button to smoothly collapse the panel.' },
      { prop: 'collapsed', type: 'ModelSignal<boolean>', defaultVal: 'false', description: 'Two-way bound collapsed state.' },
      { prop: 'afterToggle', type: 'OutputEmitterRef<boolean>', defaultVal: '—', description: 'Emits the updated collapsed boolean.' },
    ],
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
    ariaNotes: 'Zero browser globals; smooth GPU-friendly grid-row collapse with automatic reduced-motion fallback.',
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
    specs: [
      { prop: 'orientation', type: "'vertical' | 'horizontal' | 'both'", defaultVal: "'vertical'", description: 'Controls overflow-x and overflow-y axes.' },
      { prop: 'height / maxHeight / width', type: 'string | undefined', defaultVal: 'undefined', description: 'Explicit CSS viewport dimensions (e.g. "240px", "50vh").' },
      { prop: 'scrollbarSize', type: "'thin' | 'md'", defaultVal: "'thin'", description: 'Scrollbar track width (6px or 10px).' },
      { prop: 'bordered / padded', type: 'boolean', defaultVal: 'true / true', description: 'Toggles container border and inner spacing.' },
      { prop: 'ariaLabel', type: 'string', defaultVal: "'Scrollable content'", description: 'Accessible label for role="region".' },
    ],
    tokens: ['--n-surface-1', '--n-border-1', '--n-color-primary-bright', '--n-focus-ring', '--n-radius-lg'],
    classes: ['.n-scroll-area', '.n-scroll-area--vertical', '.n-scroll-area--horizontal', '.n-scroll-area--both', '.n-scroll-area--md'],
    dos: ['Always provide a descriptive ariaLabel when wrapping logs, tables, or long lists in NScrollArea.'],
    donts: ['Avoid nesting multiple vertical scroll areas inside one another to prevent scroll trapping.'],
    a11yUseCases: ['Focus the scroll container via Tab (tabindex="0") and scroll using Arrow / PageUp / PageDown keys'],
    keyboard: [
      { key: 'Tab', action: 'Focuses the scrollable region with a visible focus ring.' },
      { key: 'Arrow keys / PageUp / PageDown', action: 'Scrolls content smoothly along enabled axes.' },
    ],
    ariaNotes: '100% CSS-driven with zero ResizeObserver or DOM measurement hacks, making it completely deterministic under SSR.',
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
    specs: [
      { prop: 'layout', type: "'horizontal' | 'vertical'", defaultVal: "'horizontal'", description: 'Split axis and gutter cursor direction.' },
      { prop: 'size', type: 'ModelSignal<number>', defaultVal: '50', description: 'Two-way bound percentage size of the first pane.' },
      { prop: 'minSize / maxSize', type: 'number (%)', defaultVal: '15 / 85', description: 'Clamped minimum and maximum percentage bounds.' },
      { prop: 'gutterSize', type: 'number (px)', defaultVal: '6', description: 'Interactive drag handle thickness in pixels.' },
      { prop: 'step', type: 'number (%)', defaultVal: '5', description: 'Percentage increment when resizing with keyboard arrows.' },
      { prop: 'resizeEnd', type: 'OutputEmitterRef<NSplitterResizeEvent>', defaultVal: '—', description: 'Emits { sizes: [first, second] } after drag or keyboard resize.' },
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
    ariaNotes: 'Uses Pointer Capture directly on the gutter handle with zero global document listeners (0 SSR audit warnings). Also complements NSplitView.',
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
    specs: [
      { prop: 'activeStep', type: 'number', defaultVal: '0', description: 'Zero-based index of the active step.' },
      { prop: 'label (NStep)', type: 'string', defaultVal: "''", description: 'Step caption rendered below the progress circle.' },
      { prop: 'icon / activeIcon / completedIcon (NStep)', type: 'NIconName', defaultVal: 'per step', description: 'Lucide icons shown for upcoming, active, and completed states.' },
    ],
    tokens: ['--n-color-success', '--n-progress-fill-primary', '--n-surface-2', '--n-gradient-border-primary'],
    classes: ['.n-stepper', '.n-stepper__step--completed', '.n-stepper__step--active', '.n-stepper__connector', '.n-stepper__content'],
    dos: ['Use NStepper for linear multi-step onboarding, deployment wizards, or AI pipeline stages.'],
    donts: ['Use NTabs instead when users can freely jump between independent views in any order.'],
    a11yUseCases: ['Convey completed, current, and remaining step status clearly', 'Render active step panel with role="tabpanel"'],
    keyboard: [
      { key: 'Tab', action: 'Moves through controls and Next/Back buttons inside the active step panel.' },
    ],
    ariaNotes: 'Renders deterministic SSR step markup with role="tablist", role="tab", aria-selected, and role="tabpanel".',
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
    ],
    sourceDir: 'packages/ui/src/tabs',
    usageCode: `import { NTabs, NTabItem, NTabPanel } from '@neuralangular/angular-ui';

<n-tabs [value]="tab()" (valueChange)="tab.set($event)" variant="line">
  <n-tab-item value="overview" label="Overview" icon="info" />
  <n-tab-item value="routes" label="Routes" icon="link" badge="14" />
  <n-tab-item value="security" label="Security" icon="shield" />
</n-tabs>

<n-tab-panel value="overview" [activeValue]="tab()">Overview content…</n-tab-panel>
<n-tab-panel value="routes" [activeValue]="tab()">Routes content…</n-tab-panel>
<n-tab-panel value="security" [activeValue]="tab()">Security content…</n-tab-panel>`,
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
    specs: [
      { prop: 'value', type: 'string', defaultVal: "''", description: 'Selected tab key (or bound via formControlName).' },
      { prop: 'variant', type: "'line' | 'pill'", defaultVal: "'line'", description: 'Bottom indicator underline or floating pill bar.' },
      { prop: 'size', type: "'sm' | 'md'", defaultVal: "'md'", description: 'Tab button height (34px or 40px).' },
      { prop: 'valueChange', type: 'OutputEmitterRef<string>', defaultVal: '—', description: 'Emitted when the user activates a tab item.' },
      { prop: 'label / icon / badge / disabled (NTabItem)', type: 'inputs', defaultVal: '—', description: 'Per-tab label, Lucide icon, count badge, and disabled state.' },
    ],
    tokens: ['--n-color-primary-bright', '--n-gradient-primary-secondary', '--n-surface-2', '--n-border-1'],
    classes: ['.n-tabs', '.n-tabs--pill', '.n-tab-item', '.n-tab-item--selected', '.n-tab-panel'],
    dos: ['Keep tab labels concise (1–2 words) so tabs stay single-line without awkward wrapping.'],
    donts: ['Do not use tabs for sequential multi-step wizards—use NStepper instead.'],
    a11yUseCases: ['Expose role="tablist", role="tab", aria-selected, and role="tabpanel"', 'Preserve high-contrast focus-visible rings on every tab button'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus between enabled tab items.' },
      { key: 'Enter / Space', action: 'Activates the focused tab and reveals its NTabPanel.' },
    ],
    ariaNotes: 'Implements ControlValueAccessor with automatic touched tracking on focusout and smooth n-fade-in panel transitions.',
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
    specs: [
      { prop: 'density', type: "'comfortable' | 'compact'", defaultVal: "'comfortable'", description: 'Header height preset (52px vs 48px).' },
      { prop: 'bordered', type: 'boolean', defaultVal: 'true', description: 'Displays a subtle bottom hairline divider.' },
      { prop: 'sticky', type: 'boolean', defaultVal: 'false', description: 'Sticks the toolbar to the viewport top using --n-z-sticky.' },
    ],
    tokens: ['--n-toolbar-bg', '--n-toolbar-border', '--n-z-sticky', '--n-space-5'],
    classes: ['.n-toolbar', '.n-toolbar--compact', '.n-toolbar--bordered', '.n-toolbar--sticky', '.n-toolbar__start', '.n-toolbar__center', '.n-toolbar__end'],
    dos: ['Group creation/navigation controls in [nToolbarStart], title/status in [nToolbarCenter], and primary CTA in [nToolbarEnd].'],
    donts: ['Avoid overcrowding toolbars with more than 4–5 primary controls; move secondary actions into NSplitButton or NPopoverComponent.'],
    a11yUseCases: ['Group action controls semantically inside <header role="toolbar">', 'Stack gracefully on mobile viewports under 700px'],
    keyboard: [
      { key: 'Tab', action: 'Moves cleanly across projected buttons and controls from start to end.' },
    ],
    ariaNotes: '100% SSR-safe layout primitive using native <header role="toolbar"> and responsive CSS Grid.',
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
  { icon: 'home', url: '/' },
  { label: 'Projects', url: '/projects' },
  { label: 'Edge Deployment' },
];

<n-breadcrumb [items]="items" separator="chevron" [activeGradient]="true" />`,
    specs: [
      { prop: 'items', type: 'NBreadcrumbItem[] (required)', defaultVal: '—', description: 'Ordered trail segments with label, icon, url, and disabled flags.' },
      { prop: 'separator', type: "'chevron' | 'slash' | 'dot'", defaultVal: "'chevron'", description: 'Visual divider rendered between ancestor segments.' },
      { prop: 'activeGradient', type: 'boolean', defaultVal: 'false', description: 'Applies primary gradient text treatment to the final active segment.' },
      { prop: 'itemClick', type: 'OutputEmitterRef<{ item, index, event }>', defaultVal: '—', description: 'Emitted when an ancestor segment is clicked.' },
    ],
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
    <n-command-palette-item icon="zap" shortcut="⌘D">Deploy to Vercel</n-command-palette-item>
    <n-command-palette-item icon="shield" shortcut="⌘V">Run Canary Verify</n-command-palette-item>
  </n-command-palette-group>
</n-command-palette>`,
    specs: [
      { prop: 'placeholder', type: 'string', defaultVal: "'Search commands…'", description: 'Input placeholder inside the search bar.' },
      { prop: 'itemSelect', type: 'OutputEmitterRef<NCommandPaletteItemClickEvent>', defaultVal: '—', description: 'Emitted when the user activates an item via click or Enter.' },
    ],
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
    ariaNotes: 'The search field is a combobox that announces the active option.',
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
    specs: [
      { prop: 'model', type: 'readonly NMenuItem[]', defaultVal: '[]', description: 'Tree of items with label, icon, shortcut, danger, separator, and nested items.' },
      { prop: 'show(event: MouseEvent)', type: 'Method', defaultVal: '—', description: 'Prevents native menu and opens CDK overlay at (clientX, clientY).' },
      { prop: 'showAt(x, y) / hide()', type: 'Method', defaultVal: '—', description: 'Programmatically opens at coordinates or closes with exit animation.' },
      { prop: 'itemSelect', type: 'OutputEmitterRef<NMenuItem>', defaultVal: '—', description: 'Emitted when a leaf menu item is activated.' },
    ],
    tokens: ['--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-overlay-panel-shadow', '--n-color-danger'],
    classes: ['.n-context-menu', '.n-context-menu__item', '.n-context-menu__submenu', '.n-context-menu__item--danger'],
    dos: ['Use ContextMenu for power-user row actions in tables, canvas workspaces, and file trees.'],
    donts: ['Never hide the only way to reach a critical action inside a right-click menu; provide a visible button too.'],
    a11yUseCases: ['Render with role="menu" and role="menuitem" plus aria-haspopup/aria-expanded on submenus', 'Dismiss cleanly with Escape or clicking outside'],
    keyboard: [
      { key: 'Escape', action: 'Closes the open context menu immediately with animated exit.' },
      { key: 'Tab / Enter', action: 'Focuses and executes items inside the menu.' },
    ],
    ariaNotes: 'Uses Angular CDK FlexibleConnectedPositionStrategy({ x, y }) guarded by isPlatformBrowser() for full SSR safety.',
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
    ],
    sourceDir: 'packages/ui/src/dock',
    usageCode: `import { NDock, type NDockItem } from '@neuralangular/angular-ui';

items: NDockItem[] = [
  { label: 'Home', icon: 'home', active: true },
  { label: 'Security', icon: 'shield' },
  { label: 'AI Studio', icon: 'sparkles', active: true },
];

<n-dock [model]="items" position="bottom" (itemSelect)="launch($event)" />`,
    specs: [
      { prop: 'model', type: 'readonly NDockItem[]', defaultVal: '[]', description: 'Dock entries with label, icon, active dot, disabled, and command.' },
      { prop: 'position', type: "'bottom' | 'top' | 'left' | 'right'", defaultVal: "'bottom'", description: 'Edge orientation controlling layout axis and magnification lift direction.' },
      { prop: 'itemSelect', type: 'OutputEmitterRef<NDockItem>', defaultVal: '—', description: 'Emitted when a dock launcher button is clicked.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-overlay-panel-border', '--n-ease-spring', '--n-glow-primary-xs'],
    classes: ['.n-dock', '.n-dock__item--hovered', '.n-dock__item--neighbor', '.n-dock__btn', '.n-dock__dot'],
    dos: ['Use NDock in creative studios, media editors, or floating tool palettes with 4–8 distinct icon destinations.'],
    donts: ['Avoid placing 15+ icons in one dock—group secondary tools inside a submenu or command menu.'],
    a11yUseCases: ['Supply descriptive aria-label on every icon-only dock launcher', 'Disable magnification transforms automatically under prefers-reduced-motion: reduce'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus across dock items and reveals each item tooltip.' },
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
    usageCode: `import { NMegaMenu, type NMegaMenuItem } from '@neuralangular/angular-ui';

<n-mega-menu [model]="megaItems" orientation="horizontal">
  <strong nMegaMenuStart>Neural</strong>
  <n-button nMegaMenuEnd variant="primary" size="sm">Deploy</n-button>
</n-mega-menu>`,
    specs: [
      { prop: 'model', type: 'readonly NMegaMenuItem[]', defaultVal: '[]', description: 'Root triggers with multi-column { label, items } grids.' },
      { prop: 'orientation', type: "'horizontal' | 'vertical'", defaultVal: "'horizontal'", description: 'Horizontal top bar or vertical rail with side-opening panels.' },
      { prop: 'initialOpenIndex', type: 'number | null', defaultVal: 'null', description: 'Optional initially expanded root index.' },
      { prop: 'itemSelect', type: 'OutputEmitterRef<NMenuItem>', defaultVal: '—', description: 'Emitted when a child column link is selected.' },
    ],
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-z-overlay'],
    classes: ['.n-mega-menu', '.n-mega-menu--vertical', '.n-mega-menu__panel', '.n-mega-menu__grid'],
    dos: ['Use MegaMenu when top-level navigation categories hold 2–4 distinct columns of grouped links.'],
    donts: ['Use NMenubar instead for simple single-column dropdowns.'],
    a11yUseCases: ['Expose role="menubar", aria-haspopup="menu", and aria-expanded on root triggers', 'Close active mega panel cleanly via Escape'],
    keyboard: [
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
    specs: [
      { prop: 'model', type: 'readonly NMenuItem[]', defaultVal: '[]', description: 'Flat or grouped menu items with icon, badge, shortcut, danger, and separator.' },
      { prop: 'popup', type: 'boolean', defaultVal: 'false', description: 'Renders inside an animated CDK Overlay anchored to the trigger when true.' },
      { prop: 'position', type: "'top' | 'bottom' | 'left' | 'right'", defaultVal: "'bottom'", description: 'Connected overlay placement in popup mode.' },
      { prop: 'toggle / show / hide', type: 'Methods', defaultVal: '—', description: 'Imperative popup controls on #menu template reference.' },
    ],
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-border-1', '--n-color-primary-alpha-10', '--n-color-danger'],
    classes: ['.n-menu', '.n-menu--popup', '.n-menu__item', '.n-menu__item--active', '.n-menu__item--danger'],
    dos: ['Use [popup]="true" for overflow action menus triggered from buttons or table rows.'],
    donts: ['Use NTieredMenu when you need multi-level nested flyout submenus.'],
    a11yUseCases: ['Render semantic role="menu", role="group", role="separator", and role="menuitem"', 'Dismiss popup mode cleanly via Escape or outside click'],
    keyboard: [
      { key: 'Tab / Enter', action: 'Navigates and activates menu items.' },
      { key: 'Escape', action: 'Closes popup menu with animated exit.' },
    ],
    ariaNotes: 'Shares the unified NMenuItem interface across NMenu, NContextMenu, NMenubar, and NTieredMenu.',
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
    specs: [
      { prop: 'model', type: 'readonly NMenuItem[]', defaultVal: '[]', description: 'Top-level links and nested dropdown submenu arrays.' },
      { prop: 'initialOpenIndex', type: 'number | null', defaultVal: 'null', description: 'Optional index of an initially open submenu.' },
      { prop: 'itemSelect', type: 'OutputEmitterRef<NMenuItem>', defaultVal: '—', description: 'Emitted when any item or submenu command is activated.' },
    ],
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-border-1', '--n-z-overlay'],
    classes: ['.n-menubar', '.n-menubar__trigger', '.n-menubar__dropdown', '.n-menubar__subitem'],
    dos: ['Use NMenubar for top-level desktop application bars with 3–6 primary categories and a right-aligned CTA.'],
    donts: ['Use NSidebar instead when an application has deep multi-section navigation hierarchies.'],
    a11yUseCases: ['Expose role="menubar", role="menu", and aria-expanded on dropdown triggers', 'Close open dropdowns via Escape'],
    keyboard: [
      { key: 'Enter / Space', action: 'Toggles the focused top-level dropdown or activates a direct link.' },
      { key: 'Escape', action: 'Closes any open dropdown menu.' },
    ],
    ariaNotes: '100% SSR-safe navigation bar with zero direct browser global dependencies.',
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
    specs: [
      { prop: 'variant', type: "'default' | 'floating'", defaultVal: "'default'", description: 'Full-height docked rail or floating rounded card sidebar.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Maps to --n-sidebar-width-{sm,md,lg} tokens.' },
      { prop: 'collapsed', type: 'boolean', defaultVal: 'false', description: 'Compacts sidebar width to 76px icon rail.' },
      { prop: 'ariaLabel', type: 'string', defaultVal: "'Main navigation'", description: 'Accessible label for the outer <nav> landmark.' },
    ],
    tokens: ['--n-bg-base', '--n-sidebar-border', '--n-sidebar-width-md', '--n-gradient-primary-secondary'],
    classes: ['.n-sidebar', '.n-sidebar--floating', '.n-sidebar--collapsed', '.n-sidebar-item--active'],
    dos: ['Organize persistent dashboard navigation into 2–4 concise NSidebarSection groups.'],
    donts: ['Use NDrawerComponent instead for temporary mobile or overlay navigation sheets.'],
    a11yUseCases: ['Expose <nav aria-label="Main navigation"> and aria-current="page" on active items'],
    keyboard: [
      { key: 'Tab', action: 'Traverses sidebar links and buttons sequentially.' },
      { key: 'Enter', action: 'Navigates to or activates the focused sidebar item.' },
    ],
    ariaNotes: '100% SSR-safe layout landmark with responsive stacking below 860px.',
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
    usageCode: `import { NTieredMenu, type NMenuItem } from '@neuralangular/angular-ui';

<!-- Inline nested flyouts -->
<n-tiered-menu [model]="tieredItems" />

<!-- Popup tiered menu -->
<n-button (click)="tm.toggle($event)">Regions</n-button>
<n-tiered-menu #tm [popup]="true" [model]="tieredItems" />`,
    specs: [
      { prop: 'model', type: 'readonly NMenuItem[]', defaultVal: '[]', description: 'Recursive NMenuItem tree supporting arbitrary nesting depth.' },
      { prop: 'popup', type: 'boolean', defaultVal: 'false', description: 'Attaches inside an animated CDK Overlay when triggered.' },
      { prop: 'initialOpenPath', type: 'string | null', defaultVal: 'null', description: 'Optional dot-delimited path (e.g. "0.0") to pre-open nested levels.' },
      { prop: 'toggle / show / hide', type: 'Methods', defaultVal: '—', description: 'Controls popup visibility cleanly with exit animations.' },
    ],
    tokens: ['--n-surface-1', '--n-overlay-panel-bg', '--n-overlay-panel-border', '--n-z-overlay'],
    classes: ['.n-tiered-menu', '.n-tiered-menu--popup', '.n-tiered-menu__flyout', '.n-tiered-menu__item--open'],
    dos: ['Use NTieredMenu when hierarchical actions exceed 1 level of nesting without needing full-width MegaMenu grids.'],
    donts: ['Avoid nesting deeper than 3 levels to keep pointer hover ergonomics comfortable.'],
    a11yUseCases: ['Expose aria-haspopup="menu" and aria-expanded on every parent node', 'Dismiss popup mode cleanly with Escape or outside click'],
    keyboard: [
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
  <n-avatar initials="EV" variant="primary" size="lg" status="online" />
  <strong>Dr. Elena Vance</strong>
</article>

<article nAnimateOnScroll enterClass="n-anim-zoom-in n-duration-700 n-delay-200" leaveClass="n-anim-zoom-out" [once]="false">
  <n-avatar initials="KS" variant="secondary" size="lg" status="online" />
  <strong>Dr. Kenji Sato</strong>
</article>

<article nAnimateOnScroll enterClass="n-anim-zoom-in n-duration-700 n-delay-300" leaveClass="n-anim-zoom-out" [once]="false">
  <n-avatar initials="AO" variant="success" size="lg" status="online" />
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
    specs: [
      { prop: 'enterClass', type: 'string', defaultVal: "'n-anim-slide-up'", description: 'Space-separated CSS animation & timing modifier classes added on viewport entry.' },
      { prop: 'leaveClass', type: 'string | undefined', defaultVal: 'undefined', description: 'Optional CSS exit classes applied when leaving the root (requires once="false").' },
      { prop: 'threshold', type: 'number', defaultVal: '0.15', description: 'Intersection ratio (0..1) required to trigger reveal.' },
      { prop: 'rootMargin', type: 'string', defaultVal: "'0px 0px -36px 0px'", description: 'CSS margin expanding or shrinking the root intersection box.' },
      { prop: 'once', type: 'boolean', defaultVal: 'true', description: 'Disconnects the observer after first entry when true; loops enter/leave when false.' },
      { prop: 'scrollRoot', type: 'HTMLElement | string | null', defaultVal: 'null', description: 'Custom scroll container ref, CSS selector, "@closest-scroll", or null for browser viewport.' },
      { prop: 'initialHidden', type: 'boolean', defaultVal: 'true', description: 'Applies opacity: 0 until first intersection (automatically bypassed on reduced-motion).' },
      { prop: 'entered / left', type: 'OutputEmitterRef<void>', defaultVal: '—', description: 'Lifecycle outputs emitted on intersection state transitions.' },
      { prop: 'intersectionRatio', type: 'OutputEmitterRef<number>', defaultVal: '—', description: 'Emits the measured 2-decimal IntersectionObserver ratio (0..1).' },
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

<input nAutoFocus [nAutoFocusDelay]="0" placeholder="Ready to type..." />`,
    specs: [
      { prop: 'nAutoFocus', type: 'boolean | ""', defaultVal: 'true', description: 'Enables or disables automatic focus on mount.' },
      { prop: 'nAutoFocusDelay', type: 'number', defaultVal: '0', description: 'Optional delay in ms before focusing (useful inside animated dialogs).' },
    ],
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
    ],
    sourceDir: 'packages/ui/src/avatar',
    usageCode: `import { NAvatar, NAvatarGroup } from '@neuralangular/angular-ui';

<n-avatar initials="AR" variant="primary" size="md" status="online" />

<n-avatar-group [max]="3">
  <n-avatar initials="AR" variant="primary" />
  <n-avatar initials="MS" variant="secondary" />
  <n-avatar initials="KL" variant="success" />
</n-avatar-group>`,
    specs: [
      { prop: 'src / alt', type: 'string', defaultVal: 'undefined', description: 'Image URL and accessible alternate text with automatic initials fallback.' },
      { prop: 'initials / icon', type: 'string / NIconName', defaultVal: 'undefined', description: 'Fallback initials or Lucide icon when no photo is provided.' },
      { prop: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'", defaultVal: "'md'", description: 'Avatar diameter token scale.' },
      { prop: 'shape', type: "'circle' | 'rounded' | 'square'", defaultVal: "'circle'", description: 'Corner radius profile.' },
      { prop: 'status', type: "'online' | 'offline' | 'busy' | 'away'", defaultVal: 'undefined', description: 'Optional presence dot indicator.' },
    ],
    tokens: ['--n-surface-2', '--n-color-primary', '--n-color-success', '--n-radius-full'],
    classes: ['.n-avatar', '.n-avatar--circle', '.n-avatar__status', '.n-avatar-group'],
    dos: ['Always supply meaningful alt text or initials so avatars remain informative when images fail to load.'],
    donts: ['Avoid cramming more than 2–3 characters into initials.'],
    a11yUseCases: ['Render descriptive alt text for portraits and aria-label for initials-only avatars'],
    keyboard: [{ key: '—', action: 'Decorative or identity display element unless wrapped in a button.' }],
    ariaNotes: 'Gracefully falls back to initials or icon on image load error without breaking layout.',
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
    ],
    sourceDir: 'packages/ui/src/badge',
    usageCode: `import { NBadge } from '@neuralangular/angular-ui';

<n-badge variant="success">Verified</n-badge>
<n-badge variant="warning">Strict</n-badge>
<n-badge variant="danger">Blocked</n-badge>`,
    specs: [
      { prop: 'variant', type: "'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'gemini'", defaultVal: "'primary'", description: 'Semantic color role.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Pill density.' },
      { prop: 'dot', type: 'boolean', defaultVal: 'false', description: 'Shows a leading live status dot.' },
    ],
    tokens: ['--n-color-success', '--n-color-warning', '--n-color-danger', '--n-radius-full'],
    classes: ['.n-badge', '.n-badge--success', '.n-badge--warning', '.n-badge--danger'],
    dos: ['Use concise 1–2 word status text alongside meaningful semantic color.'],
    donts: ['Never rely on color alone without clear status text.'],
    a11yUseCases: ['Ensure sufficient text contrast on tinted semantic surfaces'],
    keyboard: [{ key: '—', action: 'Non-interactive status indicator.' }],
    ariaNotes: 'Renders inline semantic text readable directly by screen readers.',
  },
  {
    slug: 'bind',
    name: 'Bind',
    symbol: 'NBindDirective',
    selector: '[nBind]',
    category: 'Misc',
    summary: 'Dynamic attribute, class, inline style, and DOM event binder directive powered by Angular Renderer2.',
    heroTone: 'cyan',
    badge: 'New',
    storybookPath: sb('/docs/misc-bind--docs'),
    liveHeight: 300,
    liveStories: [{ label: 'Dynamic Binding', id: 'misc-bind--basic' }],
    sourceDir: 'packages/ui/src/bind',
    usageCode: `import { NBindDirective, type NBindValue } from '@neuralangular/angular-ui';

readonly attrs: NBindValue = {
  attrs: { 'data-region': 'eu-west-1', 'aria-live': 'polite' },
  class: ['n-surface-card', 'n-hover-lift'],
  style: { borderColor: 'var(--n-color-primary-bright)' },
  on: { click: () => this.inspect() },
};

<div [nBind]="attrs">Bound host element</div>`,
    specs: [
      { prop: 'nBind', type: 'NBindValue | null | undefined', defaultVal: 'undefined', description: 'Declarative map of attrs, class, style, and on event listeners.' },
    ],
    tokens: ['--n-border-2', '--n-surface-1'],
    classes: ['(dynamic user-supplied classes)'],
    dos: ['Use when forwarding dynamic pass-through attributes, telemetry data-* flags, or headless hook bindings onto host elements.'],
    donts: ['Prefer standard Angular template bindings for static single-property bindings.'],
    a11yUseCases: ['Cleanly removes stale ARIA attributes and unregisters event listeners when inputs update or destroy'],
    keyboard: [{ key: '—', action: 'Supports any keyboard event via the `on` listener map.' }],
    ariaNotes: 'Uses Angular Renderer2 so attributes, classes, and styles serialize cleanly during SSR.',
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
    usageCode: `import { NBlockUI } from '@neuralangular/angular-ui';

<n-block-ui [blocked]="isDeploying()" label="Verifying 14 canary checks…">
  <n-card>
    <p>Release manifest controls are inert while blocked.</p>
  </n-card>
</n-block-ui>`,
    specs: [
      { prop: 'blocked', type: 'boolean', defaultVal: 'false', description: 'Displays the translucent mask and marks projected content inert.' },
      { prop: 'fullScreen', type: 'boolean', defaultVal: 'false', description: 'Covers the entire viewport instead of the local wrapper.' },
      { prop: 'label', type: 'string | undefined', defaultVal: 'undefined', description: 'Optional status caption rendered beside the spinner.' },
      { prop: 'showSpinner', type: 'boolean', defaultVal: 'true', description: 'Shows the built-in NSpinner inside the mask.' },
    ],
    tokens: ['--n-overlay-backdrop-bg', '--n-overlay-panel-border', '--n-z-modal'],
    classes: ['.n-block-ui', '.n-block-ui__content--blocked', '.n-block-ui__mask', '.n-block-ui__mask--fullscreen'],
    dos: ['Keep local blocking scoped to the mutating panel so users can still inspect other regions of the dashboard.'],
    donts: ['Avoid full-screen blocking for background refreshes that do not prevent navigation.'],
    a11yUseCases: ['Apply aria-busy="true" and native inert on blocked content so focus cannot enter disabled fields'],
    keyboard: [{ key: 'Tab', action: 'Skips all controls inside blocked content via the HTML inert attribute.' }],
    ariaNotes: 'Exposes role="status" and aria-live="polite" on the blocking mask for screen-reader feedback.',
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
    specs: [
      { prop: 'selected', type: 'boolean', defaultVal: 'false', description: 'Active filter state.' },
      { prop: 'mode', type: "'filter' | 'tag'", defaultVal: "'filter'", description: 'Selectable filter pill or removable tag.' },
      { prop: 'removable', type: 'boolean', defaultVal: 'false', description: 'Shows dismiss button in tag mode.' },
    ],
    tokens: ['--n-gradient-border', '--n-surface-2', '--n-radius-full'],
    classes: ['.n-chip', '.n-chip--selected', '.n-chip__remove'],
    dos: ['Use chips for scannable facet filters and active query tokens.'],
    donts: ['Avoid replacing primary submit buttons with chips.'],
    a11yUseCases: ['Toggle selected state via keyboard', 'Remove tags with an explicitly labeled dismiss control'],
    keyboard: [{ key: 'Enter / Space', action: 'Toggles filter selection or activates remove control.' }],
    ariaNotes: 'Exposes aria-pressed on toggleable filter chips.',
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
    specs: [
      { prop: 'nClassNames', type: 'NClassNameInput', defaultVal: 'undefined', description: 'String, Record<string, boolean>, nested array, or nullish value.' },
    ],
    tokens: ['--n-border-2', '--n-color-primary-bright'],
    classes: ['.n-hover-lift', '.n-anim-pulse-subtle', '(any custom utility class)'],
    dos: ['Use when combining static classes, conditional object maps, and consumer-provided class arrays cleanly in one binding.'],
    donts: ['Avoid mutating the same class object in place—pass a fresh expression or signal value so change detection diffs cleanly.'],
    a11yUseCases: ['Diffs only managed classes without clobbering host accessibility or component-owned classes'],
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
    specs: [
      { prop: 'enabled', type: 'boolean', defaultVal: 'true', description: 'Toggles fluid full-width propagation for all descendant Neural controls.' },
    ],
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
    specs: [
      { prop: 'nFocusTrap', type: 'boolean | ""', defaultVal: 'true', description: 'Activates or releases Tab/Shift+Tab focus containment.' },
      { prop: 'nFocusTrapAutoFocus', type: 'boolean', defaultVal: 'false', description: 'Automatically focuses the first focusable descendant when activated.' },
    ],
    tokens: ['--n-color-primary-bright', '--n-border-2'],
    classes: [':focus-visible'],
    dos: ['Always provide a clear Escape key handler or visible close button so users are never permanently trapped.'],
    donts: ['Never enable FocusTrap on a container with zero focusable controls.'],
    a11yUseCases: ['Prevent keyboard focus from escaping active dialogs, drawers, or high-risk confirmation workflows'],
    keyboard: [
      { key: 'Tab', action: 'Wraps focus from the last focusable child back to the first.' },
      { key: 'Shift + Tab', action: 'Wraps focus from the first focusable child back to the last.' },
    ],
    ariaNotes: 'Browser-guarded keydown listener; safe to render during SSR with zero hydration drift.',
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
    specs: [
      { prop: 'active', type: 'model<boolean>', defaultVal: 'false', description: 'Two-way signal controlling display vs editor view.' },
      { prop: 'closable', type: 'boolean', defaultVal: 'false', description: 'Renders a circular close button next to the active editor.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Prevents activating the inline editor.' },
      { prop: 'onActivate / onDeactivate', type: 'OutputEmitterRef<void>', defaultVal: '—', description: 'Lifecycle callbacks emitted when toggling state.' },
    ],
    tokens: ['--n-surface-1', '--n-border-2', '--n-color-primary-bright', '--n-ease-decelerate'],
    classes: ['.n-inplace', '.n-inplace--active', '.n-inplace__display', '.n-inplace__content', '.n-inplace__close'],
    dos: ['Use for lightweight metadata edits such as deployment aliases, titles, or lazy-loaded details.'],
    donts: ['Use a dedicated form or Dialog for multi-field edits requiring cross-field validation.'],
    a11yUseCases: ['Render a native <button> trigger in display mode and an aria-labeled close button in active mode'],
    keyboard: [
      { key: 'Enter / Space', action: 'Activates the inline editor from the display trigger.' },
      { key: 'Tab', action: 'Moves between projected editor inputs and the optional close button.' },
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
    specs: [
      { prop: 'value', type: 'readonly NMeterItem[]', defaultVal: '[]', description: 'Segments with label, numeric value, optional icon, and color.' },
      { prop: 'max', type: 'number', defaultVal: '100', description: 'Upper bound used to compute segment percentages.' },
      { prop: 'orientation', type: "'horizontal' | 'vertical'", defaultVal: "'horizontal'", description: 'Track and legend orientation.' },
      { prop: 'labelPosition', type: "'start' | 'end'", defaultVal: "'end'", description: 'Places the legend above or below the meter track.' },
    ],
    tokens: ['--n-progress-bg', '--n-color-primary-bright', '--n-color-secondary', '--n-color-success', '--n-font-mono'],
    classes: ['.n-meter-group', '.n-meter-group--vertical', '.n-meter-group__track', '.n-meter-group__bar', '.n-meter-group__labels'],
    dos: ['Limit groups to 3–5 distinct categories so each bar segment and legend swatch remains immediately legible.'],
    donts: ['Use NProgress instead when tracking a single linear completion percentage.'],
    a11yUseCases: ['Expose role="meter" with aria-valuemin, aria-valuemax, and computed aria-valuenow plus ordered legend labels'],
    keyboard: [{ key: '—', action: 'Read-only scalar data visualization.' }],
    ariaNotes: 'Pairs color segments with explicit text labels, icons, and monospace percentages for colorblind accessibility.',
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
    specs: [
      { prop: 'value', type: 'number', defaultVal: '0', description: 'Completion percentage (0–100).' },
      { prop: 'indeterminate', type: 'boolean', defaultVal: 'false', description: 'Animated unknown-duration wave.' },
      { prop: 'showValue', type: 'boolean', defaultVal: 'false', description: 'Displays numeric percentage readout.' },
    ],
    tokens: ['--n-progress-bg', '--n-progress-fill-primary', '--n-progress-fill-gemini'],
    classes: ['.n-progress', '.n-progress__track', '.n-progress__bar', '.n-progress--indeterminate'],
    dos: ['Prefer determinate progress whenever total steps or bytes are known.'],
    donts: ['Avoid spinning indicators for sub-150ms local state changes.'],
    a11yUseCases: ['Communicate current percentage via aria-valuenow, aria-valuemin, and aria-valuemax'],
    keyboard: [{ key: '—', action: 'Read-only status meter.' }],
    ariaNotes: 'Renders role="progressbar" and respects prefers-reduced-motion.',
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
<n-spinner mode="determinate" [value]="74" variant="success" />`,
    specs: [
      { prop: 'mode', type: "'indeterminate' | 'determinate'", defaultVal: "'indeterminate'", description: 'Continuous spin or percentage arc.' },
      { prop: 'value', type: 'number', defaultVal: '0', description: 'Arc completion (0–100) in determinate mode.' },
      { prop: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'", defaultVal: "'md'", description: 'Spinner diameter scale.' },
      { prop: 'variant', type: "'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral'", defaultVal: "'primary'", description: 'Stroke accent color.' },
    ],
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
    summary: 'Tactile pointer-origin ink wave directive built with Renderer2 and CSS keyframes for cards, tiles, and custom triggers.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/misc-ripple--docs'),
    liveHeight: 280,
    liveStories: [{ label: 'Interactive Surfaces', id: 'misc-ripple--basic' }],
    sourceDir: 'packages/ui/src/ripple',
    usageCode: `import { NRippleDirective } from '@neuralangular/angular-ui';

<button type="button" nRipple nRippleColor="rgba(139, 92, 246, 0.36)">
  Deploy to Edge
</button>`,
    specs: [
      { prop: 'nRippleColor', type: 'string | undefined', defaultVal: 'undefined', description: 'Custom radial wave color override.' },
      { prop: 'nRippleDisabled', type: 'boolean', defaultVal: 'false', description: 'Disables ink wave creation when true.' },
    ],
    tokens: ['--n-ease-decelerate'],
    classes: ['.n-ripple-host', '.n-ripple-ink'],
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
    specs: [
      { prop: 'target', type: "'window' | 'parent'", defaultVal: "'window'", description: 'Scroll container observed by the button.' },
      { prop: 'threshold', type: 'number', defaultVal: '240', description: 'Vertical scroll offset in pixels before the button appears.' },
      { prop: 'behavior', type: "'smooth' | 'instant' | 'auto'", defaultVal: "'smooth'", description: 'Native scrollTo behavior.' },
      { prop: 'icon', type: 'NIconName', defaultVal: "'arrow-up'", description: 'Lucide icon displayed inside the floating button.' },
      { prop: 'alwaysVisible', type: 'boolean', defaultVal: 'false', description: 'Keeps the button rendered regardless of scroll offset.' },
    ],
    tokens: ['--n-gradient-primary-secondary', '--n-elevation-4', '--n-glow-primary-xs', '--n-z-overlay'],
    classes: ['.n-scroll-top', '.n-scroll-top--parent'],
    dos: ['Use target="parent" inside scrollable telemetry logs or documentation panes and target="window" on long editorial pages.'],
    donts: ['Avoid placing multiple window-level ScrollTop controls on the same route.'],
    a11yUseCases: ['Render a native <button type="button"> with customizable ariaLabel ("Scroll back to top")'],
    keyboard: [{ key: 'Enter / Space', action: 'Scrolls the target container smoothly back to the top.' }],
    ariaNotes: 'Attaches passive scroll listeners inside afterNextRender and cleans them up on destroy.',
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
    specs: [
      { prop: 'shape', type: "'rectangle' | 'circle' | 'text'", defaultVal: "'rectangle'", description: 'Placeholder geometry.' },
      { prop: 'width / height', type: 'string', defaultVal: "'100%' / '1rem'", description: 'CSS dimensions matching the loaded element.' },
      { prop: 'animation', type: "'wave' | 'pulse' | 'none'", defaultVal: "'wave'", description: 'Shimmer motion mode.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-radius-md'],
    classes: ['.n-skeleton', '.n-skeleton--circle', '.n-skeleton--wave', '.n-skeleton--pulse'],
    dos: ['Match skeleton dimensions closely to final content geometry to keep Cumulative Layout Shift (CLS) near zero.'],
    donts: ['Avoid showing skeletons for cached or instant local transitions under 150ms.'],
    a11yUseCases: ['Mark decorative skeleton blocks aria-hidden="true" while pairing the container with aria-busy="true"'],
    keyboard: [{ key: '—', action: 'Non-interactive loading placeholder.' }],
    ariaNotes: 'Disables shimmer movement automatically under prefers-reduced-motion: reduce.',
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
    specs: [
      { prop: 'nStyleClass', type: 'string', defaultVal: "'@next'", description: 'Target selector: @self, @next, @prev, @parent, @grandparent, or CSS selector.' },
      { prop: 'toggleClass', type: 'string | undefined', defaultVal: 'undefined', description: 'Toggles space-separated utility classes on click without enter/leave hiding.' },
      { prop: 'enterActiveClass / leaveActiveClass', type: 'string', defaultVal: "'n-anim-scale-in' / 'n-anim-scale-out'", description: 'Motion classes played when showing or hiding the target.' },
      { prop: 'hideOnEscape', type: 'boolean', defaultVal: 'false', description: 'Triggers leave animation when Escape is pressed on the trigger.' },
    ],
    tokens: ['--n-ease-decelerate', '--n-ease-accelerate'],
    classes: ['.n-hidden', '.n-anim-scale-in', '.n-anim-scale-out', '.n-hover-lift'],
    dos: ['Use for lightweight disclosure toggles, utility class switches, and micro-interactions without boilerplate signals.'],
    donts: ['Use NDialogComponent, NDrawerComponent, or NPopoverComponent when focus trapping, backdrop dismissal, or overlay positioning is needed.'],
    a11yUseCases: ['Supports Escape dismissal via [hideOnEscape]="true" and clean DOM hiding via .n-hidden'],
    keyboard: [
      { key: 'Enter / Space', action: 'Triggers click toggling when attached to a native button.' },
      { key: 'Escape', action: 'Hides the target with leaveActiveClass when hideOnEscape is enabled.' },
    ],
    ariaNotes: 'Uses Angular DOCUMENT DI and Renderer2 with RxJS timers—zero raw browser globals.',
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
    specs: [
      { prop: 'value', type: 'string | undefined', defaultVal: 'undefined', description: 'Text content (falls back to projected ng-content when omitted).' },
      { prop: 'severity', type: "'primary' | 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast'", defaultVal: "'primary'", description: 'Semantic palette tint.' },
      { prop: 'icon', type: 'NIconName | undefined', defaultVal: 'undefined', description: 'Optional leading Lucide icon.' },
      { prop: 'rounded', type: 'boolean', defaultVal: 'false', description: 'Applies full pill border radius.' },
    ],
    tokens: ['--n-color-primary-bright', '--n-color-success', '--n-color-warning', '--n-color-danger', '--n-radius-full'],
    classes: ['.n-tag', '.n-tag--primary', '.n-tag--success', '.n-tag--warn', '.n-tag--danger', '.n-tag--rounded'],
    dos: ['Use NTag for immutable category/status labels inside tables, release logs, and metadata rows.'],
    donts: ['Use NChip when users need to select, toggle, or remove tags interactively.'],
    a11yUseCases: ['Maintains high-contrast text on translucent semantic fills across dark and light modes'],
    keyboard: [{ key: '—', action: 'Non-interactive semantic label.' }],
    ariaNotes: 'Renders inline readable text; icons are decorative alongside explicit value copy.',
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
    specs: [
      { prop: 'welcomeMessage', type: 'string', defaultVal: "'Neural Angular CLI Terminal…'", description: 'Initial banner printed at the top of the console.' },
      { prop: 'prompt', type: 'string', defaultVal: "'neural@edge:~$'", description: 'Prefix rendered before every command line.' },
      { prop: 'title', type: 'string', defaultVal: "'neural-cli'", description: 'Window header title bar label.' },
      { prop: 'initialEntries', type: 'readonly NTerminalEntry[]', defaultVal: '[]', description: 'Optional pre-populated command/response history.' },
      { prop: 'command', type: 'OutputEmitterRef<string>', defaultVal: '—', description: 'Emitted directly whenever the user submits a command.' },
    ],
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
      { key: 'ArrowUp / ArrowDown', action: 'Cycles backward and forward through previous command history.' },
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
    specs: [
      { prop: 'variant', type: "'info' | 'success' | 'warning' | 'danger'", defaultVal: "'info'", description: 'Semantic severity.' },
      { prop: 'title / description', type: 'string', defaultVal: 'undefined', description: 'Heading and body copy.' },
    ],
    tokens: ['--n-color-success-alpha-10', '--n-color-warning-alpha-10', '--n-color-danger-alpha-10', '--n-radius-md'],
    classes: ['.n-alert', '.n-alert--info', '.n-alert--success', '.n-alert--warning', '.n-alert--danger'],
    dos: ['Place inline alerts close to the section or form action they describe.'],
    donts: ['Do not stack more than two alerts at the top of a page.'],
    a11yUseCases: ['Announce urgent error alerts via role="alert" without stealing focus'],
    keyboard: [{ key: 'Tab', action: 'Moves focus to optional dismiss or action buttons inside the banner.' }],
    ariaNotes: 'Uses appropriate ARIA live semantics (status vs alert) based on severity.',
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
    specs: [
      { prop: 'steps', type: 'NAIPipelineStep[]', defaultVal: '[]', description: 'Ordered stages with status (done, running, pending, error).' },
      { prop: 'orientation', type: "'vertical' | 'horizontal'", defaultVal: "'vertical'", description: 'Inspector rail or compact job-card layout.' },
    ],
    tokens: ['--n-pipeline-line', '--n-pipeline-step-bg', '--n-color-success', '--n-color-primary'],
    classes: ['.n-ai-pipeline', '.n-ai-pipeline__step', '.n-ai-pipeline__rail'],
    dos: ['Use vertical mode inside side inspectors and horizontal mode inside compact job cards.'],
    donts: ['Avoid overloading each step with multi-paragraph logs—link to details instead.'],
    a11yUseCases: ['Read ordered stage status (completed, active, pending) linearly with screen readers'],
    keyboard: [{ key: 'Tab', action: 'Moves across any interactive retry or inspect controls.' }],
    ariaNotes: 'Renders semantic ordered list structure with text status badges alongside color indicators.',
  },
  {
    slug: 'image-compare',
    name: 'Image compare',
    symbol: 'NImageCompare',
    selector: 'n-image-compare',
    category: 'AI & Data',
    summary: 'Interactive before/after split comparison slider for AI enhancement and visual diff workflows.',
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

<n-image-compare
  beforeLabel="1080p Original"
  afterLabel="4K Enhanced"
  [position]="50"
/>`,
    specs: [
      { prop: 'position', type: 'number', defaultVal: '50', description: 'Divider split percentage (0–100).' },
      { prop: 'beforeLabel / afterLabel', type: 'string', defaultVal: 'undefined', description: 'Corner badges identifying each layer.' },
    ],
    tokens: ['--n-image-compare-handle-bg', '--n-image-compare-handle-border', '--n-radius-lg'],
    classes: ['.n-image-compare', '.n-image-compare__divider', '.n-image-compare__handle'],
    dos: ['Provide clear before/after labels so visual deltas are immediately interpretable.'],
    donts: ['Do not compare assets with mismatched aspect ratios.'],
    a11yUseCases: ['Adjust split divider position with keyboard Left/Right arrows as well as pointer drag'],
    keyboard: [
      { key: 'ArrowLeft / ArrowRight', action: 'Decrements or increments divider position smoothly.' },
      { key: 'Home / End', action: 'Jumps divider to 0% or 100%.' },
    ],
    ariaNotes: 'Implements slider ARIA semantics (aria-valuenow) and ControlValueAccessor.',
  },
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
    specs: [
      { prop: 'columns', type: 'NTableColumn[]', defaultVal: '[]', description: 'Column keys, labels, sortability, and alignment.' },
      { prop: 'data', type: 'T[]', defaultVal: '[]', description: 'Typed data records to render.' },
      { prop: 'selectionMode', type: "'single' | 'multiple' | null", defaultVal: 'null', description: 'Enables row selection synced with CVA.' },
      { prop: 'globalFilter', type: 'boolean', defaultVal: 'false', description: 'Renders built-in global search toolbar filtering across all columns.' },
      { prop: 'expandable', type: 'boolean', defaultVal: 'false', description: 'Enables expandable detail rows via [nTemplate]="\'expansion\'".' },
      { prop: 'stickyHeader / scrollHeight', type: 'boolean / string', defaultVal: "false / ''", description: 'Pins thead during vertical scrolling.' },
      { prop: 'exportCsv()', type: '() => string', defaultVal: '-', description: 'Exports filtered rows to RFC-4180 CSV.' },
    ],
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
        recommendedPattern: 'Combine <n-table [selectable]="true"> with JetBrains Mono numeric columns, semantic <n-tag> status cells, and Reactive Forms CVA selection.',
        whyItWorks: 'Tabular monospace alignment lets human eyes compare P95 latencies vertically in milliseconds while native <table> semantics preserve screen-reader cell coordinates.',
        antiPattern: 'Rendering multi-paragraph prose or complex nested forms directly inside narrow table cells instead of opening a detail NDrawerComponent.',
      },
    ],
    a11yUseCases: ['Navigate semantic <table> headers and cells predictably with assistive technology'],
    keyboard: [
      { key: 'Tab', action: 'Moves across sortable headers, selection checkboxes, and row actions.' },
    ],
    ariaNotes: 'Uses native <table>, <thead>, <th scope="col">, and ControlValueAccessor selection binding.',
  },
];
