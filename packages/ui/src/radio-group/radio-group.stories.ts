import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NRadioGroup, type NRadioOption } from './radio-group.component.js';

const runtimeOptions: readonly NRadioOption<string>[] = [
  { value: 'nodejs22.x', label: 'Node.js 22 (Default)' },
  { value: 'nodejs24.x', label: 'Node.js 24' },
  { value: 'nodejs26.x', label: 'Node.js 26' },
];

const cacheOptions: readonly NRadioOption<string>[] = [
  { value: 'public-swr', label: 'Public SWR (CDN cached)' },
  { value: 'private-no-store', label: 'Private no-store (Authenticated)' },
  { value: 'immutable-asset', label: 'Immutable asset (HTML restricted)', disabled: true },
];

const planOptions: readonly NRadioOption<string>[] = [
  { value: 'hobby', label: 'Hobby', description: 'One project and community support' },
  { value: 'team', label: 'Team', description: 'Shared projects for up to 10 people' },
  { value: 'enterprise', label: 'Enterprise', description: 'Single sign-on and audit logs', disabled: true },
];

const meta: Meta<NRadioGroup<string>> = {
  title: 'Forms/RadioGroup',
  component: NRadioGroup,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NRadioGroup, ReactiveFormsModule],
    }),
  ],
  argTypes: {
    label: {
      control: 'text',
      description: 'Legend label for the radio fieldset.',
    },
    orientation: {
      control: 'inline-radio',
      options: ['vertical', 'horizontal'],
      description: 'Whether the options go one below the other or side by side.',
    },
    value: {
      control: 'select',
      options: ['nodejs22.x', 'nodejs24.x', 'nodejs26.x'],
      description: 'Selected option value.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the entire radio group.',
    },
  },
  args: {
    label: 'Vercel Node.js Runtime',
    options: runtimeOptions,
    orientation: 'vertical',
    value: 'nodejs22.x',
    disabled: false,
  },
};

export default meta;

type Story = StoryObj<NRadioGroup<string>>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-radio-group
        [label]="label"
        [options]="options"
        [orientation]="orientation"
        [value]="value"
        [disabled]="disabled"
      />
    `,
  }),
};

export const Basic: Story = {
  render: () => ({
    props: { runtimeOptions },
    template: `
      <n-radio-group
        label="Vercel Node.js Runtime"
        [options]="runtimeOptions"
        value="nodejs22.x"
      />
    `,
  }),
};

export const Descriptions: Story = {
  render: () => ({
    props: { planOptions },
    template: `
      <n-radio-group label="Plan" [options]="planOptions" value="team" />
    `,
  }),
};

export const Horizontal: Story = {
  render: () => ({
    props: { runtimeOptions },
    template: `
      <n-radio-group
        label="Vercel Node.js Runtime"
        orientation="horizontal"
        [options]="runtimeOptions"
        value="nodejs24.x"
      />
    `,
  }),
};

export const DisabledOptions: Story = {
  render: () => ({
    props: { cacheOptions },
    template: `
      <n-radio-group
        label="Route Cache Policy"
        [options]="cacheOptions"
        value="public-swr"
      />
    `,
  }),
};

export const DisabledGroup: Story = {
  render: () => ({
    props: { runtimeOptions },
    template: `
      <n-radio-group
        label="Locked Runtime"
        [options]="runtimeOptions"
        value="nodejs24.x"
        [disabled]="true"
      />
    `,
  }),
};

export const ReactiveForm: Story = {
  render: () => ({
    props: {
      runtimeOptions,
      runtimeControl: new FormControl('nodejs24.x', { nonNullable: true }),
    },
    template: `
      <div style="display: grid; gap: 12px;">
        <n-radio-group
          label="Select target runtime"
          [options]="runtimeOptions"
          [formControl]="runtimeControl"
        />
        <span style="font-family: var(--n-font-mono); font-size: 12px; color: var(--n-text-2);">
          Selected value: {{ runtimeControl.value }}
        </span>
      </div>
    `,
  }),
};
