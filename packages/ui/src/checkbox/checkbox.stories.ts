import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NCheckbox } from './checkbox.component.js';

const meta: Meta<NCheckbox> = {
  title: 'Forms/Checkbox',
  component: NCheckbox,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NCheckbox, ReactiveFormsModule],
    }),
  ],
  argTypes: {
    label: {
      control: 'text',
      description: 'Visible checkbox label.',
    },
    checked: {
      control: 'boolean',
      description: 'Initial checked state when used standalone.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables interaction and applies muted styling.',
    },
  },
  args: {
    label: 'Enable incremental hydration',
    checked: true,
    disabled: false,
  },
};

export default meta;

type Story = StoryObj<NCheckbox>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-checkbox
        [label]="label"
        [checked]="checked"
        [disabled]="disabled"
      />
    `,
  }),
};

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 12px;">
        <n-checkbox label="Accept production defaults" [checked]="true" />
        <n-checkbox label="Send anonymous diagnostics" />
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 12px;">
        <n-checkbox label="Unchecked" />
        <n-checkbox label="Checked" [checked]="true" />
        <n-checkbox label="Disabled unchecked" [disabled]="true" />
        <n-checkbox label="Disabled checked" [checked]="true" [disabled]="true" />
      </div>
    `,
  }),
};

export const ReactiveForm: Story = {
  render: () => ({
    props: {
      strictControl: new FormControl(true, { nonNullable: true }),
    },
    template: `
      <div style="display: grid; gap: 10px;">
        <n-checkbox
          label="Fail CI on neural-verify warnings (--strict)"
          [formControl]="strictControl"
        />
        <span style="font-family: var(--n-font-mono); font-size: 12px; color: var(--n-text-2);">
          FormControl value: {{ strictControl.value }}
        </span>
      </div>
    `,
  }),
};
