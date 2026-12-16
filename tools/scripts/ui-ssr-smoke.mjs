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
  'NBreadcrumb',
  'NCommandMenu',
  'NCommandPalette',
  'NContextMenu',
  'NDock',
  'NMegaMenu',
  'NMenu',
  'NMenubar',
  'NSidebar',
  'NTieredMenu',
  'NAnimateOnScroll',
  'NAutoFocus',
  'NBind',
  'NBlockUI',
  'NClassNames',
  'NFluid',
  'NFocusTrap',
  'NInplace',
  'NMeterGroup',
  'NProgressBar',
  'NProgressSpinner',
  'NRipple',
  'NScrollTop',
  'NStyleClass',
  'NTag',
  'NTerminal',
  'NTerminalService',
  'NConfirmDialog',
  'NConfirmPopup',
  'NConfirmationService',
  'NDialog',
  'NDialogComponent',
  'NDialogService',
  'NDynamicDialogService',
  'NDynamicDialogRef',
  'N_DYNAMIC_DIALOG_DATA',
  'NDrawer',
  'NDrawerComponent',
  'NDrawerService',
  'NMessage',
  'NMessageComponent',
  'NMessageService',
  'NToast',
  'NToastComponent',
  'NToastService',
  'NToastRef',
  'NPopover',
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
  'NInputColor',
  'NInputGroup',
  'NInputGroupAddon',
  'NInputMaskDirective',
  'NInputMask',
  'NInputNumber',
  'NInputOtp',
  'NPassword',
  'NInputPassword',
  'NInputTags',
  'NInput',
  'NInputText',
  'NKeyFilterDirective',
  'NKeyFilter',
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
  'NToggleSwitch',
  'NTreeSelect',
]) {
  assert.ok(exportName in ui, `Expected ${exportName} to be exported from UI bundle.`);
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
