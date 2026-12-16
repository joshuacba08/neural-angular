import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NAutoComplete,
  NButton,
  NCascadeSelect,
  NCheckbox,
  NColorPicker,
  NDatePicker,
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

/** Every form control with the same hint, error, required and disabled state. */
@Component({
  selector: 'app-form-states-fields',
  imports: [
    NAutoComplete,
    NButton,
    NCascadeSelect,
    NCheckbox,
    NColorPicker,
    NDatePicker,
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
    ReactiveFormsModule,
  ],
  template: `
    <section aria-label="Field states">
      <n-button (click)="error.set('Fix this field')">Show errors</n-button>
      <n-button (click)="required.set(true)">Require fields</n-button>
      <n-button (click)="disabled.set(true)">Disable all</n-button>

      <div data-field="autocomplete">
        <n-autocomplete
          label="State autocomplete"
          [suggestions]="options"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="cascade-select">
        <n-cascade-select
          label="State cascade"
          [options]="nested"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="checkbox">
        <n-checkbox
          label="State checkbox"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="color-picker">
        <n-color-picker
          label="State color"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="datepicker">
        <n-datepicker
          label="State date"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="datepicker-popup">
        <n-datepicker
          label="State day"
          display="popup"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="file-upload">
        <n-file-upload
          label="State files"
          [formControl]="files"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
        <output aria-label="State files touched">{{ files.touched }}</output>
      </div>
      <div data-field="input">
        <n-input
          label="State input"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="input-number">
        <n-input-number
          label="State number"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="input-otp">
        <n-input-otp
          label="State code"
          [length]="4"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="input-tags">
        <n-input-tags
          label="State tags"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="knob">
        <n-knob
          label="State knob"
          [hint]="hint"
          [error]="error()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="listbox">
        <n-listbox
          label="State listbox"
          [options]="options"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="multi-select">
        <n-multi-select
          label="State multiple"
          [options]="options"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="password">
        <n-password
          label="State password"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="radio-group">
        <n-radio-group
          label="State radio"
          [options]="choices"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="rating">
        <n-rating
          label="State rating"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="select">
        <n-select
          label="State select"
          [options]="choices"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="select-button">
        <n-select-button
          label="State segments"
          [options]="options"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="slider">
        <n-slider
          label="State slider"
          [hint]="hint"
          [error]="error()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="switch">
        <n-switch
          label="State switch"
          [checked]="checked()"
          (checkedChange)="checked.set($event)"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="textarea">
        <n-textarea
          label="State notes"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="toggle-button">
        <n-toggle-button
          onLabel="State toggle"
          offLabel="State toggle"
          [disabled]="disabled()"
        />
      </div>
      <div data-field="tree-select">
        <n-tree-select
          label="State tree"
          [options]="tree"
          [hint]="hint"
          [error]="error()"
          [required]="required()"
          [disabled]="disabled()"
        />
      </div>
    </section>
  `,
})
export class FormStatesFields {
  protected readonly hint = 'Help for this field';
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly required = signal(false);
  protected readonly disabled = signal(false);
  protected readonly checked = signal(false);
  protected readonly files = new FormControl([]);
  protected readonly options = ['One', 'Two'];
  protected readonly choices = [
    { label: 'One', value: 'one' },
    { label: 'Two', value: 'two' },
  ];
  protected readonly nested = [{ label: 'One', value: 'one' }];
  protected readonly tree = [{ key: 'one', label: 'One' }];
}
