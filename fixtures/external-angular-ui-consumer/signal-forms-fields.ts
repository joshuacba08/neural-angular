import { Component, computed, signal } from '@angular/core';
import {
  disabled,
  email,
  form,
  FormField,
  max,
  maxLength,
  min,
  readonly,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import {
  NAutoComplete,
  NCascadeSelect,
  NCheckbox,
  NColorPicker,
  NDatePicker,
  NDropzone,
  NFileUpload,
  NInput,
  NInputNumber,
  NInputOtp,
  NInputTags,
  NKnob,
  NListbox,
  NMultiSelect,
  NPassword,
  NRadioGroup,
  NRating,
  NSelect,
  NSelectButton,
  NSlider,
  NSwitch,
  NTextarea,
  NToggleButton,
  NTreeSelect,
} from '@neuralangular/angular-ui';

const cities = [
  { label: 'Lima', value: 'lima' },
  { label: 'Quito', value: 'quito' },
];

/** Every field of the package in one form of Signal Forms. */
@Component({
  selector: 'app-signal-forms-fields',
  imports: [
    FormField,
    NAutoComplete,
    NCascadeSelect,
    NCheckbox,
    NColorPicker,
    NDatePicker,
    NDropzone,
    NFileUpload,
    NInput,
    NInputNumber,
    NInputOtp,
    NInputTags,
    NKnob,
    NListbox,
    NMultiSelect,
    NPassword,
    NRadioGroup,
    NRating,
    NSelect,
    NSelectButton,
    NSlider,
    NSwitch,
    NTextarea,
    NToggleButton,
    NTreeSelect,
  ],
  template: `
    <section aria-label="Signal forms">
      <n-input data-field="input" label="S input" [formField]="f.input" />
      <n-textarea
        data-field="textarea"
        label="S textarea"
        [formField]="f.textarea"
      />
      <n-password
        data-field="password"
        label="S password"
        [formField]="f.password"
      />
      <n-input-number
        data-field="number"
        label="S number"
        [formField]="f.number"
      />
      <n-input-otp
        data-field="otp"
        label="S otp"
        [length]="4"
        [formField]="f.otp"
      />
      <n-input-tags data-field="tags" label="S tags" [formField]="f.tags" />
      <n-autocomplete
        data-field="autocomplete"
        label="S autocomplete"
        [suggestions]="names"
        [formField]="f.autocomplete"
      />
      <n-select
        data-field="select"
        label="S select"
        [options]="cities"
        [formField]="f.select"
      />
      <n-multi-select
        data-field="multi"
        label="S multi"
        [options]="names"
        [formField]="f.multi"
      />
      <n-listbox
        data-field="listbox"
        label="S listbox"
        [options]="names"
        [formField]="f.listbox"
      />
      <n-cascade-select
        data-field="cascade"
        label="S cascade"
        [options]="cascade"
        [formField]="f.cascade"
      />
      <n-tree-select
        data-field="tree"
        label="S tree"
        [options]="nodes"
        [formField]="f.tree"
      />
      <n-datepicker
        data-field="date"
        label="S date"
        display="popup"
        [formField]="f.date"
      />
      <n-color-picker
        data-field="color"
        label="S color"
        [formField]="f.color"
      />
      <n-checkbox
        data-field="checkbox"
        label="S checkbox"
        [formField]="f.checkbox"
      />
      <n-switch data-field="switch" label="S switch" [formField]="f.switch" />
      <n-radio-group
        data-field="radio"
        label="S radio"
        [options]="cities"
        [formField]="f.radio"
      />
      <n-select-button
        data-field="segments"
        label="S segments"
        [options]="names"
        [formField]="f.segments"
      />
      <n-toggle-button
        data-field="toggle"
        onLabel="S toggle"
        offLabel="S toggle"
        [formField]="f.toggle"
      />
      <n-slider data-field="slider" label="S slider" [formField]="f.slider" />
      <n-knob data-field="knob" label="S knob" [formField]="f.knob" />
      <n-rating data-field="rating" label="S rating" [formField]="f.rating" />
      <n-dropzone
        data-field="dropzone"
        title="S dropzone"
        [formField]="f.dropzone"
      />
      <n-file-upload
        data-field="upload"
        label="S upload"
        [formField]="f.upload"
      />

      <button type="button" (click)="lock.set(!lock())">S lock</button>
      <button type="button" (click)="frozen.set(!frozen())">S freeze</button>
      <button type="button" (click)="fill()">S fill</button>
      <button type="button" (click)="save()">S save</button>
      <button type="button" (click)="reset()">S reset</button>
      @for (name of names24; track name) {
        <button type="button" (click)="focus(name)">S focus {{ name }}</button>
      }
      <output aria-label="S model" style="overflow-wrap: anywhere">{{
        text()
      }}</output>
    </section>
  `,
})
export class SignalFormsFields {
  protected readonly names = ['Lima', 'Quito'];
  protected readonly cities = cities;
  protected readonly cascade = cities;
  protected readonly nodes = [
    { key: 'lima', label: 'Lima' },
    { key: 'quito', label: 'Quito' },
  ];
  protected readonly lock = signal(false);
  protected readonly frozen = signal(false);

  private readonly empty = () => ({
    input: '',
    textarea: '',
    password: '',
    number: 0,
    otp: '',
    tags: [] as string[],
    autocomplete: '',
    select: '',
    multi: [] as string[],
    listbox: null as string | null,
    cascade: null as string | null,
    tree: null as string | null,
    date: null as Date | null,
    color: '4285F4',
    checkbox: false,
    switch: false,
    radio: null as string | null,
    segments: null as string | null,
    toggle: false,
    slider: 10,
    knob: 10,
    rating: 0,
    dropzone: [] as File[],
    upload: [] as File[],
  });
  protected readonly names24 = Object.keys(this.empty()) as (keyof ReturnType<
    typeof this.empty
  >)[];
  protected readonly model = signal(this.empty());
  protected readonly text = computed(() => JSON.stringify(this.model()));

  protected readonly f = form(this.model, (path) => {
    disabled(path, { when: () => this.lock() });
    readonly(path, { when: () => this.frozen() });
    required(path.input);
    email(path.input);
    required(path.textarea, { message: 'Tell us more' });
    maxLength(path.textarea, 20);
    required(path.password);
    min(path.number, 1);
    max(path.number, 9);
    required(path.otp);
    for (const list of [path.tags, path.multi]) {
      validate(list, ({ value }) =>
        value().length ? undefined : { kind: 'required' },
      );
    }
    for (const files of [path.dropzone, path.upload]) {
      validate(files, ({ value }) =>
        value().length ? undefined : { kind: 'required' },
      );
    }
    required(path.autocomplete);
    required(path.select);
    required(path.listbox);
    required(path.cascade);
    required(path.tree);
    required(path.date);
    validate(path.color, ({ value }) =>
      value().toUpperCase() === '4285F4'
        ? { kind: 'brand', message: 'Choose another color' }
        : undefined,
    );
    required(path.checkbox);
    required(path.switch);
    required(path.radio);
    required(path.segments);
    required(path.toggle);
    min(path.slider, 20);
    max(path.slider, 50);
    min(path.knob, 20);
    max(path.knob, 50);
    min(path.rating, 1);
  });

  protected focus(name: keyof ReturnType<typeof this.empty>): void {
    this.f[name]().focusBoundControl();
  }

  protected async save(): Promise<void> {
    await submit(this.f, async () => undefined);
    this.f().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  protected fill(): void {
    this.model.set({
      input: 'ana@example.com',
      textarea: 'Hello',
      password: 'secret',
      number: 4,
      otp: '1234',
      tags: ['one', 'two'],
      autocomplete: 'Lima',
      select: 'lima',
      multi: ['Lima'],
      listbox: 'Lima',
      cascade: 'lima',
      tree: 'lima',
      date: new Date(2026, 4, 15),
      color: '34A853',
      checkbox: true,
      switch: true,
      radio: 'lima',
      segments: 'Lima',
      toggle: true,
      slider: 30,
      knob: 30,
      rating: 3,
      dropzone: [],
      upload: [],
    });
  }

  protected reset(): void {
    this.f().reset(this.empty());
  }
}
