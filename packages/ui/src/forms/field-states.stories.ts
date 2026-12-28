import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NAutoComplete } from '../autocomplete/autocomplete.component.js';
import { NCascadeSelect } from '../cascade-select/cascade-select.component.js';
import { NCheckbox } from '../checkbox/checkbox.component.js';
import { NColorPicker } from '../color-picker/color-picker.component.js';
import { NDatePicker } from '../datepicker/datepicker.component.js';
import { NFileUpload } from '../file-upload/file-upload.component.js';
import { NInput } from '../input/input.component.js';
import { NInputNumber } from '../input-number/input-number.component.js';
import { NInputOtp } from '../input-otp/input-otp.component.js';
import { NInputTags } from '../input-tags/input-tags.component.js';
import { NKnob } from '../knob/knob.component.js';
import { NListbox } from '../listbox/listbox.component.js';
import { NMultiSelect } from '../multi-select/multi-select.component.js';
import { NPassword } from '../password/password.component.js';
import { NRadioGroup } from '../radio-group/radio-group.component.js';
import { NRating } from '../rating/rating.component.js';
import { NSelect } from '../select/select.component.js';
import { NSelectButton } from '../select-button/select-button.component.js';
import { NSlider } from '../slider/slider.component.js';
import { NSwitch } from '../switch/switch.component.js';
import { NTextarea } from '../textarea/textarea.component.js';
import { NTreeSelect } from '../tree-select/tree-select.component.js';

interface FieldStateArgs {
  hint: string;
  error: string;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
}

const meta: Meta<FieldStateArgs> = {
  title: 'Forms/Field states',
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NAutoComplete,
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
        NTreeSelect,
      ],
    }),
  ],
  args: {
    hint: 'You can change this later.',
    error: '',
    required: false,
    disabled: false,
    readonly: false,
  },
  render: (args) => ({
    props: {
      ...args,
      names: ['Basic', 'Team', 'Company'],
      options: [
        { label: 'Basic', value: 'basic' },
        { label: 'Team', value: 'team' },
      ],
      tree: [
        {
          key: 'eu',
          label: 'Europe',
          children: [{ key: 'es', label: 'Spain' }],
        },
      ],
    },
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:28px;align-items:start">
        <n-input label="Name" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-password label="Password" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-input-number label="Seats" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-autocomplete label="City" [suggestions]="names" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-select label="Plan" placeholder="Choose a plan" [options]="options" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-multi-select label="Plans" [options]="names" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-cascade-select label="Category" [options]="options" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-tree-select label="Region" [options]="tree" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-input-tags label="Tags" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-textarea label="Notes" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-checkbox label="Accept the terms" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-switch label="Send notifications" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-radio-group label="Billing" [options]="options" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-select-button label="Size" [options]="names" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-listbox label="Product" [options]="names" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-input-otp label="Code" [length]="4" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-rating label="Score" [value]="3" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-slider label="Volume" [value]="40" [hint]="hint" [error]="error" [disabled]="disabled" [readonly]="readonly" />
        <n-knob label="Gain" [hint]="hint" [error]="error" [disabled]="disabled" [readonly]="readonly" />
        <n-color-picker label="Brand color" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-datepicker label="Start date" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
        <n-file-upload label="Documents" [hint]="hint" [error]="error" [required]="required" [disabled]="disabled" [readonly]="readonly" />
      </div>
    `,
  }),
};

export default meta;
type Story = StoryObj<FieldStateArgs>;

export const Hint: Story = {};

export const RequiredWithError: Story = {
  args: { error: 'Check this field.', required: true },
};

export const Disabled: Story = { args: { disabled: true } };

/** The fields take the focus, but their value stays the same. */
export const Readonly: Story = { args: { readonly: true } };
