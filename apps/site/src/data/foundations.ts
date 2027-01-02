export interface FoundationNavItem {
  label: string;
  href: string;
  icon: string;
  description: string;
  keywords: string;
  badge?: string;
  badgeTone?: 'new' | 'updated';
}

export interface FoundationNavGroup {
  title: string;
  items: FoundationNavItem[];
}

export interface TokenSpecimen {
  token: string;
  value: string;
  group:
    | 'Color'
    | 'Status'
    | 'Surface'
    | 'Text'
    | 'Border'
    | 'Gradient'
    | 'Typography'
    | 'Spacing'
    | 'Radius'
    | 'Elevation'
    | 'Glow'
    | 'Motion'
    | 'Z-Index';
  role: string;
  previewType?: 'color' | 'gradient' | 'shadow' | 'radius' | 'space' | 'text' | 'z';
  contrastOnBase?: string;
}

export const foundationsNavGroups: FoundationNavGroup[] = [
  {
    title: 'Architecture & Modes',
    items: [
      {
        label: 'Overview',
        href: '/foundations',
        icon: 'layers',
        description: 'Architecture of the 9 CSS layers, public --n-* contract, and modular stylesheet imports.',
        keywords: 'foundations overview css layers import architecture tokens utilities',
      },
      {
        label: 'Styling Modes',
        href: '/foundations/styling-modes',
        icon: 'blocks',
        description: 'Styled Mode, Modular/Tokens-Only layering, Scoped Isolation, and Tailwind CSS v4 coexistence & cascade limitations.',
        keywords: 'styled unstyled isolated mode tailwind css layer theme integration cascade specificity',
        badge: 'New',
        badgeTone: 'new',
      },
      {
        label: 'Theme & Dark/Light',
        href: '/foundations/theme',
        icon: 'contrast',
        description: 'Built-in dark and light palettes, NeuralThemeService, provideNeuralTheme(), system mode, and scoped theme containers.',
        keywords: 'theme dark light system provideNeuralTheme NeuralThemeService data-n-theme override',
      },
      {
        label: 'Theme Generator',
        href: '/foundations/theme-generator',
        icon: 'wand-sparkles',
        description: 'Interactive theme studio with live component preview, WCAG contrast checks, shareable #theme URLs, and CSS/Angular/Tailwind export.',
        keywords: 'theme generator custom theme defineNeuralTheme presets randomize share url css tailwind wcag studio',
        badge: 'New',
        badgeTone: 'new',
      },
    ],
  },
  {
    title: 'Visual Language',
    items: [
      {
        label: 'Color Palette',
        href: '/foundations/colors',
        icon: 'palette',
        description: 'Brand ramps, semantic statuses, 6-step matte surface ladder, WCAG contrast ratios, and Gemini gradients.',
        keywords: 'color palette primary secondary tertiary surface ladder contrast wcag gradients hex',
      },
      {
        label: 'Typography',
        href: '/foundations/typography',
        icon: 'type',
        description: 'Plus Jakarta Sans & JetBrains Mono, 17-step --n-font-size-* scale, weights, and .sz-* utility classes.',
        keywords: 'typography font Plus Jakarta Sans JetBrains Mono scale weight sz-64 mono line height',
      },
      {
        label: 'Spacing & Rounded',
        href: '/foundations/spacing-radius',
        icon: 'ruler',
        description: '4px spacing grid (--n-space-1..32), layout dimensions, 9 corner radii (--n-radius-none..full), and .p-s* / .r-* helpers.',
        keywords: 'spacing padding margin gap rounded radius border-radius p-s4 m-s4 r-lg layout width',
      },
      {
        label: 'Elevation & Glows',
        href: '/foundations/elevation-glows',
        icon: 'sparkles',
        description: '6 elevation shadow levels (--n-elevation-0..5), optical glows (--n-glow-*), glass panels, neon chips, and z-index layers.',
        keywords: 'elevation shadow glow z-index glass neon chip gradient card elev-3 glow-gemini',
      },
    ],
  },
  {
    title: 'Utilities & Registry',
    items: [
      {
        label: 'Utilities & Motion',
        href: '/foundations/utilities-motion',
        icon: 'wind',
        description: '23 GPU-composited .n-anim-* keyframes, duration/delay/easing modifiers, hover micro-interactions, and WCAG 2.3.3 reduced-motion.',
        keywords: 'utilities motion animation keyframes n-anim slide zoom flip blur hover lift ripple reduced motion',
        badge: '23',
        badgeTone: 'updated',
      },
      {
        label: 'Neural Expressive',
        href: '/foundations/expressive',
        icon: 'shapes',
        description: 'Material 3 Expressive-inspired spring physics (CSS linear()), pill-to-squircle morphing, connected button groups, <n-shape>, and <n-morph-loader>.',
        keywords: 'expressive material 3 spring physics linear morph shape clover cookie starburst loader wavy floating toolbar',
        badge: 'New',
        badgeTone: 'new',
      },
      {
        label: 'Icons',
        href: '/foundations/icons',
        icon: 'smile',
        description: 'Interactive explorer of all 74 curated Lucide icons, <n-icon> sizing/spin/stroke API, and custom SVG registration.',
        keywords: 'icons lucide n-icon svg glyph registry provideNeuralIcons ng-icons spin stroke explorer',
        badge: '74',
        badgeTone: 'new',
      },
      {
        label: 'Tokens Explorer',
        href: '/foundations/tokens',
        icon: 'sliders-horizontal',
        description: 'Instant searchable registry of all 12 public --n-* CSS custom property groups with 1-click var() copy.',
        keywords: 'tokens explorer css variables custom properties search reference contract --n-',
        badge: '128',
        badgeTone: 'updated',
      },
    ],
  },
];

export const foundationsFlatItems: FoundationNavItem[] = foundationsNavGroups.flatMap(
  (g) => g.items,
);

export const brandColorTokens: TokenSpecimen[] = [
  { token: '--n-color-primary', value: '#4285f4', group: 'Color', role: 'Primary interactive accent (Neural Blue)', previewType: 'color', contrastOnBase: '5.5:1 AA' },
  { token: '--n-color-primary-bright', value: '#669df6', group: 'Color', role: 'Focus rings, hover accents, active links', previewType: 'color', contrastOnBase: '7.4:1 AAA' },
  { token: '--n-color-primary-light', value: '#8ab4f8', group: 'Color', role: 'High-contrast inline code & soft highlights', previewType: 'color', contrastOnBase: '9.6:1 AAA' },
  { token: '--n-color-primary-deep', value: '#1a56c4', group: 'Color', role: 'Pressed states & deep gradient anchors', previewType: 'color', contrastOnBase: '2.9:1 UI' },
  { token: '--n-color-secondary', value: '#7b5cf6', group: 'Color', role: 'Secondary creative/AI accent (Neural Violet)', previewType: 'color', contrastOnBase: '4.6:1 AA' },
  { token: '--n-color-secondary-bright', value: '#9d7bff', group: 'Color', role: 'Hover highlights & tonal violet text', previewType: 'color', contrastOnBase: '6.6:1 AA+' },
  { token: '--n-color-secondary-deep', value: '#5b3fcc', group: 'Color', role: 'Pressed violet gradient base', previewType: 'color', contrastOnBase: '2.8:1 UI' },
  { token: '--n-color-tertiary', value: '#d946ef', group: 'Color', role: 'Expressive Gemini magenta accent', previewType: 'color', contrastOnBase: '5.4:1 AA' },
  { token: '--n-color-tertiary-bright', value: '#e879f9', group: 'Color', role: 'Soft magenta icon & highlight tint', previewType: 'color', contrastOnBase: '7.8:1 AAA' },
  { token: '--n-color-tertiary-deep', value: '#a21caf', group: 'Color', role: 'Deep magenta gradient terminal', previewType: 'color', contrastOnBase: '3.1:1 UI' },
];

export const statusColorTokens: TokenSpecimen[] = [
  { token: '--n-color-success', value: '#34a853', group: 'Status', role: 'Verified canary checks, healthy routes, completion', previewType: 'color', contrastOnBase: '6.4:1 AA' },
  { token: '--n-color-warning', value: '#fbbc05', group: 'Status', role: 'Rate limits, strict deprecations, caution banners', previewType: 'color', contrastOnBase: '11.8:1 AAA' },
  { token: '--n-color-danger', value: '#ea4335', group: 'Status', role: 'Destructive actions, blocked requests, validation errors', previewType: 'color', contrastOnBase: '4.7:1 AA' },
  { token: '--n-color-info', value: '#4285f4', group: 'Status', role: 'Informational callouts & telemetry notices', previewType: 'color', contrastOnBase: '5.5:1 AA' },
  { token: '--n-color-primary-alpha-10', value: 'rgba(66, 133, 244, 0.1)', group: 'Status', role: '10% primary tonal fill surface', previewType: 'color' },
  { token: '--n-color-secondary-alpha-10', value: 'rgba(123, 92, 246, 0.1)', group: 'Status', role: '10% secondary tonal fill surface', previewType: 'color' },
  { token: '--n-color-tertiary-alpha-10', value: 'rgba(217, 70, 239, 0.1)', group: 'Status', role: '10% tertiary tonal fill surface', previewType: 'color' },
  { token: '--n-color-success-alpha-10', value: 'rgba(52, 168, 83, 0.1)', group: 'Status', role: '10% success banner & badge fill', previewType: 'color' },
  { token: '--n-color-warning-alpha-10', value: 'rgba(251, 188, 5, 0.1)', group: 'Status', role: '10% warning banner & badge fill', previewType: 'color' },
  { token: '--n-color-danger-alpha-10', value: 'rgba(234, 67, 53, 0.1)', group: 'Status', role: '10% error banner & badge fill', previewType: 'color' },
  { token: '--n-color-info-alpha-10', value: 'rgba(66, 133, 244, 0.1)', group: 'Status', role: '10% info banner & badge fill', previewType: 'color' },
];

export const surfaceLadderTokens: TokenSpecimen[] = [
  { token: '--n-bg-canvas', value: '#06060e', group: 'Surface', role: 'Level 0 — Deepest application backdrop canvas', previewType: 'color', contrastOnBase: '17.4:1 AAA (vs text-1)' },
  { token: '--n-bg-base', value: '#0a0a15', group: 'Surface', role: 'Level 1 — Primary document & workspace shell', previewType: 'color', contrastOnBase: '16.9:1 AAA (vs text-1)' },
  { token: '--n-surface-1', value: '#0f0f1c', group: 'Surface', role: 'Level 2 — Cards, sidebars, docked panels', previewType: 'color', contrastOnBase: '16.1:1 AAA (vs text-1)' },
  { token: '--n-surface-2', value: '#141426', group: 'Surface', role: 'Level 3 — Raised cards, dialogs, popovers, toolbars', previewType: 'color', contrastOnBase: '15.2:1 AAA (vs text-1)' },
  { token: '--n-surface-3', value: '#1a1a2e', group: 'Surface', role: 'Level 4 — Table headers, nested interactive blocks', previewType: 'color', contrastOnBase: '14.1:1 AAA (vs text-1)' },
  { token: '--n-surface-4', value: '#202038', group: 'Surface', role: 'Level 5 — Tooltips, highest non-modal hover states', previewType: 'color', contrastOnBase: '12.9:1 AAA (vs text-1)' },
  { token: '--n-overlay', value: 'rgba(6, 6, 14, 0.9)', group: 'Surface', role: 'Opaque modal backdrop veil', previewType: 'color' },
  { token: '--n-overlay-backdrop-bg', value: 'rgba(0, 0, 0, 0.62)', group: 'Surface', role: 'Frosted CDK backdrop scrim', previewType: 'color' },
  { token: '--n-field-bg', value: 'rgba(255, 255, 255, 0.04)', group: 'Surface', role: 'Default form input field fill', previewType: 'color' },
  { token: '--n-field-bg-hover', value: 'rgba(255, 255, 255, 0.06)', group: 'Surface', role: 'Hovered form input field fill', previewType: 'color' },
];

export const textBorderTokens: TokenSpecimen[] = [
  { token: '--n-text-1', value: 'rgba(255, 255, 255, 0.92)', group: 'Text', role: 'Primary headings & high-emphasis body copy', previewType: 'color', contrastOnBase: '16.9:1 AAA' },
  { token: '--n-text-2', value: 'rgba(255, 255, 255, 0.58)', group: 'Text', role: 'Secondary descriptions, labels & helper copy', previewType: 'color', contrastOnBase: '6.9:1 AA+' },
  { token: '--n-text-3', value: 'rgba(255, 255, 255, 0.34)', group: 'Text', role: 'Placeholders, timestamps & muted metadata', previewType: 'color', contrastOnBase: '3.1:1 Large' },
  { token: '--n-text-4', value: 'rgba(255, 255, 255, 0.16)', group: 'Text', role: 'Disabled text & subtle structural glyphs', previewType: 'color', contrastOnBase: 'Disabled' },
  { token: '--n-border-0', value: 'rgba(255, 255, 255, 0.04)', group: 'Border', role: 'Hairline table cell & subtle grid lines', previewType: 'color' },
  { token: '--n-border-1', value: 'rgba(255, 255, 255, 0.07)', group: 'Border', role: 'Standard card, input, and divider borders', previewType: 'color' },
  { token: '--n-border-2', value: 'rgba(255, 255, 255, 0.12)', group: 'Border', role: 'Hover borders, overlay panels & active controls', previewType: 'color' },
  { token: '--n-border-3', value: 'rgba(255, 255, 255, 0.2)', group: 'Border', role: 'High-emphasis structural boundaries', previewType: 'color' },
  { token: '--n-focus-ring', value: '0 0 0 3px rgba(66, 133, 244, 0.2)', group: 'Border', role: 'Accessible keyboard focus ring shadow', previewType: 'shadow' },
];

export const gradientTokens: TokenSpecimen[] = [
  { token: '--n-gradient-gemini', value: 'linear-gradient(135deg, #4f8eff 0%, #7b5cf6 40%, #d946ef 72%, #f43f5e 100%)', group: 'Gradient', role: 'Signature 4-stop Gemini CTA & AI badge gradient', previewType: 'gradient' },
  { token: '--n-gradient-gemini-90', value: 'linear-gradient(90deg, #4f8eff 0%, #7b5cf6 40%, #d946ef 72%, #f43f5e 100%)', group: 'Gradient', role: 'Horizontal Gemini progress bar & underline fill', previewType: 'gradient' },
  { token: '--n-gradient-primary-secondary', value: 'linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)', group: 'Gradient', role: 'Primary button fill & active avatar background', previewType: 'gradient' },
  { token: '--n-gradient-secondary-tertiary', value: 'linear-gradient(135deg, #7b5cf6 0%, #d946ef 100%)', group: 'Gradient', role: 'Accent button & violet-to-pink highlight', previewType: 'gradient' },
  { token: '--n-gradient-primary-cyan', value: 'linear-gradient(135deg, #4285f4 0%, #06b6d4 100%)', group: 'Gradient', role: 'Telemetry & edge network indicator gradient', previewType: 'gradient' },
  { token: '--n-gradient-surface', value: 'linear-gradient(135deg, rgba(66, 133, 244, 0.06) 0%, rgba(123, 92, 246, 0.06) 50%, rgba(217, 70, 239, 0.04) 100%)', group: 'Gradient', role: 'Subtle iridescent card surface wash', previewType: 'gradient' },
  { token: '--n-gradient-border', value: 'linear-gradient(135deg, rgba(66, 133, 244, 0.45) 0%, rgba(123, 92, 246, 0.4) 50%, rgba(217, 70, 239, 0.3) 100%)', group: 'Gradient', role: 'Gradient border mask for active chips & hero cards', previewType: 'gradient' },
  { token: '--n-voice-orb-gradient-primary', value: 'conic-gradient(from 0deg, #4285f4, #7b5cf6, #d946ef, #f43f5e, #4285f4)', group: 'Gradient', role: 'Conic ambient shader for NVoiceOrb', previewType: 'gradient' },
];

export const fontFamilyTokens: TokenSpecimen[] = [
  { token: '--n-font-display', value: '"Plus Jakarta Sans", "Google Sans", system-ui, sans-serif', group: 'Typography', role: 'Hero titles, section headings, metric KPIs', previewType: 'text' },
  { token: '--n-font-body', value: '"Plus Jakarta Sans", "Google Sans", system-ui, sans-serif', group: 'Typography', role: 'UI controls, prose paragraphs, navigation labels', previewType: 'text' },
  { token: '--n-font-mono', value: '"JetBrains Mono", "Cascadia Code", monospace', group: 'Typography', role: 'Code snippets, CLI commands, telemetry numbers, tokens', previewType: 'text' },
];

export const fontWeightTokens: TokenSpecimen[] = [
  { token: '--n-font-weight-light', value: '300', group: 'Typography', role: 'Editorial oversized display numbers', previewType: 'text' },
  { token: '--n-font-weight-regular', value: '400', group: 'Typography', role: 'Default body prose & input values', previewType: 'text' },
  { token: '--n-font-weight-medium', value: '500', group: 'Typography', role: 'Navigation items, badges, table headers', previewType: 'text' },
  { token: '--n-font-weight-semibold', value: '600', group: 'Typography', role: 'Buttons, card titles, H2/H3 section headings', previewType: 'text' },
  { token: '--n-font-weight-bold', value: '700', group: 'Typography', role: 'Primary H1 headlines & KPI callouts', previewType: 'text' },
];

export const fontSizeScale = [
  { token: '--n-font-size-64', rem: '4rem', px: 64, utility: '.sz-64', weight: 800, lineHeight: '1.1', tracking: '-0.04em', role: 'Landing hero display' },
  { token: '--n-font-size-56', rem: '3.5rem', px: 56, utility: '—', weight: 700, lineHeight: '1.12', tracking: '-0.035em', role: 'Feature banner display' },
  { token: '--n-font-size-48', rem: '3rem', px: 48, utility: '.sz-48', weight: 700, lineHeight: '1.15', tracking: '-0.03em', role: 'Page H1 headline' },
  { token: '--n-font-size-40', rem: '2.5rem', px: 40, utility: '—', weight: 700, lineHeight: '1.18', tracking: '-0.025em', role: 'Section showcase title' },
  { token: '--n-font-size-36', rem: '2.25rem', px: 36, utility: '.sz-36', weight: 600, lineHeight: '1.2', tracking: '-0.02em', role: 'Primary section heading' },
  { token: '--n-font-size-32', rem: '2rem', px: 32, utility: '—', weight: 600, lineHeight: '1.22', tracking: '-0.02em', role: 'Dashboard hero KPI' },
  { token: '--n-font-size-28', rem: '1.75rem', px: 28, utility: '.sz-28', weight: 600, lineHeight: '1.25', tracking: '-0.02em', role: 'Subsection heading' },
  { token: '--n-font-size-24', rem: '1.5rem', px: 24, utility: '.sz-24', weight: 500, lineHeight: '1.3', tracking: '-0.01em', role: 'Dialog / Panel header' },
  { token: '--n-font-size-20', rem: '1.25rem', px: 20, utility: '.sz-20', weight: 500, lineHeight: '1.35', tracking: '-0.01em', role: 'Card title / Lede' },
  { token: '--n-font-size-18', rem: '1.125rem', px: 18, utility: '—', weight: 500, lineHeight: '1.4', tracking: '0', role: 'Emphasized intro text' },
  { token: '--n-font-size-16', rem: '1rem', px: 16, utility: '.sz-16', weight: 400, lineHeight: '1.45', tracking: '0', role: 'Long-form prose body' },
  { token: '--n-font-size-15', rem: '0.9375rem', px: 15, utility: '—', weight: 400, lineHeight: '1.5', tracking: '0', role: 'Documentation paragraph' },
  { token: '--n-font-size-14', rem: '0.875rem', px: 14, utility: '.sz-14', weight: 400, lineHeight: '1.5', tracking: '0', role: 'Default application body' },
  { token: '--n-font-size-13', rem: '0.8125rem', px: 13, utility: '.sz-13 / .mono', weight: 500, lineHeight: '1.4', tracking: '0', role: 'Buttons, inputs, tables, code' },
  { token: '--n-font-size-12', rem: '0.75rem', px: 12, utility: '—', weight: 500, lineHeight: '1.4', tracking: '0.01em', role: 'Helper text & captions' },
  { token: '--n-font-size-11', rem: '0.6875rem', px: 11, utility: '.sz-11', weight: 600, lineHeight: '1.3', tracking: '0.05em', role: 'Uppercase eyebrows & labels' },
  { token: '--n-font-size-10', rem: '0.625rem', px: 10, utility: '—', weight: 600, lineHeight: '1.2', tracking: '0.06em', role: 'Micro badges & shortcut kbd' },
];

export const spacingScale = [
  { token: '--n-space-1', value: '4px', px: 4, utilities: '.p-s1 · .m-s1 · .gap-s1', role: 'Micro icon-to-label gap' },
  { token: '--n-space-2', value: '8px', px: 8, utilities: '.p-s2 · .m-s2 · .gap-s2', role: 'Compact badge / button group gap' },
  { token: '--n-space-3', value: '12px', px: 12, utilities: '.p-s3 · .m-s3 · .gap-s3', role: 'Form label-to-input rhythm' },
  { token: '--n-space-4', value: '16px', px: 16, utilities: '.p-s4 · .m-s4 · .gap-s4', role: 'Base card padding & grid gutter' },
  { token: '--n-space-5', value: '20px', px: 20, utilities: '.p-s5 · .m-s5 · .gap-s5', role: 'Comfortable dialog & panel inset' },
  { token: '--n-space-6', value: '24px', px: 24, utilities: '.p-s6 · .m-s6 · .gap-s6', role: 'Feature card & modal body padding' },
  { token: '--n-space-8', value: '32px', px: 32, utilities: '.p-s8 · .m-s8 · .gap-s8', role: 'Between stacked page sections' },
  { token: '--n-space-10', value: '40px', px: 40, utilities: '.p-s10 · .m-s10 · .gap-s10', role: 'Hero container inset' },
  { token: '--n-space-12', value: '48px', px: 48, utilities: '.p-s12 · .m-s12 · .gap-s12', role: 'Major layout block separation' },
  { token: '--n-space-14', value: '56px', px: 56, utilities: '—', role: 'Toolbar / Header rhythm' },
  { token: '--n-space-16', value: '64px', px: 64, utilities: '.p-s16 · .m-s16 · .gap-s16', role: 'Section vertical breathing room' },
  { token: '--n-space-20', value: '80px', px: 80, utilities: '—', role: 'Editorial split spacing' },
  { token: '--n-space-24', value: '96px', px: 96, utilities: '—', role: 'Landing hero vertical padding' },
  { token: '--n-space-32', value: '128px', px: 128, utilities: '—', role: 'Full-bleed canvas separation' },
];

export const layoutDimensionTokens = [
  { token: '--n-sidebar-width-sm', value: '220px', role: 'Compact navigation sidebar' },
  { token: '--n-sidebar-width-md', value: '264px', role: 'Default workspace sidebar' },
  { token: '--n-sidebar-width-lg', value: '312px', role: 'Inspector-heavy wide sidebar' },
  { token: '--n-toolbar-height', value: '60px', role: 'Top application toolbar height' },
  { token: '--n-navbar-height', value: '60px', role: 'Site navigation bar height, without the safe area' },
  { token: '--n-app-bar-height', value: '56px', role: 'Mobile app bar height, without the safe area' },
  { token: '--n-bottom-nav-height', value: '56px', role: 'Mobile bottom navigation height, without the safe area' },
  { token: '--n-safe-top', value: 'env(safe-area-inset-top)', role: 'Space covered by a notch or status bar. Also right, bottom and left' },
  { token: '--n-touch-target', value: '44px with .n-density-touch', role: 'Minimum size of small controls on touch screens' },
  { token: '--n-dialog-width-sm', value: '380px', role: 'Confirmation & alert dialogs' },
  { token: '--n-dialog-width-md', value: '560px', role: 'Standard form modals' },
  { token: '--n-dialog-width-lg', value: '720px', role: 'Multi-column configuration modals' },
  { token: '--n-dialog-width-xl', value: '920px', role: 'Complex data / preview dialogs' },
  { token: '--n-drawer-width-sm', value: '320px', role: 'Slim mobile navigation sheet' },
  { token: '--n-drawer-width-md', value: '420px', role: 'Default detail inspector drawer' },
  { token: '--n-drawer-width-lg', value: '560px', role: 'Wide settings drawer' },
  { token: '--n-drawer-width-xl', value: '720px', role: 'Full-context workspace drawer' },
  { token: '--n-bottom-sheet-max-width', value: '640px', role: 'Bottom sheet width on wide screens' },
  { token: '--n-icon-size-xs / sm / md / lg / xl', value: '12 / 16 / 20 / 24 / 32px', role: 'Unified Lucide icon scale' },
];

export const radiusScale = [
  { token: '--n-radius-none', value: '0', px: 0, utility: '.r-none', role: 'Full-bleed bars & docked split panes' },
  { token: '--n-radius-xs', value: '4px', px: 4, utility: '.r-xs', role: 'Keyboard <kbd>, micro tags, code chips' },
  { token: '--n-radius-sm', value: '8px', px: 8, utility: '.r-sm', role: 'Checkboxes, compact menu items, tags' },
  { token: '--n-radius-md', value: '12px', px: 12, utility: '.r-md', role: 'Inputs, buttons, dropdown popovers' },
  { token: '--n-radius-lg', value: '16px', px: 16, utility: '.r-lg', role: 'Standard cards, panels, terminals' },
  { token: '--n-radius-xl', value: '20px', px: 20, utility: '.r-xl', role: 'Modals, elevated feature cards' },
  { token: '--n-radius-2xl', value: '24px', px: 24, utility: '.r-2xl', role: 'Hero banners & showcase containers' },
  { token: '--n-radius-3xl', value: '32px', px: 32, utility: '—', role: 'Expressive M3-inspired display frames' },
  { token: '--n-radius-full', value: '9999px', px: 9999, utility: '.r-full', role: 'Pills, badges, avatars, icon buttons' },
];

export const elevationLevels: TokenSpecimen[] = [
  { token: '--n-elevation-0', value: 'none', group: 'Elevation', role: 'Flat inline surfaces & docked containers (.elev-0)', previewType: 'shadow' },
  { token: '--n-elevation-1', value: '0 1px 4px rgba(0, 0, 0, 0.65)', group: 'Elevation', role: 'Subtle resting cards & form controls (.elev-1)', previewType: 'shadow' },
  { token: '--n-elevation-2', value: '0 4px 12px rgba(0, 0, 0, 0.6), 0 1px 4px rgba(0, 0, 0, 0.4)', group: 'Elevation', role: 'Sticky headers & hovered cards (.elev-2)', previewType: 'shadow' },
  { token: '--n-elevation-3', value: '0 8px 24px rgba(0, 0, 0, 0.62), 0 3px 8px rgba(0, 0, 0, 0.4)', group: 'Elevation', role: 'Dropdown menus, terminals & .n-hover-lift (.elev-3)', previewType: 'shadow' },
  { token: '--n-elevation-4', value: '0 16px 40px rgba(0, 0, 0, 0.66), 0 6px 16px rgba(0, 0, 0, 0.44)', group: 'Elevation', role: 'Floating popovers, toasts & ScrollTop (.elev-4)', previewType: 'shadow' },
  { token: '--n-elevation-5', value: '0 28px 60px rgba(0, 0, 0, 0.72), 0 12px 28px rgba(0, 0, 0, 0.5)', group: 'Elevation', role: 'Modal dialogs, drawers & command palettes (.elev-5)', previewType: 'shadow' },
];

export const glowTokens: TokenSpecimen[] = [
  { token: '--n-glow-primary-xs', value: '0 0 8px rgba(66, 133, 244, 0.25)', group: 'Glow', role: 'Subtle primary focus & ScrollTop aura', previewType: 'shadow' },
  { token: '--n-glow-primary-sm', value: '0 0 18px rgba(66, 133, 244, 0.32)', group: 'Glow', role: 'Active primary CTA halo', previewType: 'shadow' },
  { token: '--n-glow-primary-md', value: '0 0 30px rgba(66, 133, 244, 0.38), 0 0 10px rgba(66, 133, 244, 0.2)', group: 'Glow', role: 'Primary hover glow (.glow-blue-md)', previewType: 'shadow' },
  { token: '--n-glow-primary-lg', value: '0 0 52px rgba(66, 133, 244, 0.44), 0 0 20px rgba(66, 133, 244, 0.26)', group: 'Glow', role: 'Hero focal ambient emission', previewType: 'shadow' },
  { token: '--n-glow-secondary-sm', value: '0 0 18px rgba(123, 92, 246, 0.3)', group: 'Glow', role: 'Violet accent button halo', previewType: 'shadow' },
  { token: '--n-glow-secondary-md', value: '0 0 30px rgba(123, 92, 246, 0.36)', group: 'Glow', role: 'Violet spotlight (.glow-violet-md)', previewType: 'shadow' },
  { token: '--n-glow-tertiary-sm', value: '0 0 18px rgba(217, 70, 239, 0.28)', group: 'Glow', role: 'Tertiary pink badge glow', previewType: 'shadow' },
  { token: '--n-glow-tertiary-md', value: '0 0 30px rgba(217, 70, 239, 0.34)', group: 'Glow', role: 'Pink hover emission (.glow-pink-md)', previewType: 'shadow' },
  { token: '--n-glow-gradient-sm', value: '0 0 24px rgba(79, 142, 255, 0.28), 0 0 48px rgba(217, 70, 239, 0.16)', group: 'Glow', role: 'Gemini AI dual-spectrum glow (.glow-gemini)', previewType: 'shadow' },
  { token: '--n-glow-success-sm', value: '0 0 16px rgba(52, 168, 83, 0.28)', group: 'Glow', role: 'Healthy status emission (.glow-success)', previewType: 'shadow' },
  { token: '--n-glow-danger-sm', value: '0 0 16px rgba(234, 67, 53, 0.28)', group: 'Glow', role: 'Destructive alert emission (.glow-error)', previewType: 'shadow' },
];

export const zIndexTokens: TokenSpecimen[] = [
  { token: '--n-z-sticky', value: '200', group: 'Z-Index', role: 'Sticky headers, toolbars & pinned columns', previewType: 'z' },
  { token: '--n-z-overlay', value: '300', group: 'Z-Index', role: 'Dropdowns, popovers, tooltips, ScrollTop', previewType: 'z' },
  { token: '--n-z-modal', value: '400', group: 'Z-Index', role: 'Dialogs, drawers, ConfirmDialog, BlockUI fullscreen', previewType: 'z' },
  { token: '--n-z-toast', value: '500', group: 'Z-Index', role: 'Global Toast notifications above modals', previewType: 'z' },
];

export const motionTokens: TokenSpecimen[] = [
  { token: '--n-ease-standard', value: 'cubic-bezier(0.2, 0, 0, 1)', group: 'Motion', role: 'Default UI state transitions & exits', previewType: 'text' },
  { token: '--n-ease-decelerate', value: 'cubic-bezier(0, 0, 0.2, 1)', group: 'Motion', role: 'Entrances arriving into the viewport', previewType: 'text' },
  { token: '--n-ease-spring', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', group: 'Motion', role: 'Expressive overshoot for focus & reveals', previewType: 'text' },
  { token: '--n-duration-fast', value: '150ms', group: 'Motion', role: 'Hover colors, micro pops, icon swaps', previewType: 'text' },
  { token: '--n-duration-base', value: '250ms', group: 'Motion', role: 'Dialogs, dropdowns, tab transitions', previewType: 'text' },
  { token: '--n-duration-slow', value: '350ms', group: 'Motion', role: 'Drawers, directional scroll reveals', previewType: 'text' },
  { token: '--n-duration-slower', value: '550ms', group: 'Motion', role: 'Complex layout choreography & flip-up', previewType: 'text' },
  { token: '--n-transition-fast', value: '150ms cubic-bezier(0.2, 0, 0, 1)', group: 'Motion', role: 'Shorthand fast transition token', previewType: 'text' },
  { token: '--n-transition-base', value: '250ms cubic-bezier(0.2, 0, 0, 1)', group: 'Motion', role: 'Shorthand base transition token', previewType: 'text' },
  { token: '--n-transition-slow', value: '350ms cubic-bezier(0, 0, 0.2, 1)', group: 'Motion', role: 'Shorthand decelerated slow transition', previewType: 'text' },
  { token: '--n-transition-spring', value: '550ms cubic-bezier(0.34, 1.56, 0.64, 1)', group: 'Motion', role: 'Shorthand spring transition token', previewType: 'text' },
];

export const motionPresetGroups = [
  {
    category: 'Entrances & Exits',
    items: [
      { cls: 'n-anim-fade-in', physics: 'opacity 0 → 1', use: 'Subtle disclosures & backdrops' },
      { cls: 'n-anim-fade-out', physics: 'opacity 1 → 0', use: 'Scroll exit & overlay dismissal' },
      { cls: 'n-anim-scale-in', physics: 'translate3d(0,8px,0) scale(0.95) → 1', use: 'NDialogComponent, NConfirmDialog, NInplace' },
      { cls: 'n-anim-scale-out', physics: 'scale(1) → translate3d(0,6px,0) scale(0.96)', use: 'Modal exit choreography' },
      { cls: 'n-anim-pop-in', physics: 'translate3d(0,4px,0) scale(0.96) → 1', use: 'NPopoverComponent, NTooltip, NConfirmPopup' },
      { cls: 'n-anim-pop-out', physics: 'scale(1) → translate3d(0,3px,0) scale(0.96)', use: 'Anchored overlay exit' },
    ],
  },
  {
    category: 'Scroll Reveal Vectors',
    items: [
      { cls: 'n-anim-slide-up', physics: 'translate3d(0, 22px, 0) → 0', use: 'Cards & section headings' },
      { cls: 'n-anim-slide-down', physics: 'translate3d(0, -22px, 0) → 0', use: 'Top banners & dropdown reveals' },
      { cls: 'n-anim-slide-left', physics: 'translate3d(32px, 0, 0) → 0', use: 'Right-column lateral entry' },
      { cls: 'n-anim-slide-right', physics: 'translate3d(-32px, 0, 0) → 0', use: 'Left-column lateral entry' },
      { cls: 'n-anim-zoom-in', physics: 'scale3d(0.86) → scale3d(1)', use: 'Staggered avatar & feature spotlights' },
      { cls: 'n-anim-zoom-out', physics: 'scale3d(1) → scale3d(0.88)', use: 'Scroll-out focal retreat' },
      { cls: 'n-anim-flip-up', physics: 'perspective(900px) rotateX(16deg) → 0', use: 'Telemetry KPI & gradient metric cards' },
      { cls: 'n-anim-blur-in', physics: 'blur(8px) translate3d(0,14px,0) → sharp', use: 'Hero headlines & focal announcements' },
    ],
  },
  {
    category: 'Edge Sheet Slides',
    items: [
      { cls: 'n-anim-slide-in-right', physics: 'translate3d(100%,0,0) → 0', use: 'Right NDrawerComponent enter' },
      { cls: 'n-anim-slide-out-right', physics: '0 → translate3d(100%,0,0)', use: 'Right NDrawerComponent leave' },
      { cls: 'n-anim-slide-in-left', physics: 'translate3d(-100%,0,0) → 0', use: 'Left NDrawerComponent enter' },
      { cls: 'n-anim-slide-out-left', physics: '0 → translate3d(-100%,0,0)', use: 'Left NDrawerComponent leave' },
      { cls: 'n-anim-slide-in-top', physics: 'translate3d(0,-100%,0) → 0', use: 'Top sheet / Command banner' },
      { cls: 'n-anim-slide-in-bottom', physics: 'translate3d(0,100%,0) → 0', use: 'Bottom mobile sheet' },
    ],
  },
];

export const allPublicTokens: TokenSpecimen[] = [
  ...brandColorTokens,
  ...statusColorTokens,
  ...surfaceLadderTokens,
  ...textBorderTokens,
  ...gradientTokens,
  ...fontFamilyTokens,
  ...fontWeightTokens,
  ...fontSizeScale.map((f) => ({
    token: f.token,
    value: `${f.rem} (${f.px}px)`,
    group: 'Typography' as const,
    role: f.role,
    previewType: 'text' as const,
  })),
  ...spacingScale.map((s) => ({
    token: s.token,
    value: s.value,
    group: 'Spacing' as const,
    role: s.role,
    previewType: 'space' as const,
  })),
  ...radiusScale.map((r) => ({
    token: r.token,
    value: r.value,
    group: 'Radius' as const,
    role: r.role,
    previewType: 'radius' as const,
  })),
  ...elevationLevels,
  ...glowTokens,
  ...motionTokens,
  ...zIndexTokens,
];
