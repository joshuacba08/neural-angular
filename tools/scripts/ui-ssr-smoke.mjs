import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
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
