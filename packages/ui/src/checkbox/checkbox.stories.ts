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
    indeterminate: false,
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
        [indeterminate]="indeterminate"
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
        <n-checkbox label="Mixed" [indeterminate]="true" />
        <n-checkbox label="Disabled unchecked" [disabled]="true" />
        <n-checkbox label="Disabled checked" [checked]="true" [disabled]="true" />
      </div>
    `,
  }),
};

export const SelectAll: Story = {
  render: () => ({
    props: {
      items: [
        { label: 'Orders', checked: true },
        { label: 'Customers', checked: false },
        { label: 'Products', checked: true },
      ],
    },
    template: `
      @let count = (items[0].checked ? 1 : 0) + (items[1].checked ? 1 : 0) + (items[2].checked ? 1 : 0);
      <div style="display: grid; gap: 12px;">
        <n-checkbox
          label="Export everything"
          [checked]="count === 3"
          [indeterminate]="count > 0 && count < 3"
          (checkedChange)="items[0].checked = $event; items[1].checked = $event; items[2].checked = $event"
        />
        <div style="display: grid; gap: 12px; padding-inline-start: 26px;">
          @for (item of items; track item.label) {
            <n-checkbox [label]="item.label" [(checked)]="item.checked" />
          }
        </div>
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
