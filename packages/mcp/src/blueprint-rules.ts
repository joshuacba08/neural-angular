export const RULE_TOPICS = [
  'tokens',
  'anti-slop',
  'layout',
  'states',
  'accessibility',
  'ssr',
  'angular',
  'motion',
] as const;

export type RuleTopic = (typeof RULE_TOPICS)[number];

export const TOKEN_GROUPS = [
  'color',
  'surface',
  'text',
  'border',
  'spacing',
  'radius',
  'typography',
  'elevation',
  'glow',
  'motion',
  'zIndex',
] as const;

export type TokenGroup = (typeof TOKEN_GROUPS)[number];

const RULES_BY_TOPIC: Record<
  RuleTopic,
  { title: string; rules: readonly string[] }
> = {
  tokens: {
    title: 'Design Tokens (--n-*)',
    rules: [
      'Use Neural Angular CSS custom properties (`--n-*`) for every color, surface, border, spacing, radius, shadow and transition. Do not hardcode `#hex`, `rgb()` or `hsl()` colors in component styles.',
      'Follow the surface elevation ladder: `--n-bg-canvas` (outer viewport) -> `--n-bg-base` (page background) -> `--n-surface-1` (cards/sidebars) -> `--n-surface-2` (raised panels/controls) -> `--n-surface-3` (table headers/wells) -> `--n-surface-4` (tooltips/popovers).',
      'Use `--n-text-1` (primary), `--n-text-2` (secondary/descriptions) and `--n-text-3` (muted metadata/placeholders). Never hardcode `#fff` or `#000` so light and dark modes work automatically.',
      'Use semantic status tokens only for actual meaning: `--n-color-success`, `--n-color-warning`, `--n-color-danger`, `--n-color-info` (and their `-alpha-10` tints for subtle badges/banners).',
      'For inverted high-contrast pills or callouts, use `--n-contrast-bg` with `--n-contrast-fg`.',
      'Custom brand palettes belong in `defineNeuralTheme(...)` passed to `provideNeuralTheme({ themes: [...] })`, never scattered as raw hex values across components.',
    ],
  },
  'anti-slop': {
    title: 'Visual Restraint (Anti-AI-Slop)',
    rules: [
      'Avoid gratuitous purple/magenta gradients everywhere. Reserve `--n-gradient-gemini` and `n-glow-card` for at most ONE focal AI/hero element per screen.',
      'Establish one clear focal point per view and at most ONE `variant="primary"` button per header, card footer or dialog. Secondary actions use `secondary` or `ghost`.',
      'Avoid generic 3-equal-column cards with identical icon circles and placeholder copy. Match layout density and hierarchy to the real user workflow.',
      'Prefer crisp 1px borders (`--n-border-1` / `--n-border-2`) and surface contrast (`--n-surface-1` vs `--n-surface-2`) over heavy stacked drop shadows.',
      'Do not clutter screens with decorative badges, pulsing dots or sparklines unless they convey live, actionable data.',
      'Keep copy concise and domain-specific: real labels, realistic numbers and units, never "Lorem ipsum", "Feature 1", or generic marketing clichés.',
    ],
  },
  layout: {
    title: 'Layout & Composition',
    rules: [
      'Use `n-shell` + `n-sidebar` + `n-app-bar` / `n-toolbar` for authenticated workspaces and `n-page-header` for view titles, breadcrumbs and primary page actions.',
      'Use `n-navbar` (Angular UI 0.7.0 or later) as the top navigation of a site, with `n-navbar-item` on each link with `routerLink`. It finds the current link and has its own mobile menu: do not add `routerLinkActive`, an active class or a drawer.',
      'Respect consistent spacing rhythm using `--n-space-2` (8px), `--n-space-3` (12px), `--n-space-4` (16px), `--n-space-6` (24px) and `--n-space-8` (32px).',
      'Use `n-split-view` or `n-splitter` for master-detail, editor+preview, or canvas+inspector layouts rather than ad-hoc fixed pixel columns.',
      'Design mobile-first or responsive grids (`grid-template-columns: repeat(auto-fit, minmax(..., 1fr))` or media queries) so multi-column panels collapse cleanly below 768px.',
      'For mobile/Capacitor views, honor safe-area tokens (`--n-safe-top`, `--n-safe-bottom`) and use `n-bottom-nav` / `n-bottom-sheet` for thumb-friendly navigation.',
    ],
  },
  states: {
    title: 'Required UI States',
    rules: [
      'Every async or data-driven view must explicitly render: loading (`n-skeleton`, `n-spinner`, or `n-morph-loader`), empty (`n-empty-state` with a helpful CTA), and error (`n-alert` or `n-message` with retry).',
      'Pending actions must bind `[loading]="isSaving()"` on `n-button` and disable duplicate submissions while in flight.',
      'Forms must show inline field-level validation messages after touch/submit and preserve user input when a server error occurs.',
      'Destructive actions (`variant="danger"`) require confirmation (`n-confirm-dialog` or `n-confirm-popup`) before executing.',
    ],
  },
  accessibility: {
    title: 'Accessibility (WCAG 2.1 AA)',
    rules: [
      'Every icon-only `n-button` or native `<button>` must have a descriptive `aria-label` (or `title` + `aria-label`).',
      'Pair every form control (`n-input`, `n-select`, `n-textarea`, `n-datepicker`) with an explicit label (`label` input, `n-label`, `n-float-label`, or `n-ifta-label`) — never rely solely on `placeholder`.',
      'Keep exactly one `<h1>` per page (usually inside `n-page-header` or the hero) and do not skip heading levels.',
      'Never remove focus outlines without replacing them with `box-shadow: var(--n-focus-ring)`.',
      'Never use color alone to communicate status — pair color dots or badges with text or an icon.',
      'Ensure custom themes meet at least 4.5:1 contrast for normal text and 3:1 for large text and UI controls (verify with `design_theme`).',
    ],
  },
  ssr: {
    title: 'SSR & Hydration Safety',
    rules: [
      'Never touch `window`, `document`, `navigator`, `location`, `localStorage`, `sessionStorage` or `ResizeObserver` directly in constructors, field initializers, or `ngOnInit` without guarding.',
      'Guard browser-only logic with `isPlatformBrowser(inject(PLATFORM_ID))` or run DOM work inside `afterNextRender(() => { ... })`.',
      'Avoid non-deterministic initial render values (`Math.random()`, `Date.now()`, `window.innerWidth`) in templates to prevent Angular hydration mismatches.',
      'Ensure theme setup uses `provideNeuralTheme()` so the document color scheme hydrates cleanly without layout shift.',
    ],
  },
  angular: {
    title: 'Angular 22 & Neural Conventions',
    rules: [
      'Always import Neural symbols from the package root (`@neuralangular/angular-ui`, `@neuralangular/angular-charts`, `@neuralangular/angular-flow`, `@neuralangular/angular-editor`, `@neuralangular/angular-scheduler`, `@neuralangular/angular-mobile`) — never deep subpaths like `@neuralangular/angular-ui/button`. The only other entry points are `@neuralangular/angular-flow/core`, `@neuralangular/angular-flow/layouts`, `@neuralangular/angular-flow/export` and `@neuralangular/angular-flow/notations`.',
      'Write standalone components with `OnPush` change detection, which is the default from Angular 22, and `signal()`, `computed()`, `input()`, `output()` and `inject()`.',
      'Use modern Angular control flow (`@if`, `@for (item of items(); track item.id)`, `@switch`, `@defer`) instead of legacy `*ngIf` / `*ngFor` / `*ngSwitch`.',
      'Include every used Neural component/directive in the component `imports` array and verify with `validate_usage` or `audit_ui`.',
    ],
  },
  motion: {
    title: 'Motion & Expressive Physics',
    rules: [
      'Use `--n-transition-fast` (150ms) for micro-interactions (hover, focus, toggles), `--n-transition-base` (250ms) for panels/cards, and `--n-transition-expressive` for playful spatial transitions when `motionScheme: "expressive"` is active.',
      'Keep entrance animations (`[nAnimateOnScroll]`, `[nExpressiveMorph]`) subtle and optional — never hide critical above-the-fold content waiting on scroll observers.',
      'Always respect `prefers-reduced-motion: reduce` when writing custom CSS animations or transitions.',
    ],
  },
};

const TOKEN_REFERENCE: Record<
  TokenGroup,
  { purpose: string; tokens: readonly string[] }
> = {
  color: {
    purpose: 'Brand accents, semantic status colors, and 10% alpha tints',
    tokens: [
      '--n-color-primary',
      '--n-color-primary-bright',
      '--n-color-primary-light',
      '--n-color-primary-deep',
      '--n-color-primary-alpha-10',
      '--n-color-secondary',
      '--n-color-secondary-bright',
      '--n-color-secondary-deep',
      '--n-color-secondary-alpha-10',
      '--n-color-tertiary',
      '--n-color-tertiary-bright',
      '--n-color-tertiary-deep',
      '--n-color-tertiary-alpha-10',
      '--n-color-success',
      '--n-color-success-alpha-10',
      '--n-color-warning',
      '--n-color-warning-alpha-10',
      '--n-color-danger',
      '--n-color-danger-alpha-10',
      '--n-color-info',
      '--n-color-info-alpha-10',
    ],
  },
  surface: {
    purpose:
      'Layered dark/light background ladder and inverted contrast surfaces',
    tokens: [
      '--n-bg-canvas',
      '--n-bg-base',
      '--n-surface-1',
      '--n-surface-2',
      '--n-surface-3',
      '--n-surface-4',
      '--n-well-bg',
      '--n-overlay',
      '--n-overlay-backdrop-bg',
      '--n-contrast-bg',
      '--n-contrast-fg',
      '--n-contrast-fg-muted',
      '--n-contrast-border',
    ],
  },
  text: {
    purpose: 'Theme-adaptive ink hierarchy (auto-flips between dark and light)',
    tokens: ['--n-text-1', '--n-text-2', '--n-text-3', '--n-text-4'],
  },
  border: {
    purpose: 'Subtle hairlines, interactive field borders, and focus ring',
    tokens: [
      '--n-border-0',
      '--n-border-1',
      '--n-border-2',
      '--n-border-3',
      '--n-field-bg',
      '--n-field-bg-hover',
      '--n-field-border',
      '--n-field-border-hover',
      '--n-field-border-focus',
      '--n-focus-ring',
    ],
  },
  spacing: {
    purpose: '4px-based layout spacing scale and chrome dimensions',
    tokens: [
      '--n-space-1 (4px)',
      '--n-space-2 (8px)',
      '--n-space-3 (12px)',
      '--n-space-4 (16px)',
      '--n-space-5 (20px)',
      '--n-space-6 (24px)',
      '--n-space-8 (32px)',
      '--n-space-10 (40px)',
      '--n-space-12 (48px)',
      '--n-space-16 (64px)',
      '--n-sidebar-width-sm (220px)',
      '--n-sidebar-width-md (264px)',
      '--n-sidebar-width-lg (312px)',
      '--n-app-bar-height (56px)',
      '--n-navbar-height (60px)',
      '--n-toolbar-height (60px)',
      '--n-safe-top',
      '--n-safe-bottom',
    ],
  },
  radius: {
    purpose:
      'Border radius scale (automatically derived by defineNeuralTheme radiusMd)',
    tokens: [
      '--n-radius-none (0)',
      '--n-radius-xs (4px)',
      '--n-radius-sm (8px)',
      '--n-radius-md (12px)',
      '--n-radius-lg (16px)',
      '--n-radius-xl (20px)',
      '--n-radius-2xl (24px)',
      '--n-radius-3xl (32px)',
      '--n-radius-full (9999px)',
    ],
  },
  typography: {
    purpose: 'Font stacks, weights and rem size scale',
    tokens: [
      '--n-font-display',
      '--n-font-body',
      '--n-font-mono',
      '--n-font-weight-regular (400)',
      '--n-font-weight-medium (500)',
      '--n-font-weight-semibold (600)',
      '--n-font-weight-bold (700)',
      '--n-font-size-12 (0.75rem)',
      '--n-font-size-13 (0.8125rem)',
      '--n-font-size-14 (0.875rem)',
      '--n-font-size-16 (1rem)',
      '--n-font-size-18 (1.125rem)',
      '--n-font-size-20 (1.25rem)',
      '--n-font-size-24 (1.5rem)',
      '--n-font-size-32 (2rem)',
      '--n-font-size-40 (2.5rem)',
      '--n-font-size-48 (3rem)',
    ],
  },
  elevation: {
    purpose:
      'Theme-calibrated shadows (deep in dark mode, soft slate in light mode)',
    tokens: [
      '--n-elevation-0',
      '--n-elevation-1',
      '--n-elevation-2',
      '--n-elevation-3',
      '--n-elevation-4',
      '--n-elevation-5',
    ],
  },
  glow: {
    purpose:
      'Accent glows — use sparingly on at most one focal/AI highlight per screen',
    tokens: [
      '--n-glow-primary-xs',
      '--n-glow-primary-sm',
      '--n-glow-primary-md',
      '--n-glow-secondary-sm',
      '--n-glow-tertiary-sm',
      '--n-glow-gradient-sm',
      '--n-glow-success-sm',
      '--n-glow-danger-sm',
      '--n-gradient-gemini',
      '--n-gradient-primary-secondary',
      '--n-gradient-surface',
    ],
  },
  motion: {
    purpose: 'Standard easing and expressive CSS linear() spring physics',
    tokens: [
      '--n-ease-standard',
      '--n-ease-decelerate',
      '--n-ease-spring',
      '--n-spring-spatial-fast',
      '--n-spring-spatial-default',
      '--n-duration-fast (150ms)',
      '--n-duration-base (250ms)',
      '--n-duration-slow (350ms)',
      '--n-transition-fast',
      '--n-transition-base',
      '--n-transition-slow',
      '--n-transition-expressive',
    ],
  },
  zIndex: {
    purpose: 'Coordinated stacking layers',
    tokens: [
      '--n-z-sticky (200)',
      '--n-z-overlay (300)',
      '--n-z-modal (400)',
      '--n-z-toast (500)',
    ],
  },
};

export interface DesignRulesOptions {
  topics?: readonly RuleTopic[];
  tokenGroups?: readonly TokenGroup[];
}

/** Formats Neural Angular design, accessibility, SSR and token rules. */
export function describeDesignRules({
  topics,
  tokenGroups,
}: DesignRulesOptions = {}): string {
  const selectedTopics =
    topics && topics.length > 0 ? topics : [...RULE_TOPICS];
  const lines = ['# Neural Angular Design & Implementation Rules'];

  for (const topic of selectedTopics) {
    const section = RULES_BY_TOPIC[topic];
    lines.push('', `## ${section.title}`);
    for (const rule of section.rules) {
      lines.push(`- ${rule}`);
    }
  }

  const selectedTokens =
    tokenGroups && tokenGroups.length > 0
      ? tokenGroups
      : selectedTopics.includes('tokens')
        ? [...TOKEN_GROUPS]
        : [];

  if (selectedTokens.length > 0) {
    lines.push('', '# Token Reference (--n-*)');
    for (const group of selectedTokens) {
      const ref = TOKEN_REFERENCE[group];
      lines.push(
        '',
        `## ${group} — ${ref.purpose}`,
        ref.tokens.map((token) => `\`${token}\``).join(', '),
      );
    }
  }

  return lines.join('\n');
}
