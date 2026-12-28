import {
  type ApplicationConfig,
  Component,
  TemplateRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import {
  NAutoComplete,
  NButton,
  NCascadeSelect,
  NDatePicker,
  NDialogService,
  NDrawerService,
  NECharts,
  NInput,
  NSelect,
  NTextarea,
  NTreeSelect,
  NeuralThemeService,
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';
import { AutocompleteAndListboxFields } from './autocomplete-and-listbox-fields';
import { CheckboxAndRadioFields } from './checkbox-and-radio-fields';
import { ColorAndKnobFields } from './color-and-knob-fields';
import { DataRegressionFields } from './data-regression-fields';
import { StableApiFields } from './stable-api-fields';
import { HighContrastFields } from './high-contrast-fields';
import { RightToLeftFields } from './right-to-left-fields';
import { SignalFormsFields } from './signal-forms-fields';
import { SelectOptionsFields } from './select-options-fields';
import { DateLimitsFields } from './date-limits-fields';
import { DirectiveFields } from './directive-fields';
import { DisplayFields } from './display-fields';
import { DropzoneAndPickListFields } from './dropzone-and-pick-list-fields';
import { FormBehaviorFields } from './form-behavior-fields';
import { ActionBehaviorFields } from './action-behavior-fields';
import { OverlayBehaviorFields } from './overlay-behavior-fields';
import { DataBehaviorFields } from './data-behavior-fields';
import { MediaBehaviorFields } from './media-behavior-fields';
import { MiscBehaviorFields } from './misc-behavior-fields';
import { OverlayPanelFields } from './overlay-panel-fields';
import { PanelBehaviorFields } from './panel-behavior-fields';
import { BasicsBehaviorFields } from './basics-behavior-fields';
import { ExpressiveBehaviorFields } from './expressive-behavior-fields';
import { ExtraBehaviorFields } from './extra-behavior-fields';
import { FormStatesFields } from './form-states-fields';
import { ImageCompareAndTableFields } from './image-compare-and-table-fields';
import { InteractionFields } from './interaction-fields';
import { KeyboardFields } from './keyboard-fields';
import { MaskAndPromptFields } from './mask-and-prompt-fields';
import { MultiSelectAndSwitchFields } from './multi-select-and-switch-fields';
import { NumberAndDateFields } from './number-and-date-fields';
import { PasswordAndOtpFields } from './password-and-otp-fields';
import { SliderAndRatingFields } from './slider-and-rating-fields';
import { TabsAndAccordionFields } from './tabs-and-accordion-fields';
import { ToggleAndSelectButtons } from './toggle-and-select-buttons';

@Component({
  selector: 'app-consumer',
  imports: [
    AutocompleteAndListboxFields,
    CheckboxAndRadioFields,
    ColorAndKnobFields,
    DataRegressionFields,
    DateLimitsFields,
    SelectOptionsFields,
    StableApiFields,
    DirectiveFields,
    DisplayFields,
    DropzoneAndPickListFields,
    FormBehaviorFields,
    ActionBehaviorFields,
    OverlayBehaviorFields,
    OverlayPanelFields,
    PanelBehaviorFields,
    DataBehaviorFields,
    MediaBehaviorFields,
    MiscBehaviorFields,
    BasicsBehaviorFields,
    ExpressiveBehaviorFields,
    ExtraBehaviorFields,
    HighContrastFields,
    RightToLeftFields,
    SignalFormsFields,
    FormStatesFields,
    ImageCompareAndTableFields,
    InteractionFields,
    KeyboardFields,
    MaskAndPromptFields,
    MultiSelectAndSwitchFields,
    NumberAndDateFields,
    PasswordAndOtpFields,
    SliderAndRatingFields,
    TabsAndAccordionFields,
    ToggleAndSelectButtons,
    NAutoComplete,
    NButton,
    NCascadeSelect,
    NDatePicker,
    NECharts,
    NInput,
    NSelect,
    NTextarea,
    NTreeSelect,
    ReactiveFormsModule,
  ],
  template: `
    <n-button (click)="theme.setTheme('light')">Light theme</n-button>
    <n-button (click)="theme.setTheme('system')">System theme</n-button>
    <n-button (click)="showChart.set(!showChart())">Toggle chart</n-button>
    <n-button (click)="chartLabel.set('Updated chart')">Update chart</n-button>
    <n-button (click)="openOverlay('dialog', overlayContent)"
      >Open dialog</n-button
    >
    <n-button (click)="openOverlay('drawer', overlayContent)"
      >Open drawer</n-button
    >
    <output aria-label="Overlay events">{{
      overlayEvents().join(' | ')
    }}</output>
    <ng-template #overlayContent let-ref="ref">
      <n-autocomplete label="Overlay project" [suggestions]="overlayProjects" />
      <n-select label="Overlay model" [options]="modelOptions" />
      <n-cascade-select label="Overlay zone" [options]="overlayZones" />
      <n-tree-select label="Overlay folder" [options]="overlayFolders" />
      <n-button (click)="ref.close('accepted'); ref.close('ignored')"
        >Accept</n-button
      >
    </ng-template>
    @if (showChart()) {
      <n-echarts [options]="chartOptions()" />
    }
    <section aria-label="Single date">
      <n-datepicker label="Appointment" />
    </section>
    <section aria-label="Date range">
      <n-datepicker selectionMode="range" />
    </section>
    <form [formGroup]="profile" aria-label="Profile">
      <n-input
        label="Display name"
        formControlName="name"
        [error]="name.touched && name.invalid ? 'Name is required' : undefined"
        (valueChange)="formEdits.set(formEdits() + 1)"
      />
      <output aria-label="Form value">{{ name.value ?? '(null)' }}</output>
      <output aria-label="Form edits">{{ formEdits() }}</output>
      <n-button (click)="name.setValue('From form')">Set form value</n-button>
      <n-button (click)="name.reset()">Reset form value</n-button>
      <n-button (click)="name.disable()">Disable field</n-button>
      <n-button (click)="name.enable()">Enable field</n-button>
    </form>
    <n-input label="Blur update" [formControl]="blurControl" />
    <output aria-label="Blur form value">{{ blurControl.value }}</output>
    <n-input
      label="Standalone name"
      [value]="standaloneName()"
      (valueChange)="standaloneName.set($event)"
    />
    <output aria-label="Standalone value">{{ standaloneName() }}</output>
    <n-button (click)="standaloneName.set('Standalone update')"
      >Set standalone value</n-button
    >
    <form [formGroup]="notesForm" aria-label="Notes editor">
      <n-textarea
        label="Review notes"
        formControlName="notes"
        [error]="
          notes.touched && notes.invalid ? 'Notes are required' : undefined
        "
        (valueChange)="noteEdits.set(noteEdits() + 1)"
      />
      <output aria-label="Notes value">{{ notes.value ?? '(null)' }}</output>
      <output aria-label="Notes edits">{{ noteEdits() }}</output>
      <n-button (click)="notes.setValue('From form')">Write notes</n-button>
      <n-button (click)="notes.reset()">Reset notes</n-button>
      <n-button (click)="notes.disable()">Disable notes</n-button>
      <n-button (click)="notes.enable()">Enable notes</n-button>
    </form>
    <n-textarea
      label="Standalone notes"
      [value]="standaloneNotes()"
      (valueChange)="standaloneNotes.set($event)"
    />
    <output aria-label="Standalone notes value">{{ standaloneNotes() }}</output>
    <n-select
      label="Review model"
      placeholder="Choose model"
      [options]="modelOptions"
      [formControl]="model"
      [required]="true"
      [error]="model.touched && model.invalid ? 'Model is required' : undefined"
      (valueChange)="modelEdits.set(modelEdits() + 1)"
    />
    <output aria-label="Model value">{{ model.value ?? '(null)' }}</output>
    <output aria-label="Model edits">{{ modelEdits() }}</output>
    <n-button (click)="model.setValue('pro')">Set model to Pro</n-button>
    <n-button (click)="model.reset()">Reset model</n-button>
    <n-button (click)="model.disable()">Disable model</n-button>
    <n-button (click)="model.enable()">Enable model</n-button>
    <n-select
      label="Standalone model"
      [options]="modelOptions"
      [value]="standaloneModel()"
      (valueChange)="standaloneModel.set($event)"
    />
    <output aria-label="Standalone model value">{{ standaloneModel() }}</output>
    <n-select
      label="Optional model"
      [options]="optionalModelOptions"
      [formControl]="optionalModel"
    />
    <n-button (click)="optionalModel.setValue('')">Set empty string</n-button>
    <n-button (click)="optionalModel.reset()">Clear optional model</n-button>
    <section aria-label="Preset settings">
      <n-select
        label="Rendering preset"
        placeholder="Choose preset"
        hint="Choose a rendering preset"
        [required]="true"
        [options]="presetOptions()"
        [formControl]="preset"
        (valueChange)="presetEdits.set(presetEdits() + 1)"
      />
      <n-button (click)="presetOptions.set([presetChoices[1], presetChoices[2]])">Limit presets</n-button>
      <output aria-label="Preset form value">{{ preset.value }}</output>
      <output aria-label="Preset edits">{{ presetEdits() }}</output>
    </section>
    <app-number-and-date-fields />
    <app-multi-select-and-switch-fields />
    <app-password-and-otp-fields />
    <app-autocomplete-and-listbox-fields />
    <app-slider-and-rating-fields />
    <app-color-and-knob-fields />
    <app-toggle-and-select-buttons />
    <app-mask-and-prompt-fields />
    <app-dropzone-and-pick-list-fields />
    <app-data-regression-fields />
    <app-interaction-fields />
    <app-directive-fields />
    <app-display-fields />
    <app-keyboard-fields />
    <app-form-behavior-fields />
    <app-overlay-panel-fields />
    <app-action-behavior-fields />
    <app-overlay-behavior-fields />
    <app-panel-behavior-fields />
    <app-data-behavior-fields />
    <app-media-behavior-fields />
    <app-misc-behavior-fields />
    <app-expressive-behavior-fields />
    <app-extra-behavior-fields />
    <app-signal-forms-fields />
    <app-high-contrast-fields />
    <app-right-to-left-fields />
    <app-basics-behavior-fields />
    <app-form-states-fields />
    <app-date-limits-fields />
    <app-select-options-fields />
    <app-stable-api-fields />
    <app-image-compare-and-table-fields />
    <app-tabs-and-accordion-fields />
    <app-checkbox-and-radio-fields />
  `,
})
export class Consumer {
  private readonly dialog = inject(NDialogService);
  private readonly drawer = inject(NDrawerService);
  protected readonly theme = inject(NeuralThemeService);
  protected readonly overlayEvents = signal<string[]>([]);
  protected readonly overlayProjects = ['Alpha', 'Beta'];
  protected readonly overlayZones = [{ label: 'Peru', value: 'pe' }];
  protected readonly overlayFolders = [{ key: 'docs', label: 'Documents' }];
  protected readonly showChart = signal(false);
  protected readonly chartLabel = signal('Initial chart');
  protected readonly name = new FormControl(
    'Initial name',
    Validators.required,
  );
  protected readonly profile = new FormGroup({ name: this.name });
  protected readonly formEdits = signal(0);
  protected readonly blurControl = new FormControl('Initial blur', {
    updateOn: 'blur',
  });
  protected readonly standaloneName = signal('Standalone initial');
  protected readonly notes = new FormControl(
    'First line\nSecond line',
    Validators.required,
  );
  protected readonly notesForm = new FormGroup({ notes: this.notes });
  protected readonly noteEdits = signal(0);
  protected readonly standaloneNotes = signal('Initial notes');
  protected readonly model = new FormControl('lite', {
    validators: Validators.required,
    updateOn: 'blur',
  });
  protected readonly modelOptions = [
    { label: 'Lite', value: 'lite' },
    { label: 'Experimental', value: 'experimental', disabled: true },
    { label: 'Pro', value: 'pro' },
  ];
  protected readonly modelEdits = signal(0);
  protected readonly standaloneModel = signal('pro');
  protected readonly optionalModel = new FormControl<string | null>(null);
  protected readonly optionalModelOptions = [
    { label: 'Explicitly empty', value: '' },
    ...this.modelOptions,
  ];
  protected readonly presetChoices = [
    { label: 'Archived', value: 'archived', disabled: true },
    { label: 'Standard', value: 'standard' },
    { label: 'Lite preset', value: 'lite' },
    { label: 'Alpha preset', value: 'alpha' },
    { label: 'Beta preset', value: 'beta' },
    { label: 'Default preset', value: 'default' },
    { label: 'Offline preset', value: 'offline' },
    { label: 'Preview', value: 'preview', disabled: true },
    { label: 'Premium', value: 'premium' },
    { label: 'Zebra', value: 'zebra', disabled: true },
    { label: 'Zenith', value: 'zenith' },
    { label: 'Zeta', value: 'zeta', disabled: true },
  ];
  protected readonly presetOptions = signal(this.presetChoices);
  protected readonly preset = new FormControl('standard', { updateOn: 'blur' });
  protected readonly presetEdits = signal(0);
  protected readonly chartOptions = computed(() => ({
    aria: { enabled: true, label: { description: this.chartLabel() } },
    xAxis: { type: 'category', data: ['A', 'B'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [1, 2] }],
    animation: false,
  }));

  protected openOverlay(
    kind: 'dialog' | 'drawer',
    content: TemplateRef<unknown>,
  ): void {
    this.overlayEvents.set([]);
    const service = kind === 'dialog' ? this.dialog : this.drawer;
    const ref = service.open<unknown, string>(content, {
      title: `Test ${kind}`,
    });
    ref.afterClosed().subscribe({
      next: (result) =>
        this.overlayEvents.update((events) => [...events, `closed: ${result}`]),
      complete: () =>
        this.overlayEvents.update((events) => [...events, 'complete']),
    });
  }
}

export const config: ApplicationConfig = {
  providers: [
    provideClientHydration(withEventReplay()),
    provideNeuralTheme({ defaultTheme: 'system' }),
    provideNeuralIcons(),
    provideNeuralOverlay(),
  ],
};
