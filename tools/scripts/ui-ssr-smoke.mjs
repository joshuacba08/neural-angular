import assert from 'node:assert/strict';
import { globSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';

const bundle = findBundle('packages/ui/dist/fesm2022');
const ui = await import(pathToFileURL(bundle).href);

for (const exportName of [
  'NButton',
  'NCard',
  'NAccordion',
  'NDivider',
  'NFieldset',
  'NPanel',
  'NScrollArea',
  'NSplitter',
  'NStepper',
  'NTabs',
  'NTabItem',
  'NTabPanel',
  'NToolbar',
  'NAppBar',
  'NBottomNav',
  'NBottomNavItem',
  'NBreadcrumb',
  'NAnimateOnScrollDirective',
  'NAutoFocusDirective',
  'NBindDirective',
  'NClassNamesDirective',
  'NFocusTrapDirective',
  'NRippleDirective',
  'NLoginButton',
  'NStyleClassDirective',
  'NProgress',
  'NSpinner',
  'NCommandPalette',
  'NContextMenu',
  'NDock',
  'NMegaMenu',
  'NMenu',
  'NMenubar',
  'NSidebar',
  'NTieredMenu',
  'NBlockUI',
  'NFluid',
  'NInplace',
  'NMeterGroup',
  'NScrollTop',
  'NTag',
  'NTerminal',
  'NTerminalService',
  'NConfirmDialog',
  'NConfirmPopup',
  'NConfirmationService',
  'NDialogComponent',
  'NDialogService',
  'NDynamicDialogService',
  'NDynamicDialogRef',
  'N_DYNAMIC_DIALOG_DATA',
  'NDrawerComponent',
  'NDrawerService',
  'NBottomSheet',
  'NBottomSheetService',
  'NBottomSheetRef',
  'N_BOTTOM_SHEET_DATA',
  'NMessage',
  'NMessageService',
  'NToastComponent',
  'NToastService',
  'NToastRef',
  'NPopoverComponent',
  'NPopoverDirective',
  'NTooltipComponent',
  'NTooltipDirective',
  'NMediaPreview',
  'NPromptInput',
  'NStreamingText',
  'NVoiceOrb',
  'NAutoComplete',
  'NCascadeSelect',
  'NCheckbox',
  'NDatePicker',
  'NFloatLabel',
  'NIconField',
  'NInputIcon',
  'NIftaLabel',
  'NColorPicker',
  'NInputGroup',
  'NInputGroupAddon',
  'NInputMaskDirective',
  'NInputNumber',
  'NInputOtp',
  'NPassword',
  'NInputTags',
  'NInput',
  'NKeyFilterDirective',
  'NKnob',
  'NLabel',
  'NListbox',
  'NRadioGroup',
  'NRating',
  'NSelect',
  'NSelectButton',
  'NSlider',
  'NTextarea',
  'NToggleButton',
  'NSwitch',
  'NTreeSelect',
  'NDataView',
  'NOrderList',
  'NOrderListItemTemplate',
  'NOrgChart',
  'NPaginator',
  'NPickList',
  'NTable',
  'NTemplate',
  'NTimeline',
  'NTimelineItem',
  'NTree',
  'NTreeTable',
  'NTreeTableCellTemplate',
  'NVirtualScroller',
  'NVirtualItemTemplate',
  'NCarousel',
  'NCarouselItemTemplate',
  'NImageCompare',
  'NGallery',
  'NFileUpload',
  'NFilterService',
  'NFilterMatchMode',
  'createFilteredSignal',
  'NShape',
  'NMorphLoader',
  'NButtonGroup',
  'NFloatingToolbar',
  'NWavyProgress',
  'NExpressiveMorphDirective',
  'NEURAL_EXPRESSIVE_SHAPES',
  'NEURAL_EXPRESSIVE_SHAPE_LIST',
  'NEURAL_SPRING_PRESETS',
  'evaluateNeuralSpring',
  'generateNeuralSpringLinear',
  'stepNeuralSpringState',
  'createNeuralSpring',
  'createNeuralSpring2D',
  'NEURAL_MOTION_SCHEMES',
  'defineNeuralMotionScheme',
  'serializeNeuralMotionSchemeToCss',
  'NMotionScopeDirective',
  'NFabMenu',
  'defineNeuralTheme',
  'serializeNeuralThemeToCss',
  'normalizeNeuralThemeConfig',
  'defineNeuralIcon',
]) {
  assert.ok(exportName in ui, `Expected ${exportName} to be exported from UI bundle.`);
}

// Verify Expressive shapes catalog, spring physics invariants, and SSR-safe theme/icon helpers.
assert.equal(ui.NEURAL_EXPRESSIVE_SHAPE_LIST.length, 8, 'Expected 8 expressive shapes.');
const seenShapeNames = new Set();
for (const shape of ui.NEURAL_EXPRESSIVE_SHAPE_LIST) {
  assert.ok(shape.path.startsWith('M'), `Shape ${shape.name} must have a valid SVG path.`);
  assert.ok(!seenShapeNames.has(shape.name), `Duplicate expressive shape name: ${shape.name}`);
  seenShapeNames.add(shape.name);
}

const expressiveSpring = ui.generateNeuralSpringLinear(ui.NEURAL_SPRING_PRESETS.expressiveFast);
assert.equal(expressiveSpring.points[0], 0, 'Spring curve must start at 0.');
assert.equal(
  expressiveSpring.points[expressiveSpring.points.length - 1],
  1,
  'Spring curve must end at 1.',
);
assert.ok(
  Math.max(...expressiveSpring.points) > 1.05,
  'Underdamped expressive spring must produce elastic overshoot > 1.05.',
);
assert.ok(expressiveSpring.easing.startsWith('linear(') && expressiveSpring.easing.endsWith(')'));
assert.ok(expressiveSpring.durationMs >= 220 && expressiveSpring.durationMs <= 1200);

const standardSpring = ui.generateNeuralSpringLinear(ui.NEURAL_SPRING_PRESETS.standardDefault);
assert.ok(
  Math.max(...standardSpring.points) <= 1.001,
  'Critically damped standard spring must not overshoot.',
);

const normalizedExpressiveCfg = ui.normalizeNeuralThemeConfig({ motionScheme: 'expressive' });
assert.equal(normalizedExpressiveCfg.motionScheme, 'expressive');
assert.equal(ui.normalizeNeuralThemeConfig().motionScheme, 'standard');

// Verify 6-slot MotionScheme builder, presets, and interruptible spring momentum preservation.
const customMotion = ui.defineNeuralMotionScheme({
  name: 'smoke-snappy',
  base: 'expressive',
  fastSpatial: { stiffness: 1500, dampingRatio: 0.55 },
});
assert.equal(customMotion.name, 'smoke-snappy');
assert.ok(customMotion.tokens['--n-spring-spatial-fast'].startsWith('linear('));
assert.ok(customMotion.tokens['--n-spring-effects-slow'].startsWith('linear('));
assert.ok(
  customMotion.specs.fastSpatial.durationMs <
    ui.NEURAL_MOTION_SCHEMES.lowStiffness.specs.fastSpatial.durationMs,
  'Extra-stiff spring must settle faster than low-stiffness spring.',
);
const motionCss = ui.serializeNeuralMotionSchemeToCss(customMotion, '[data-n-motion="smoke"]');
assert.ok(motionCss.includes('--n-spring-spatial-fast:'));
assert.ok(motionCss.includes('--n-spring-effects-slow:'));

// Momentum preservation: starting at x=0 with positive velocity v0=120 toward target 0 must carry forward positively.
const momentumStep = ui.stepNeuralSpringState(
  { value: 0, velocity: 120 },
  0,
  { stiffness: 260, dampingRatio: 0.6 },
  0.04,
);
assert.ok(
  momentumStep.value > 2,
  `Expected velocity-preserving spring to overshoot positively, got ${momentumStep.value}.`,
);
assert.equal(momentumStep.settled, false);

const sampleTheme = ui.defineNeuralTheme({
  name: 'ssr-smoke-theme',
  colorScheme: 'dark',
  colors: { primary: '#4285f4', base: '#0a0a15' },
  radiusMd: 10,
});
assert.equal(sampleTheme.tokens['--n-color-primary'], '#4285f4');
assert.ok(sampleTheme.tokens['--n-color-primary-bright']);
assert.equal(sampleTheme.tokens['--n-radius-md'], '10px');
const themeCss = ui.serializeNeuralThemeToCss(sampleTheme);
assert.ok(themeCss.includes('[data-n-theme-preset="ssr-smoke-theme"]'));

// The gradients follow the accents, and white text on them is easy to read.
const themeTokens = (colors, tokens) =>
  ui.defineNeuralTheme({ name: 'gradients', colorScheme: 'dark', colors, tokens }).tokens;
const whiteContrast = (hex) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};
for (const [primary, secondary] of [
  ['#f59e0b', '#fb7185'],
  ['#ffffff', '#ffff00'],
  ['#000', '#3b49df'],
]) {
  const stops = themeTokens({ primary, secondary })[
    '--n-gradient-primary-secondary'
  ].match(/#[0-9a-f]{6}/g);
  assert.equal(stops.length, 2);
  for (const stop of stops) {
    assert.ok(whiteContrast(stop) >= 4.5, `White text on ${stop} is hard to read.`);
  }
}
const copper = themeTokens({ primary: '#b45309', secondary: '#0369a1' });
assert.equal(
  copper['--n-gradient-primary-secondary'],
  'linear-gradient(135deg, #b45309, #0369a1)',
);
assert.equal(
  copper['--n-gradient-border'],
  'linear-gradient(135deg, rgba(180, 83, 9, 0.45), rgba(3, 105, 161, 0.4), rgba(3, 105, 161, 0.3))',
);
assert.equal(
  copper['--n-glow-gradient-sm'],
  '0 0 24px rgba(180, 83, 9, 0.28), 0 0 48px rgba(3, 105, 161, 0.16)',
);
// Without a tertiary color, the theme uses the secondary one.
for (const suffix of ['', '-bright', '-deep', '-alpha-10']) {
  assert.equal(
    copper[`--n-color-tertiary${suffix}`],
    copper[`--n-color-secondary${suffix}`],
  );
}
assert.equal(
  themeTokens({ secondary: '#0369a1', tertiary: '#84cc16' })['--n-color-tertiary'],
  '#84cc16',
);
assert.ok(!('--n-color-tertiary' in themeTokens({ primary: '#b45309' })));
// Without a secondary color, the main button stays in the primary one.
const onlyPrimary = themeTokens({ primary: '#b45309' });
assert.equal(
  onlyPrimary['--n-gradient-primary-secondary'],
  'linear-gradient(135deg, #b45309, #b45309)',
);
assert.ok(!('--n-gradient-secondary-tertiary' in onlyPrimary));
assert.match(
  themeTokens({ primary: 'oklch(0.6 0.2 40)' })['--n-gradient-surface'],
  /color-mix\(in srgb, oklch\(0\.6 0\.2 40\) 6%, transparent\)/,
);
assert.equal(
  themeTokens({ primary: '#b45309' }, { '--n-gradient-border': 'none' })['--n-gradient-border'],
  'none',
);
assert.ok(!Object.keys(themeTokens({ base: '#0a0a15' })).some((key) => key.includes('gradient')));
// Components take the accents from the theme. A fixed color is fine as the
// fallback of a variable, and for the brands of Gemini and Google.
const brandColors = /button\.component|speed-dial\.component/;
const fixedAccents = globSync('packages/ui/src/**/*.component.ts').filter(
  (file) =>
    !brandColors.test(file) &&
    readFileSync(file, 'utf8')
      .split('\n')
      .some((line) =>
        /rgba\((66, ?133, ?244|123, ?92, ?246|217, ?70, ?239)|stop-color="#(4285f4|7b5cf6|d946ef)/i.test(
          line.replace(/var\(--.*/, ''),
        ),
      ),
);
assert.deepEqual(fixedAccents, [], 'Use --n-color-* instead of a fixed accent');

const sampleIcon = ui.defineNeuralIcon('smoke-hex', [['circle', { cx: 12, cy: 12, r: 9 }]]);
assert.equal(sampleIcon.name, 'smoke-hex');
assert.equal(sampleIcon.node.length, 1);

// Each class has one public name. The dynamic dialog API reuses the dialog ref.
const names = new Map();
for (const [name, value] of Object.entries(ui)) {
  if (typeof value !== 'function' || name === 'NDynamicDialogRef') {
    continue;
  }
  assert.ok(!names.has(value), `${name} is a duplicate export of ${names.get(value)}.`);
  names.set(value, name);
}

console.log('Neural UI SSR import smoke passed.');

function findBundle(distPath) {
  const full = resolve(distPath);
  const bundles = readdirSync(full)
    .filter((entry) => entry.endsWith('.mjs'))
    .sort();

  if (bundles.length === 0) {
    throw new Error(`No UI bundle found in ${distPath}. Run the build target first.`);
  }

  return join(full, bundles[0]);
}
