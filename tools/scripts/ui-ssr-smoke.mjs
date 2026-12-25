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
]) {
  assert.ok(exportName in ui, `Expected ${exportName} to be exported from UI bundle.`);
}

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
