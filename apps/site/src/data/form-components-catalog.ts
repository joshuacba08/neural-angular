import type { ComponentEntry } from './components-catalog';
import { siteConfig } from './site';

const sb = (path: string) => `${siteConfig.storybookUrl}?path=${path}`;

export const extendedFormComponentsCatalog: ComponentEntry[] = [
  {
    slug: 'autocomplete',
    name: 'AutoComplete',
    symbol: 'NAutoComplete',
    selector: 'n-autocomplete',
    category: 'Selection & Forms',
    summary: 'Combobox search input with live suggestion filtering, matched substring highlighting, and Angular Forms CVA support.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-autocomplete--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Basic', id: 'forms-autocomplete--basic' },
      { label: 'Object Field', id: 'forms-autocomplete--object-field' },
      { label: 'Playground', id: 'forms-autocomplete--playground' },
    ],
    sourceDir: 'packages/ui/src/autocomplete',
    usageCode: `import { NAutoComplete } from '@neuralangular/angular-ui';

<n-autocomplete
  label="Model endpoint"
  field="name"
  [suggestions]="filteredModels()"
  (completeMethod)="filterModels($event)"
  formControlName="model"
/>`,
    scientificSpec: {
      heading: 'Combobox State & Filtering Model',
      summary: 'Implements the WAI-ARIA 1.2 Editable Combobox with List Autocomplete pattern using deterministic APP_ID option identifiers.',
      metrics: [
        { label: 'ARIA Pattern', value: 'role="combobox"', note: 'Paired with aria-activedescendant & listbox' },
        { label: 'SSR Hydration', value: 'Zero DOM', note: 'Popup mounts lazily only when open + non-empty' },
        { label: 'Forms Binding', value: 'CVA + Signal', note: 'Supports formControlName, ngModel, and [(value)]' },
      ],
      invariants: [
        {
          title: 'Active-index clamping invariant',
          formula: '0 <= visibleActiveIndex < suggestions().length',
          detail: 'When async suggestions shrink, visibleActiveIndex resets safely inside bounds so Enter never selects undefined.',
        },
      ],
    },
    useCases: [
      {
        id: 'UC-01',
        domain: 'AI Consoles',
        title: 'Large Model / Endpoint Discovery',
        context: 'Users pick from 50+ LLM deployments or regional endpoints without scrolling a dense native select.',
        recommendedPattern: 'Debounce (completeMethod) by 150ms and bind object arrays through [field]="\'name\'".',
        whyItWorks: 'Substring match highlighting reduces visual scan latency while keeping keyboard focus inside the input.',
        antiPattern: 'Loading 5,000 unfiltered records into the DOM on focus without server-side or debounced pruning.',
      },
    ],
    doDontPairs: [
      {
        doTitle: 'Keep option labels concise & scannable',
        doDetail: 'Surface the primary identifier via [field] so the highlighted substring stands out immediately.',
        dontTitle: 'Avoid firing unthrottled HTTP requests per keystroke',
        dontDetail: 'Always debounce or cancel stale in-flight queries inside your (completeMethod) handler.',
      },
    ],
    specs: [
      { prop: 'label', type: 'string', defaultVal: "''", description: 'Accessible visible field label.' },
      { prop: 'placeholder', type: 'string', defaultVal: "''", description: 'Input placeholder text.' },
      { prop: 'suggestions', type: 'T[]', defaultVal: '[]', description: 'Filtered array of strings or objects.' },
      { prop: 'field', type: 'string | undefined', defaultVal: 'undefined', description: 'Object property name used for label extraction.' },
      { prop: 'value', type: 'model<T | null>', defaultVal: 'null', description: 'Two-way signal value binding.' },
      { prop: 'completeMethod', type: 'output<string>', defaultVal: '-', description: 'Emits the user query string on input.' },
      { prop: 'select', type: 'output<T>', defaultVal: '-', description: 'Emits the chosen suggestion item.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-surface-3', '--n-color-primary-bright', '--n-elevation-3'],
    classes: ['.n-autocomplete', '.nn-input', '.nn-ac-drop', '.nn-ac-item', '.nn-ac-hl'],
    dos: ['Highlight the matched substring for fast visual confirmation.', 'Support both Enter selection and Escape dismissal.'],
    donts: ['Do not use AutoComplete for fewer than 5 static options; prefer NSelect or NSelectButton.'],
    a11yUseCases: ['Keep input focus stable while announcing active suggestions via aria-activedescendant', 'Close popup cleanly on Escape without losing typed query'],
    keyboard: [
      { key: 'ArrowDown / ArrowUp', action: 'Moves active highlight across suggestions.' },
      { key: 'Enter', action: 'Commits the highlighted suggestion.' },
      { key: 'Escape', action: 'Closes the suggestion listbox.' },
    ],
    ariaNotes: 'Uses deterministic APP_ID-scoped input, listbox, and option IDs to guarantee SSR/client hydration parity.',
  },
  {
    slug: 'cascade-select',
    name: 'CascadeSelect',
    symbol: 'NCascadeSelect',
    selector: 'n-cascade-select',
    category: 'Selection & Forms',
    summary: 'Nested multi-column hierarchical selector for structured taxonomies such as Region → Country → Edge POP.',
    heroTone: 'violet',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-cascadeselect--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Preview Open', id: 'forms-cascadeselect--preview-open' },
      { label: 'States', id: 'forms-cascadeselect--states' },
      { label: 'Playground', id: 'forms-cascadeselect--playground' },
    ],
    sourceDir: 'packages/ui/src/cascade-select',
    usageCode: `import { NCascadeSelect, type NCascadeOption } from '@neuralangular/angular-ui';

<n-cascade-select
  label="Primary Edge Region"
  [options]="regions"
  [showPath]="true"
  formControlName="edgePop"
/>`,
    scientificSpec: {
      heading: 'Multi-Level Column Expansion Model',
      summary: 'Maintains a strict ancestor chain signal (expandedPath) so expanding any branch atomically prunes deeper sibling columns.',
      metrics: [
        { label: 'Column Complexity', value: 'O(depth)', note: 'Renders only columns along the active path' },
        { label: 'Selection Target', value: 'Leaf Nodes', note: 'Emits value, leaf option, and full ancestor path' },
        { label: 'Forms Binding', value: 'CVA + Signal', note: 'Full Reactive Forms & [(value)] parity' },
      ],
      invariants: [
        {
          title: 'Prefix-consistent column slicing',
          formula: 'levels.length === expandedPath.length + 1',
          detail: 'Hovering or clicking an item at level k truncates expandedPath to [0..k], preventing stale sub-menus.',
        },
      ],
    },
    useCases: [
      {
        id: 'UC-01',
        domain: 'Cloud & Edge Routing',
        title: 'Geographic POP / Data Residency Selection',
        context: 'Administrators assign workloads to Continent → Country → Edge POP while seeing the full residency path.',
        recommendedPattern: 'Enable [showPath]="true" with pathSeparator=" / " so the selected trigger displays North America / United States / iad1.',
        whyItWorks: 'Eliminates flat 100-item dropdown fatigue while making compliance hierarchy explicit.',
        antiPattern: 'Nesting more than 4 levels deep where horizontal column overflow exceeds desktop viewport width.',
      },
    ],
    doDontPairs: [
      {
        doTitle: 'Keep hierarchies to 2–3 balanced levels',
        doDetail: 'Each column stays comfortably scannable inside a 680px horizontal budget.',
        dontTitle: 'Do not use CascadeSelect for multi-select trees',
        dontDetail: 'Use NTreeSelect with selectionMode="multiple" when users must select multiple branches or search nodes.',
      },
    ],
    specs: [
      { prop: 'options', type: 'NCascadeOption<T>[]', defaultVal: '[]', description: 'Nested tree of cascade options.' },
      { prop: 'label', type: 'string', defaultVal: "''", description: 'Field label.' },
      { prop: 'placeholder', type: 'string', defaultVal: "'Select an option'", description: 'Placeholder when no leaf is selected.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Trigger height density.' },
      { prop: 'showPath', type: 'boolean', defaultVal: 'true', description: 'Displays full ancestor breadcrumb path in trigger.' },
      { prop: 'clearable', type: 'boolean', defaultVal: 'true', description: 'Shows inline clear action when a value is selected.' },
      { prop: 'selectionChange', type: 'output<NCascadeSelectChange<T> | null>', defaultVal: '-', description: 'Emits leaf value, option, and full ancestor path.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-surface-1', '--n-surface-2', '--n-elevation-4', '--n-color-primary-bright'],
    classes: ['.n-cascade', '.n-cascade__trigger', '.n-cascade__panel', '.n-cascade__column', '.n-cascade__option'],
    dos: ['Use clear leaf labels and optional branch icons.', 'Provide clearable reset for optional filters.'],
    donts: ['Avoid deep >4 level hierarchies; prefer NTreeSelect with live filtering.'],
    a11yUseCases: ['Announce tree popup state via aria-haspopup="tree" and aria-expanded', 'Dismiss cascade columns immediately with Escape or outside click'],
    keyboard: [
      { key: 'Enter / Space / ArrowDown', action: 'Opens the cascading columns panel.' },
      { key: 'Escape', action: 'Closes the panel and marks the control touched.' },
    ],
    ariaNotes: 'Trigger implements role="combobox" with aria-haspopup="tree"; leaf selection commits cleanly and returns focus.',
  },
  {
    slug: 'float-label',
    name: 'FloatLabel',
    symbol: 'NFloatLabel',
    selector: 'n-float-label',
    category: 'Selection & Forms',
    summary: 'Pure-CSS floating label wrapper that smoothly elevates the label on focus or filled state with zero JS overhead.',
    heroTone: 'cyan',
    storybookPath: sb('/docs/forms-floatlabel--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Basic', id: 'forms-floatlabel--basic' },
      { label: 'Playground', id: 'forms-floatlabel--playground' },
    ],
    sourceDir: 'packages/ui/src/float-label',
    usageCode: `import { NFloatLabel } from '@neuralangular/angular-ui';

<n-float-label>
  <input id="workspace" type="text" placeholder=" " formControlName="workspace" />
  <label for="workspace">Workspace Slug</label>
</n-float-label>`,
    specs: [
      { prop: 'ng-content', type: '<input placeholder=" "> + <label>', defaultVal: '-', description: 'Projected native input followed by its associated label.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-focus-ring', '--n-color-primary-bright'],
    classes: ['.n-float-label'],
    dos: ['Always add placeholder=" " (single space) on the native input so :not(:placeholder-shown) works identically in SSR and CSR.'],
    donts: ['Do not place <label> before <input> inside NFloatLabel—the sibling combinator (~) requires input before label.'],
    a11yUseCases: ['Preserve explicit label-to-input for/id pairing for screen readers', 'Maintain readable contrast in both resting and floated states'],
    keyboard: [
      { key: 'Tab', action: 'Focuses the projected input and floats the label.' },
    ],
    ariaNotes: 'Zero runtime DOM listeners; relies exclusively on semantic HTML <label for="..."> and CSS :focus / :not(:placeholder-shown).',
  },
  {
    slug: 'icon-field',
    name: 'IconField',
    symbol: 'NIconField',
    selector: 'n-icon-field',
    category: 'Selection & Forms',
    summary: 'Input adornment container that positions leading and trailing [nInputIcon] indicators with automatic padding insets.',
    heroTone: 'blue',
    storybookPath: sb('/docs/forms-iconfield--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Basic', id: 'forms-iconfield--basic' },
      { label: 'Playground', id: 'forms-iconfield--playground' },
    ],
    sourceDir: 'packages/ui/src/icon-field',
    usageCode: `import { NIconField, NInputIcon, NIcon } from '@neuralangular/angular-ui';

<n-icon-field>
  <span nInputIcon position="prefix">
    <n-icon name="search" size="sm" aria-hidden="true" />
  </span>
  <input type="text" placeholder="Search deployments..." />
</n-icon-field>`,
    specs: [
      { prop: '[nInputIcon] position', type: "'prefix' | 'suffix'", defaultVal: "'prefix'", description: 'Places the projected icon at the leading or trailing edge.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-focus-ring', '--n-text-3'],
    classes: ['.n-icon-field', '.n-icon-field--prefix', '.n-icon-field--suffix'],
    dos: ['Mark decorative field icons aria-hidden="true" and provide an explicit label on the input.'],
    donts: ['Avoid placing interactive buttons inside pointer-events: none icon slots; use NInputGroup for interactive trailing actions.'],
    a11yUseCases: ['Prevent icons from overlapping input text at any viewport width', 'Hide decorative icons from assistive technologies'],
    keyboard: [
      { key: 'Tab', action: 'Moves directly to the wrapped input control.' },
    ],
    ariaNotes: 'Automatically computes prefix/suffix inset classes via ContentChildren(NInputIcon) with zero layout shift.',
  },
  {
    slug: 'ifta-label',
    name: 'IftaLabel',
    symbol: 'NIftaLabel',
    selector: 'n-ifta-label',
    category: 'Selection & Forms',
    summary: 'Infield Top-Aligned Label container embedding a persistent micro-label inside the upper field border for dense enterprise forms.',
    heroTone: 'violet',
    badge: 'New',
    storybookPath: sb('/docs/forms-iftalabel--docs'),
    liveHeight: 320,
    liveStories: [
      { label: 'States', id: 'forms-iftalabel--states' },
      { label: 'Playground', id: 'forms-iftalabel--playground' },
    ],
    sourceDir: 'packages/ui/src/ifta-label',
    usageCode: `import { NIftaLabel } from '@neuralangular/angular-ui';

<n-ifta-label [invalid]="form.controls.webhook.invalid">
  <label for="webhook">Webhook URL</label>
  <input id="webhook" type="url" formControlName="webhook" />
</n-ifta-label>`,
    specs: [
      { prop: 'invalid', type: 'boolean', defaultVal: 'false', description: 'Applies danger border and label color tokens.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Applies muted disabled appearance.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-color-primary-bright', '--n-color-danger'],
    classes: ['.n-ifta-label', '.n-ifta-label--invalid', '.n-ifta-label--disabled'],
    dos: ['Use IftaLabel in high-density configuration drawers where static placeholders must remain visible alongside the field label.'],
    donts: ['Avoid long multi-line label text inside IftaLabel; keep labels under 3 words so they stay on a single top line.'],
    a11yUseCases: ['Keep the field label constantly visible without animation jitter', 'Highlight active field label via :focus-within'],
    keyboard: [
      { key: 'Tab', action: 'Focuses the projected input, textarea, or select.' },
    ],
    ariaNotes: 'Zero motion required—inherently compliant with prefers-reduced-motion while preserving native <label for="..."> semantics.',
  },
  {
    slug: 'input-color',
    name: 'InputColor',
    symbol: 'NInputColor',
    selector: 'n-input-color',
    category: 'Selection & Forms',
    summary: 'Swatch-and-hex color picker (also exported as NColorPicker) with sanitized 6-digit hex entry, live swatch preview, and CVA support.',
    heroTone: 'rose',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-inputcolor--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Swatch & Hex', id: 'forms-inputcolor--swatch-and-hex' },
      { label: 'Playground', id: 'forms-inputcolor--playground' },
    ],
    sourceDir: 'packages/ui/src/color-picker',
    usageCode: `import { NInputColor } from '@neuralangular/angular-ui';

<n-input-color [(value)]="brandAccentHex" />`,
    specs: [
      { prop: 'value', type: 'model<string>', defaultVal: "'4285F4'", description: '6-character uppercase or lowercase hex code (without #).' },
      { prop: 'change', type: 'output<string>', defaultVal: '-', description: 'Emits the sanitized hex value on swatch click or hex typing.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-field-bg', '--n-field-border', '--n-elevation-3', '--n-font-mono'],
    classes: ['.n-color-picker', '.n-color-picker__grid', '.cp-sw', '.n-color-picker__preview'],
    dos: ['Display the active hex string alongside the swatch preview for precision design-token workflows.'],
    donts: ['Avoid relying solely on color swatches without hex readout for users with color-vision deficiency.'],
    a11yUseCases: ['Expose each swatch button with aria-label and aria-pressed state', 'Allow direct keyboard entry in the hex input'],
    keyboard: [
      { key: 'Tab', action: 'Moves across swatches and the hex text input.' },
      { key: 'Enter / Space', action: 'Selects the focused color swatch.' },
    ],
    ariaNotes: 'Sanitizes pasted/typed hex characters strictly to [0-9a-fA-F]{0,6} and supports both <n-input-color> and <n-color-picker>.',
  },
  {
    slug: 'input-group',
    name: 'InputGroup',
    symbol: 'NInputGroup',
    selector: 'n-input-group',
    category: 'Selection & Forms',
    summary: 'Border-collapsed horizontal field composition combining prefix/suffix addons, icons, inputs, and action buttons.',
    heroTone: 'blue',
    storybookPath: sb('/docs/forms-inputgroup--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Basic', id: 'forms-inputgroup--basic' },
      { label: 'Playground', id: 'forms-inputgroup--playground' },
    ],
    sourceDir: 'packages/ui/src/input-group',
    usageCode: `import { NInputGroup, NInputGroupAddon, NInput, NButton } from '@neuralangular/angular-ui';

<n-input-group>
  <n-input-group-addon>https://</n-input-group-addon>
  <n-input placeholder="edge.neuralangular.dev" />
  <n-button variant="primary">Verify</n-button>
</n-input-group>`,
    specs: [
      { prop: 'n-input-group-addon', type: 'Component', defaultVal: '-', description: 'Static text or icon prefix/suffix cell attached to the input.' },
    ],
    tokens: ['--n-surface-3', '--n-border-1', '--n-text-3', '--n-radius-md', '--n-space-3'],
    classes: ['.n-input-group', '.n-input-group-addon'],
    dos: ['Use InputGroup for protocol prefixes (https://), currency symbols, and inline submit/verify actions.'],
    donts: ['Avoid stacking more than 3 segments inside narrow mobile containers without wrapping.'],
    a11yUseCases: ['Keep visual addons concise so inputs retain sufficient editable width', 'Maintain logical tab order from input to trailing button'],
    keyboard: [
      { key: 'Tab', action: 'Navigates smoothly from the field into any attached action button.' },
    ],
    ariaNotes: 'Preserves full semantic input and button controls while collapsing inner borders and outer corner radii.',
  },
  {
    slug: 'input-mask',
    name: 'InputMask',
    symbol: 'NInputMask',
    selector: 'input[nInputMask]',
    category: 'Selection & Forms',
    summary: 'Format-as-you-type input mask directive supporting digit (9), alpha (a), and alphanumeric (*) slots with CVA and caret preservation.',
    heroTone: 'cyan',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-inputmask--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Basic', id: 'forms-inputmask--basic' },
      { label: 'Playground', id: 'forms-inputmask--playground' },
    ],
    sourceDir: 'packages/ui/src/input-mask',
    usageCode: `import { NInputMask } from '@neuralangular/angular-ui';

<input
  type="text"
  nInputMask="(999) 999-9999"
  formControlName="phone"
  placeholder="(999) 999-9999"
/>`,
    specs: [
      { prop: 'nInputMask', type: 'string (required)', defaultVal: '-', description: 'Mask pattern using 9 (digit), a (letter), * (alphanumeric), and literal separators.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-font-mono', '--n-radius-md'],
    classes: ['input[nInputMask]'],
    dos: ['Pair every masked input with a matching placeholder showing the expected format (e.g. YYYY-MM-DD).'],
    donts: ['Do not use rigid fixed-length masks for international phone numbers or variable-length postal codes.'],
    a11yUseCases: ['Preserve caret position when inserting separator characters', 'Display the expected pattern in label or helper hint'],
    keyboard: [
      { key: 'Any allowed char', action: 'Advances through mask slots and inserts literal separators automatically.' },
      { key: 'Backspace', action: 'Removes previous characters cleanly.' },
    ],
    ariaNotes: 'Implements ControlValueAccessor directly on the native <input> element for seamless Reactive Forms integration.',
  },
  {
    slug: 'input-number',
    name: 'InputNumber',
    symbol: 'NInputNumber',
    selector: 'n-input-number',
    category: 'Selection & Forms',
    summary: 'Compact numeric spinbutton with step increment/decrement controls, min/max clamping, size scales, and CVA support.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-input-number--docs'),
    liveHeight: 320,
    liveStories: [
      { label: 'Bounded', id: 'forms-input-number--bounded' },
      { label: 'Sizes', id: 'forms-input-number--sizes' },
      { label: 'States', id: 'forms-input-number--states' },
      { label: 'Playground', id: 'forms-input-number--playground' },
    ],
    sourceDir: 'packages/ui/src/input-number',
    usageCode: `import { NInputNumber } from '@neuralangular/angular-ui';

<n-input-number
  label="GPU Workers"
  [min]="0"
  [max]="8"
  [stepValue]="1"
  formControlName="workers"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: 'undefined', description: 'Visible label.' },
      { prop: 'value', type: 'number', defaultVal: '0', description: 'Current numeric value.' },
      { prop: 'min / max', type: 'number | null', defaultVal: 'null', description: 'Clamping bounds.' },
      { prop: 'stepValue', type: 'number', defaultVal: '1', description: 'Increment/decrement step.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Control height density.' },
      { prop: 'hint / error', type: 'string', defaultVal: 'undefined', description: 'Helper or validation error copy.' },
    ],
    tokens: ['--n-surface-2', '--n-surface-3', '--n-field-border', '--n-field-border-focus', '--n-font-mono'],
    classes: ['.n-number', '.n-number__wrap', '.n-number__btn', '.n-number__input', '.n-number--invalid'],
    dos: ['Use InputNumber for discrete numeric quotas, worker counts, and retry budgets.'],
    donts: ['Avoid InputNumber for credit cards or postal codes where leading zeros matter; use NInputMask instead.'],
    a11yUseCases: ['Expose spinbutton boundaries via min/max', 'Support direct typing as well as step buttons'],
    keyboard: [
      { key: 'ArrowUp / ArrowDown', action: 'Increments or decrements by stepValue within min/max bounds.' },
    ],
    ariaNotes: 'Enforces numeric clamping deterministically across both pointer clicks and form programmatic writes.',
  },
  {
    slug: 'input-otp',
    name: 'InputOtp',
    symbol: 'NInputOtp',
    selector: 'n-input-otp',
    category: 'Selection & Forms',
    summary: 'Segmented one-time passcode input with automatic slot advancement, clipboard paste distribution, and CVA support.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-input-otp--docs'),
    liveHeight: 260,
    liveStories: [
      { label: 'Prefilled', id: 'forms-input-otp--prefilled' },
      { label: 'Disabled', id: 'forms-input-otp--disabled' },
      { label: 'Playground', id: 'forms-input-otp--playground' },
    ],
    sourceDir: 'packages/ui/src/input-otp',
    usageCode: `import { NInputOtp } from '@neuralangular/angular-ui';

<n-input-otp [length]="6" formControlName="verificationCode" />`,
    specs: [
      { prop: 'length', type: 'number', defaultVal: '6', description: 'Number of discrete code slots.' },
      { prop: 'value', type: 'model<string>', defaultVal: "''", description: 'Concatenated OTP string.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables all OTP slots.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-focus-ring', '--n-font-mono'],
    classes: ['.n-otp', '.n-otp__slot'],
    dos: ['Support full clipboard paste of 6-digit codes so MFA flows never force manual digit-by-digit entry.'],
    donts: ['Avoid masking OTP codes unless required by a high-shoulder-surfing environment.'],
    a11yUseCases: ['Allow Backspace to step backward through slots', 'Distribute pasted strings cleanly across slots'],
    keyboard: [
      { key: '0-9 / chars', action: 'Fills current slot and advances focus to the next slot.' },
      { key: 'Backspace', action: 'Clears current slot or moves back to the previous slot.' },
    ],
    ariaNotes: 'Each slot carries descriptive aria-label indexing and integrates with Angular Reactive Forms.',
  },
  {
    slug: 'input-password',
    name: 'InputPassword',
    symbol: 'NInputPassword',
    selector: 'n-password',
    category: 'Selection & Forms',
    summary: 'Password field (also exported as NPassword) with visibility toggle, entropy strength meter, and Reactive Forms CVA.',
    heroTone: 'rose',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-password--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Strengths', id: 'forms-password--strengths' },
      { label: 'States', id: 'forms-password--states' },
      { label: 'Playground', id: 'forms-password--playground' },
    ],
    sourceDir: 'packages/ui/src/password',
    usageCode: `import { NInputPassword } from '@neuralangular/angular-ui';

<n-password
  label="API Signing Secret"
  [showStrength]="true"
  formControlName="secret"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: 'undefined', description: 'Field label.' },
      { prop: 'showStrength', type: 'boolean', defaultVal: 'false', description: 'Displays live password strength indicator.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables input and visibility toggle.' },
      { prop: 'hint / error', type: 'string', defaultVal: 'undefined', description: 'Helper or validation message.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-color-danger', '--n-color-warning', '--n-color-success'],
    classes: ['.n-password', '.n-password__toggle', '.n-password__meter'],
    dos: ['Enable the strength meter on account creation and key rotation forms, and keep it off on login screens.'],
    donts: ['Never disable paste on password inputs—it breaks password managers and degrades security.'],
    a11yUseCases: ['Toggle masked/visible text via an accessible button with clear aria-label', 'Never announce password characters aloud when toggling'],
    keyboard: [
      { key: 'Tab', action: 'Moves focus from password input to the show/hide toggle button.' },
      { key: 'Enter / Space', action: 'Toggles password visibility when the eye icon button is focused.' },
    ],
    ariaNotes: 'Preserves native password manager autocomplete hooks while implementing ControlValueAccessor.',
  },
  {
    slug: 'input-tags',
    name: 'InputTags',
    symbol: 'NInputTags',
    selector: 'n-input-tags',
    category: 'Selection & Forms',
    summary: 'Multi-tag chip entry input with separator tokenization, paste splitting, duplicate prevention, max counter, and CVA.',
    heroTone: 'violet',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-inputtags--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Basic', id: 'forms-inputtags--basic' },
      { label: 'States', id: 'forms-inputtags--states' },
      { label: 'Playground', id: 'forms-inputtags--playground' },
    ],
    sourceDir: 'packages/ui/src/input-tags',
    usageCode: `import { NInputTags } from '@neuralangular/angular-ui';

<n-input-tags
  label="Cache Revalidation Tags"
  [maxTags]="6"
  separator=","
  formControlName="cacheTags"
/>`,
    scientificSpec: {
      heading: 'Tokenization & Deduplication Pipeline',
      summary: 'Splits keystroke commits and clipboard pastes deterministically by separator, trims whitespace, enforces uniqueness and maxTags bounds.',
      metrics: [
        { label: 'Token Triggers', value: 'Enter / Sep / Blur', note: 'Configurable separator and addOnBlur' },
        { label: 'Deduplication', value: 'Default On', note: 'Toggleable via [allowDuplicates]' },
        { label: 'Forms Binding', value: 'string[] CVA', note: 'Emits clean immutable string[] arrays' },
      ],
      invariants: [
        {
          title: 'Bounded cardinality invariant',
          formula: 'maxTags !== null => currentTags.length <= maxTags',
          detail: 'Pasting a comma-separated list stops cleanly at maxTags without throwing or truncating existing tags.',
        },
      ],
    },
    specs: [
      { prop: 'label', type: 'string', defaultVal: "''", description: 'Visible field label.' },
      { prop: 'separator', type: 'string', defaultVal: "','", description: 'Delimiter character that splits typed or pasted tags.' },
      { prop: 'maxTags', type: 'number | null', defaultVal: 'null', description: 'Optional maximum chip count with live counter.' },
      { prop: 'allowDuplicates', type: 'boolean', defaultVal: 'false', description: 'Permits duplicate tag entries when true.' },
      { prop: 'addOnBlur', type: 'boolean', defaultVal: 'true', description: 'Commits pending draft text on blur.' },
      { prop: 'clearable', type: 'boolean', defaultVal: 'true', description: 'Displays button to clear all tags.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-focus-ring', '--n-radius-md', '--n-font-mono'],
    classes: ['.n-input-tags', '.n-input-tags__box', '.n-input-tags__chip', '.n-input-tags__count'],
    dos: ['Show a helper hint mentioning Enter/comma separators and Backspace removal.'],
    donts: ['Do not use InputTags when users must choose strictly from a closed vocabulary; use NListbox or NTreeSelect.'],
    a11yUseCases: ['Provide explicit aria-label="Remove <tag>" on every chip delete button', 'Allow Backspace deletion when draft input is empty'],
    keyboard: [
      { key: 'Enter / ,', action: 'Commits the current draft as a new tag chip.' },
      { key: 'Backspace', action: 'Removes the trailing tag chip when the input draft is empty.' },
    ],
    ariaNotes: 'Renders chips inside role="list" with role="listitem" and deterministic APP_ID label pairing.',
  },
  {
    slug: 'key-filter',
    name: 'KeyFilter',
    symbol: 'NKeyFilter',
    selector: 'input[nKeyFilter]',
    category: 'Selection & Forms',
    summary: 'Keystroke and clipboard paste filtering directive with 9 built-in regex presets plus NG_VALIDATORS form validation.',
    heroTone: 'emerald',
    badge: 'New',
    storybookPath: sb('/docs/forms-keyfilter--docs'),
    liveHeight: 360,
    liveStories: [
      { label: 'Basic', id: 'forms-keyfilter--basic' },
      { label: 'Playground', id: 'forms-keyfilter--playground' },
    ],
    sourceDir: 'packages/ui/src/key-filter',
    usageCode: `import { NKeyFilter } from '@neuralangular/angular-ui';

<input
  type="text"
  nKeyFilter="hex"
  placeholder="7B5CF6"
  (blockedKey)="logBlocked($event)"
/>`,
    scientificSpec: {
      heading: 'Character-Level Guard & Full-String Validator',
      summary: 'Intercepts printable keydown events and clipboard paste payloads while preserving OS shortcuts (Ctrl/Cmd+C/V/X/A/Z) and IME composition.',
      metrics: [
        { label: 'Built-in Presets', value: '9 Regex', note: 'pint, int, pnum, num, hex, email, alpha, alphanum, money' },
        { label: 'Clipboard Safety', value: 'Paste Filter', note: 'Strips disallowed characters cleanly on paste' },
        { label: 'Forms Validator', value: 'NG_VALIDATORS', note: 'Optional validateOnly mode without blocking input' },
      ],
      invariants: [
        {
          title: 'IME & navigation pass-through',
          formula: 'event.isComposing || ctrlKey || metaKey || CONTROL_KEYS.has(key) => allow',
          detail: 'Never breaks CJK composition, screen-reader navigation, or keyboard copy/paste shortcuts.',
        },
      ],
    },
    specs: [
      { prop: 'nKeyFilter', type: "NKeyFilterPreset | RegExp", defaultVal: "'alphanum'", description: 'Named character preset or custom regular expression.' },
      { prop: 'validateOnly', type: 'boolean', defaultVal: 'false', description: 'Allows all keystrokes and enforces the rule solely via Angular Validators.' },
      { prop: 'blockedKey', type: 'output<string>', defaultVal: '-', description: 'Emits rejected character or rejected pasted string.' },
    ],
    tokens: ['--n-field-border', '--n-color-danger'],
    classes: ['input[nKeyFilter]', 'textarea[nKeyFilter]'],
    dos: ['Use [validateOnly]="true" when you want assistive error feedback instead of silently dropping keystrokes.'],
    donts: ['Do not use KeyFilter alone as server-side validation—always validate payloads on the backend.'],
    a11yUseCases: ['Always allow Tab, Arrows, Backspace, Delete, and Ctrl/Cmd shortcuts', 'Pair with clear format hints so users know which characters are accepted'],
    keyboard: [
      { key: 'Disallowed printable char', action: 'Prevented immediately (unless validateOnly=true) and emitted via blockedKey.' },
    ],
    ariaNotes: 'Non-intrusive attribute directive that registers with Angular NG_VALIDATORS automatically.',
  },
  {
    slug: 'knob',
    name: 'Knob',
    symbol: 'NKnob',
    selector: 'n-knob',
    category: 'Selection & Forms',
    summary: 'Rotary SVG slider dial with pointer drag, full keyboard increments, Gemini gradient arc, and ControlValueAccessor.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-knob--docs'),
    liveHeight: 280,
    liveStories: [
      { label: 'Telemetry Dials', id: 'forms-knob--telemetry-dials' },
      { label: 'Playground', id: 'forms-knob--playground' },
    ],
    sourceDir: 'packages/ui/src/knob',
    usageCode: `import { NKnob } from '@neuralangular/angular-ui';

<n-knob label="Temp %" [min]="0" [max]="100" [(value)]="temperature" />`,
    specs: [
      { prop: 'label', type: 'string | undefined', defaultVal: 'undefined', description: 'Optional uppercase monospace header.' },
      { prop: 'min / max', type: 'number', defaultVal: '0 / 100', description: 'Numeric range boundaries.' },
      { prop: 'value', type: 'model<number>', defaultVal: '60', description: 'Current dial value.' },
      { prop: 'change', type: 'output<number>', defaultVal: '-', description: 'Emits updated numeric value.' },
    ],
    tokens: ['--n-font-mono', '--n-text-1', '--n-text-4', '--n-color-primary'],
    classes: ['.n-knob', '.n-knob__svg', '.n-knob__arc', '.n-knob__text'],
    dos: ['Use Knob in audio, AI inference hyperparameter, or telemetry dashboards where compact rotary visualizers shine.'],
    donts: ['Avoid Knob when users must enter exact multi-decimal values; prefer NInputNumber.'],
    a11yUseCases: ['Expose role="slider" with aria-valuemin, aria-valuemax, and aria-valuenow', 'Support full keyboard control without requiring mouse drag'],
    keyboard: [
      { key: 'ArrowUp / ArrowRight', action: 'Increases value by 1.' },
      { key: 'ArrowDown / ArrowLeft', action: 'Decreases value by 1.' },
      { key: 'Home / End', action: 'Jumps to min or max.' },
    ],
    ariaNotes: 'SVG host implements WAI-ARIA Slider semantics with keyboard focus ring and CVA disabled propagation.',
  },
  {
    slug: 'label',
    name: 'Label',
    symbol: 'NLabel',
    selector: 'n-label',
    category: 'Selection & Forms',
    summary: 'Accessible form label primitive with [forId] association, required asterisk, optional badge, helper hint, and error/disabled states.',
    heroTone: 'blue',
    badge: 'New',
    storybookPath: sb('/docs/forms-label--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Variants', id: 'forms-label--variants' },
      { label: 'Playground', id: 'forms-label--playground' },
    ],
    sourceDir: 'packages/ui/src/label',
    usageCode: `import { NLabel } from '@neuralangular/angular-ui';

<n-label forId="ns-input" [required]="true" hint="Used in SSR cache tags.">
  Production Namespace
</n-label>
<input id="ns-input" type="text" />`,
    specs: [
      { prop: 'forId', type: 'string', defaultVal: "''", description: 'Target control ID bound to native [attr.for].' },
      { prop: 'required', type: 'boolean', defaultVal: 'false', description: 'Renders required asterisk indicator.' },
      { prop: 'optional', type: 'boolean', defaultVal: 'false', description: 'Renders muted Optional pill badge when not required.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Typographic scale.' },
      { prop: 'hint', type: 'string', defaultVal: "''", description: 'Optional sub-caption displayed below the label.' },
      { prop: 'invalid / disabled', type: 'boolean', defaultVal: 'false', description: 'Visual state modifiers.' },
    ],
    tokens: ['--n-text-2', '--n-text-3', '--n-color-danger', '--n-surface-3', '--n-border-1'],
    classes: ['.n-label', '.n-label--sm', '.n-label--lg', '.n-label--invalid', '.n-label--disabled'],
    dos: ['Always bind [forId] to the paired control ID so clicking the label focuses the input.'],
    donts: ['Avoid marking both required and optional simultaneously; required takes precedence.'],
    a11yUseCases: ['Expand click target of checkboxes, radios, and text inputs via native <label for>', 'Hide decorative asterisks with aria-hidden="true" while pairing with native required/aria-required on the input'],
    keyboard: [
      { key: 'Click on label', action: 'Transfers focus directly to the associated form control.' },
    ],
    ariaNotes: 'Renders semantic <label> without extra wrapper landmarks so assistive technologies announce fields cleanly.',
  },
  {
    slug: 'listbox',
    name: 'Listbox',
    symbol: 'NListbox',
    selector: 'n-listbox',
    category: 'Selection & Forms',
    summary: 'Always-visible single or multi-select option list with typeahead search, roving aria-activedescendant, and CVA.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-listbox--docs'),
    liveHeight: 340,
    liveStories: [
      { label: 'Single & Multiple', id: 'forms-listbox--single-and-multiple' },
      { label: 'Playground', id: 'forms-listbox--playground' },
    ],
    sourceDir: 'packages/ui/src/listbox',
    usageCode: `import { NListbox } from '@neuralangular/angular-ui';

<n-listbox
  label="Target Runtimes"
  [options]="runtimes"
  [multiple]="true"
  formControlName="selectedRuntimes"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: "''", description: 'Visible heading bound via aria-labelledby.' },
      { prop: 'options', type: 'T[]', defaultVal: '[]', description: 'Array of primitive or object options.' },
      { prop: 'field', type: 'string | undefined', defaultVal: 'undefined', description: 'Property key when options are objects.' },
      { prop: 'multiple', type: 'boolean', defaultVal: 'false', description: 'Enables multi-selection.' },
      { prop: 'value', type: 'model<T | T[] | null>', defaultVal: 'null', description: 'Two-way value binding.' },
    ],
    tokens: ['--n-surface-2', '--n-field-border', '--n-color-primary-bright', '--n-gradient-primary-secondary'],
    classes: ['.nn-listbox', '.nn-lb-item', '.nn-lb-check', '.nn-lb-item--active'],
    dos: ['Use Listbox when users benefit from seeing all available options simultaneously without opening a dropdown.'],
    donts: ['Avoid Listbox inside cramped horizontal toolbars; use NSelect instead.'],
    a11yUseCases: ['Support printable typeahead character jumping via OptionTypeahead', 'Expose aria-multiselectable when multiple=true'],
    keyboard: [
      { key: 'ArrowDown / ArrowUp', action: 'Moves active option highlight.' },
      { key: 'Home / End', action: 'Jumps to first or last option.' },
      { key: 'Space / Enter', action: 'Toggles or commits selection.' },
      { key: 'Type letters', action: 'Jumps to matching option via OptionTypeahead.' },
    ],
    ariaNotes: 'Follows WAI-ARIA Listbox pattern with deterministic APP_ID option IDs and full CVA support.',
  },
  {
    slug: 'rating',
    name: 'Rating',
    symbol: 'NRating',
    selector: 'n-rating',
    category: 'Selection & Forms',
    summary: 'Interactive star rating selector supporting configurable max stars, readonly display, disabled state, and CVA.',
    heroTone: 'cyan',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-rating--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Playground', id: 'forms-rating--playground' },
      { label: 'Readonly', id: 'forms-rating--readonly' },
      { label: 'Disabled', id: 'forms-rating--disabled' },
    ],
    sourceDir: 'packages/ui/src/rating',
    usageCode: `import { NRating } from '@neuralangular/angular-ui';

<n-rating label="Model Quality" [stars]="5" formControlName="score" />`,
    specs: [
      { prop: 'stars', type: 'number', defaultVal: '5', description: 'Total number of star controls.' },
      { prop: 'value', type: 'model<number>', defaultVal: '0', description: 'Selected star score.' },
      { prop: 'readonly', type: 'boolean', defaultVal: 'false', description: 'Displays score without allowing interaction.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables rating interaction.' },
    ],
    tokens: ['--n-color-warning', '--n-text-4', '--n-focus-ring'],
    classes: ['.n-rating', '.n-rating__star', '.n-rating__star--active'],
    dos: ['Use Rating for qualitative 1–5 feedback scores or model evaluation benchmarks.'],
    donts: ['Avoid Rating for precise numeric percentages; use NSlider or NInputNumber.'],
    a11yUseCases: ['Announce current star count cleanly to screen readers', 'Support keyboard navigation across star controls'],
    keyboard: [
      { key: 'ArrowRight / ArrowLeft', action: 'Moves between star ratings.' },
      { key: 'Enter / Space', action: 'Commits the focused rating.' },
    ],
    ariaNotes: 'Integrates cleanly with Angular Reactive Forms via NG_VALUE_ACCESSOR.',
  },
  {
    slug: 'select-button',
    name: 'SelectButton',
    symbol: 'NSelectButton',
    selector: 'n-select-button',
    category: 'Selection & Forms',
    summary: 'Segmented button bar for single or multi-choice toggles with compact horizontal layout and CVA support.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-select-button--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'Default', id: 'forms-select-button--default' },
      { label: 'Multiple', id: 'forms-select-button--multiple' },
    ],
    sourceDir: 'packages/ui/src/select-button',
    usageCode: `import { NSelectButton } from '@neuralangular/angular-ui';

<n-select-button
  [options]="['Prerender', 'SSR', 'Client']"
  formControlName="renderMode"
/>`,
    specs: [
      { prop: 'options', type: 'T[]', defaultVal: '[]', description: 'Segmented option list.' },
      { prop: 'field', type: 'string | undefined', defaultVal: 'undefined', description: 'Label property for object options.' },
      { prop: 'multiple', type: 'boolean', defaultVal: 'false', description: 'Allows toggling multiple segments.' },
      { prop: 'value', type: 'model<T | T[] | null>', defaultVal: 'null', description: 'Active selection.' },
    ],
    tokens: ['--n-surface-2', '--n-field-border', '--n-color-primary', '--n-radius-md'],
    classes: ['.n-select-button', '.n-select-button__item'],
    dos: ['Limit SelectButton to 2–5 short mutually exclusive or toggleable options.'],
    donts: ['Do not put 10+ long labels inside SelectButton; use NSelect or NListbox.'],
    a11yUseCases: ['Communicate active pressed state for every segment', 'Support keyboard traversal across buttons'],
    keyboard: [
      { key: 'Tab / Arrow keys', action: 'Moves focus between segments.' },
      { key: 'Space / Enter', action: 'Selects or toggles the focused segment.' },
    ],
    ariaNotes: 'Implements ControlValueAccessor and exposes pressed/checked state clearly.',
  },
  {
    slug: 'slider',
    name: 'Slider',
    symbol: 'NSlider',
    selector: 'n-slider',
    category: 'Selection & Forms',
    summary: 'Continuous and stepped range slider with token-mapped progress track, live monospace readout, and CVA support.',
    heroTone: 'cyan',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-slider--docs'),
    liveHeight: 300,
    liveStories: [
      { label: 'Colors', id: 'forms-slider--colors' },
      { label: 'Default', id: 'forms-slider--default' },
    ],
    sourceDir: 'packages/ui/src/slider',
    usageCode: `import { NSlider } from '@neuralangular/angular-ui';

<n-slider
  label="Canary Traffic Split (%)"
  [min]="0"
  [max]="100"
  [step]="5"
  [value]="35"
  (valueChange)="setSplit($event)"
/>`,
    specs: [
      { prop: 'label', type: 'string | undefined', defaultVal: 'undefined', description: 'Visible slider label.' },
      { prop: 'min / max / step', type: 'number', defaultVal: '0 / 100 / 1', description: 'Range scale parameters.' },
      { prop: 'value', type: 'number', defaultVal: '0', description: 'Current numeric value.' },
      { prop: 'showValue', type: 'boolean', defaultVal: 'true', description: 'Displays numeric value badge.' },
      { prop: 'color', type: 'NSliderColor', defaultVal: "'primary'", description: 'Accent fill color token.' },
    ],
    tokens: ['--n-color-primary', '--n-color-secondary', '--n-surface-3', '--n-focus-ring', '--n-font-mono'],
    classes: ['.n-slider', '.n-slider__track', '.n-slider__value'],
    dos: ['Enable [showValue]="true" so users can see the exact value while dragging or stepping via keyboard.'],
    donts: ['Avoid sliders without numeric readouts when exact thresholds matter (e.g. canary rollouts).'],
    a11yUseCases: ['Leverage native range input keyboard stepping (Arrows, PageUp/Down, Home/End)', 'Associate visible label directly with range input'],
    keyboard: [
      { key: 'ArrowRight / ArrowUp', action: 'Increases value by step.' },
      { key: 'ArrowLeft / ArrowDown', action: 'Decreases value by step.' },
      { key: 'Home / End', action: 'Jumps to min or max.' },
    ],
    ariaNotes: 'Built on native <input type="range"> for universal screen-reader and touch support.',
  },
  {
    slug: 'textarea',
    name: 'Textarea',
    symbol: 'NTextarea',
    selector: 'n-textarea',
    category: 'Selection & Forms',
    summary: 'Multi-line text input with label, helper/error copy, character count, size variants, and Reactive Forms CVA.',
    heroTone: 'blue',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-textarea--docs'),
    liveHeight: 320,
    liveStories: [
      { label: 'With Helpers', id: 'forms-textarea--with-helpers' },
      { label: 'Sizes', id: 'forms-textarea--sizes' },
      { label: 'States', id: 'forms-textarea--states' },
      { label: 'Playground', id: 'forms-textarea--playground' },
    ],
    sourceDir: 'packages/ui/src/textarea',
    usageCode: `import { NTextarea } from '@neuralangular/angular-ui';

<n-textarea
  label="System Prompt"
  [rows]="4"
  placeholder="Describe assistant behavior..."
  formControlName="systemPrompt"
/>`,
    specs: [
      { prop: 'label', type: 'string', defaultVal: 'undefined', description: 'Field label.' },
      { prop: 'rows', type: 'number', defaultVal: '4', description: 'Initial visible text rows.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Padding and typography scale.' },
      { prop: 'hint / error', type: 'string', defaultVal: 'undefined', description: 'Helper or validation feedback.' },
      { prop: 'disabled', type: 'boolean', defaultVal: 'false', description: 'Disables editing.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-field-border-focus', '--n-focus-ring', '--n-color-danger'],
    classes: ['.n-textarea', '.n-textarea__control', '.n-textarea--invalid', '.n-textarea--disabled'],
    dos: ['Set [rows] proportional to the expected message length so users do not scroll inside a 2-line box.'],
    donts: ['Do not use NTextarea for single-line identifiers; use NInput instead.'],
    a11yUseCases: ['Wire error and hint IDs through aria-describedby', 'Set aria-invalid when error copy is present'],
    keyboard: [
      { key: 'Enter', action: 'Inserts a newline inside the multi-line text area.' },
      { key: 'Tab', action: 'Moves focus to the next form control.' },
    ],
    ariaNotes: 'Full ControlValueAccessor implementation with deterministic SSR-safe IDs.',
  },
  {
    slug: 'toggle-button',
    name: 'ToggleButton',
    symbol: 'NToggleButton',
    selector: 'n-toggle-button',
    category: 'Selection & Forms',
    summary: 'Binary pressed/unpressed button surface with distinct on/off labels and icons plus ControlValueAccessor integration.',
    heroTone: 'violet',
    badge: 'CVA',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-toggle-button--docs'),
    liveHeight: 240,
    liveStories: [
      { label: 'States', id: 'forms-toggle-button--states' },
      { label: 'Default', id: 'forms-toggle-button--default' },
    ],
    sourceDir: 'packages/ui/src/toggle-button',
    usageCode: `import { NToggleButton } from '@neuralangular/angular-ui';

<n-toggle-button
  onLabel="AI Guard Active"
  offLabel="Enable AI Guard"
  onIcon="shield"
  offIcon="sparkles"
  formControlName="aiGuard"
/>`,
    specs: [
      { prop: 'checked', type: 'model<boolean>', defaultVal: 'false', description: 'Pressed state.' },
      { prop: 'onLabel / offLabel', type: 'string', defaultVal: "''", description: 'Visible labels for pressed and unpressed states.' },
      { prop: 'onIcon / offIcon', type: 'string | undefined', defaultVal: 'undefined', description: 'Optional Lucide registry icon names.' },
      { prop: 'change', type: 'output<boolean>', defaultVal: '-', description: 'Emits the next boolean state.' },
    ],
    tokens: ['--n-surface-2', '--n-field-border', '--n-color-primary', '--n-focus-ring'],
    classes: ['.n-toggle-button', '.n-toggle-button--active'],
    dos: ['Use ToggleButton in toolbars or filter bars where a button footprint communicates mode activation clearly.'],
    donts: ['Avoid changing button width wildly between onLabel and offLabel inside fixed-width toolbars.'],
    a11yUseCases: ['Expose aria-pressed state accurately to assistive technologies', 'Provide clear text labels alongside icons'],
    keyboard: [
      { key: 'Space / Enter', action: 'Toggles the pressed state.' },
    ],
    ariaNotes: 'Uses native <button type="button" [attr.aria-pressed]> with full ControlValueAccessor parity.',
  },
  {
    slug: 'tree-select',
    name: 'TreeSelect',
    symbol: 'NTreeSelect',
    selector: 'n-tree-select',
    category: 'Selection & Forms',
    summary: 'Hierarchical tree dropdown supporting single or multi-select chips, live branch filtering, expand/collapse nodes, and CVA.',
    heroTone: 'violet',
    badge: 'New',
    cvaSupported: true,
    storybookPath: sb('/docs/forms-treeselect--docs'),
    liveHeight: 390,
    liveStories: [
      { label: 'Preview Open', id: 'forms-treeselect--preview-open' },
      { label: 'Single Selection', id: 'forms-treeselect--single-selection' },
      { label: 'Playground', id: 'forms-treeselect--playground' },
    ],
    sourceDir: 'packages/ui/src/tree-select',
    usageCode: `import { NTreeSelect, type NTreeSelectNode } from '@neuralangular/angular-ui';

<n-tree-select
  label="Workspace Targets"
  [options]="workspaceTree"
  selectionMode="multiple"
  display="chip"
  [filter]="true"
  formControlName="targets"
/>`,
    scientificSpec: {
      heading: 'Flattened Virtual-Ready Tree Traversal & Live Filter',
      summary: 'Projects nested NTreeSelectNode trees into a flat reactive array with ancestor preservation whenever a descendant matches the filter query.',
      metrics: [
        { label: 'Selection Modes', value: 'Single / Multi', note: 'Supports comma summary or removable chips' },
        { label: 'Live Search', value: 'Subtree-aware', note: 'Auto-expands matching branches while filtering' },
        { label: 'Forms Binding', value: 'string | string[]', note: 'Key-based deterministic CVA value contract' },
      ],
      invariants: [
        {
          title: 'Ancestor visibility during search',
          formula: 'matchesQuery(node) <=> labelIncludes(node) || exists(child: matchesQuery(child))',
          detail: 'Parent folders stay visible and expanded whenever any nested descendant matches the search query.',
        },
      ],
    },
    useCases: [
      {
        id: 'UC-01',
        domain: 'Monorepo & RBAC Consoles',
        title: 'Multi-Target Build & Permission Scoping',
        context: 'Engineers select multiple packages/apps or organizational units from a nested hierarchy.',
        recommendedPattern: 'Combine selectionMode="multiple", display="chip", and [filter]="true" so selected targets can be audited and removed directly from the trigger.',
        whyItWorks: 'Combines hierarchical clarity with instant substring search and zero-click chip removal.',
        antiPattern: 'Using flat NSelect with manual indentation spaces that break keyboard typeahead and screen-reader hierarchy.',
      },
    ],
    doDontPairs: [
      {
        doTitle: 'Enable [filter]="true" on trees with >12 nodes',
        doDetail: 'Auto-expansion on filter lets keyboard users reach deep leaves in two keystrokes.',
        dontTitle: 'Avoid duplicate node.key values across branches',
        dontDetail: 'Every NTreeSelectNode must carry a globally unique key for deterministic selection and CVA persistence.',
      },
    ],
    specs: [
      { prop: 'options', type: 'NTreeSelectNode<T>[]', defaultVal: '[]', description: 'Hierarchical tree nodes with unique key and label.' },
      { prop: 'selectionMode', type: "'single' | 'multiple'", defaultVal: "'single'", description: 'Single key or string[] multi-selection.' },
      { prop: 'display', type: "'comma' | 'chip'", defaultVal: "'comma'", description: 'Trigger display format in multiple mode.' },
      { prop: 'filter', type: 'boolean', defaultVal: 'false', description: 'Enables live subtree search input inside dropdown.' },
      { prop: 'clearable', type: 'boolean', defaultVal: 'true', description: 'Adds inline clear button.' },
      { prop: 'nodeSelect / nodeUnselect', type: 'output<NTreeSelectNode<T>>', defaultVal: '-', description: 'Emits toggled node metadata.' },
    ],
    tokens: ['--n-field-bg', '--n-field-border', '--n-surface-2', '--n-elevation-4', '--n-color-primary-bright'],
    classes: ['.n-tree-select', '.n-tree-select__trigger', '.n-tree-select__panel', '.n-tree-select__row', '.n-tree-select__chip'],
    dos: ['Use unique stable keys (e.g. "packages/ui") so form values survive label renames.'],
    donts: ['Do not use TreeSelect for flat option lists; NSelect or NAutoComplete is simpler and lighter.'],
    a11yUseCases: ['Expose role="tree" and aria-multiselectable on the dropdown panel', 'Provide explicit Expand/Collapse aria-labels on branch chevrons'],
    keyboard: [
      { key: 'Enter / Space / ArrowDown', action: 'Opens the tree dropdown panel.' },
      { key: 'Escape', action: 'Closes the panel and marks control touched.' },
    ],
    ariaNotes: 'Implements role="combobox" trigger with aria-haspopup="tree", per-node aria-expanded/aria-selected, and SSR-safe APP_ID identifiers.',
  },
];
