import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  NAutoComplete,
  NButton,
  NCascadeSelect,
  NCheckbox,
  NColorPicker,
  NDatePicker,
  NFloatLabel,
  NIconField,
  NInput,
  NInputGroup,
  NInputGroupAddon,
  NInputIcon,
  NInputMaskDirective,
  NInputNumber,
  NInputOtp,
  NInputTags,
  NKeyFilterDirective,
  NKnob,
  NListbox,
  NPassword,
  NRating,
  NSelect,
  NSelectButton,
  NSlider,
  NSwitch,
  NTextarea,
  NToggleButton,
  NTreeSelect,
} from '@neuralangular/angular-ui';

/** Details of the form controls that a user notices while editing. */
@Component({
  selector: 'app-form-behavior-fields',
  imports: [
    NAutoComplete,
    NButton,
    NCascadeSelect,
    NCheckbox,
    NColorPicker,
    NDatePicker,
    NFloatLabel,
    NIconField,
    NInput,
    NInputGroup,
    NInputGroupAddon,
    NInputIcon,
    NInputMaskDirective,
    NInputNumber,
    NInputOtp,
    NInputTags,
    NKeyFilterDirective,
    NKnob,
    NListbox,
    NPassword,
    NRating,
    NSelect,
    NSelectButton,
    NSlider,
    NSwitch,
    NTextarea,
    NToggleButton,
    NTreeSelect,
    ReactiveFormsModule,
  ],
  template: `
    <section aria-label="Form behavior">
      <n-input
        ariaLabel="Probe mail"
        type="email"
        name="mail"
        autocomplete="email"
        inputmode="email"
        maxlength="12"
      />
      <n-textarea
        label="Probe notes"
        hint="Keep it short"
        maxlength="10"
        value="abc"
      />
      <n-checkbox label="Probe mixed" [indeterminate]="true" />
      <n-switch ariaLabel="Probe loose switch" />
      <n-select
        ariaLabel="Probe loose select"
        placeholder="Pick one"
        [options]="choices"
      />
      <n-slider ariaLabel="Probe loose slider" [value]="10" />
      <n-rating ariaLabel="Probe loose rating" [value]="2" />
      <n-rating label="Probe fixed rating" [value]="4" readonly />
      <n-rating label="Probe required rating" [value]="3" required />
      <n-input-number ariaLabel="Probe loose number" [value]="1" />

      <n-input-number
        label="Probe amount"
        [min]="10"
        [max]="50"
        [formControl]="amount"
        (valueChange)="amountEdits.set(amountEdits() + 1)"
      />
      <output aria-label="Probe amount value">{{ amount.value }}</output>
      <output aria-label="Probe amount edits">{{ amountEdits() }}</output>
      <n-input-number
        label="Probe price"
        [stepValue]="0.1"
        [formControl]="price"
      />
      <output aria-label="Probe price value">{{ price.value }}</output>

      <input nInputMask="999-999" aria-label="Probe mask" />

      <n-input-otp
        ariaLabel="Probe code"
        [length]="4"
        [value]="code()"
        (valueChange)="code.set($event)"
      />
      <output aria-label="Probe code value">{{ code() }}</output>
      <n-button (click)="code.set('')">Clear probe code</n-button>

      <n-color-picker
        label="Probe color"
        [swatches]="['#112233', '#445566']"
        [(value)]="color"
      />
      <output aria-label="Probe color value">{{ color() }}</output>

      <n-password
        ariaLabel="Probe sign in"
        autocomplete="current-password"
        [showStrength]="false"
      />
      <n-password label="Probe new secret" />

      <n-input-tags label="Probe tags" [maxTags]="2" [(value)]="tags" />
      <output aria-label="Probe tags value">{{ tags().join('|') }}</output>

      <input
        aria-label="Probe letters"
        [nKeyFilter]="letters"
        maxlength="4"
        [formControl]="lettersControl"
      />
      <output aria-label="Probe letters valid">{{
        lettersControl.valid
      }}</output>

      <n-autocomplete label="Probe city" [suggestions]="many" />
      <n-listbox
        label="Probe plan"
        [options]="['Free', 'Team']"
        required
        [(value)]="plan"
      />
      <output aria-label="Probe plan value">{{ plan() }}</output>
      <n-select-button
        label="Probe view"
        [options]="['Day', 'Week']"
        required
        [(value)]="view"
      />
      <output aria-label="Probe view value">{{ view() }}</output>
      <n-toggle-button
        ariaLabel="Probe mute"
        onIcon="pause-circle"
        offIcon="play"
      />
      <n-knob label="Probe volume" [step]="5" [value]="50" />

      <div data-field="probe-cascade">
        <n-cascade-select
          label="Probe zone"
          [options]="zones"
          [value]="'es'"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="probe-tree">
        <n-tree-select
          label="Probe folder"
          filter
          selectionMode="multiple"
          display="chip"
          [options]="folders"
          [value]="['musica']"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <n-button (click)="required.set(true)">Require probes</n-button>
      <n-button (click)="disabled.set(true)">Disable probes</n-button>

      <n-datepicker label="Probe days" selectionMode="range" [value]="range" />

      <n-icon-field data-testid="probe-icons">
        <span nInputIcon data-testid="probe-prefix">a</span>
        <input aria-label="Probe icons" />
        <span nInputIcon position="suffix" data-testid="probe-suffix">b</span>
      </n-icon-field>
      <n-float-label>
        <input id="probe-float" placeholder="Example text" />
        <label for="probe-float">Probe float</label>
      </n-float-label>
      <n-input-group data-testid="probe-group">
        <n-input-group-addon>https://</n-input-group-addon>
        <n-input ariaLabel="Probe host" />
        <n-select ariaLabel="Probe domain" [options]="choices" />
        <n-button>Probe verify</n-button>
      </n-input-group>
    </section>
  `,
})
export class FormBehaviorFields {
  protected readonly choices = [
    { label: 'One', value: 'one' },
    { label: 'Two', value: 'two' },
  ];
  protected readonly amount = new FormControl(20);
  protected readonly amountEdits = signal(0);
  protected readonly price = new FormControl(0.1);
  protected readonly code = signal('');
  protected readonly color = signal('4285F4');
  protected readonly tags = signal<string[]>(['one']);
  protected readonly letters = /[a-f]/g;
  protected readonly lettersControl = new FormControl('', Validators.required);
  protected readonly many = Array.from(
    { length: 40 },
    (_, index) => `City ${index + 1}`,
  );
  protected readonly plan = signal('Free');
  protected readonly view = signal('Day');
  protected readonly required = signal(false);
  protected readonly disabled = signal(false);
  protected readonly zones = [
    { label: 'Europe', children: [{ label: 'Spain', value: 'es' }] },
  ];
  protected readonly folders = [
    { key: 'musica', label: 'Música' },
    { key: 'docs', label: 'Documents', children: [{ key: 'cv', label: 'CV' }] },
  ];
  protected readonly range: [Date, Date] = [
    new Date(2026, 0, 10, 9),
    new Date(2026, 0, 12, 18),
  ];
}
