import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NInput } from './input.component.js';

const meta: Meta<NInput> = {
  title: 'Forms/Input',
  component: NInput,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NInput],
    }),
  ],
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    variant: {
      control: 'select',
      options: ['default', 'filled', 'ghost'],
    },
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'search', 'url', 'tel'],
    },
  },
  args: {
    label: 'Full name',
    placeholder: 'Enter your name',
    type: 'text',
    size: 'md',
    variant: 'default',
    value: '',
    hint: '',
    error: '',
    disabled: false,
    readonly: false,
    required: false,
    maxlength: undefined,
  },
};

export default meta;

type Story = StoryObj<NInput>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width: min(420px, calc(100vw - 48px));">
        <n-input
          [label]="label"
          [placeholder]="placeholder"
          [type]="type"
          [size]="size"
          [variant]="variant"
          [value]="value"
          [hint]="hint"
          [error]="error"
          [disabled]="disabled"
          [readonly]="readonly"
          [required]="required"
          [maxlength]="maxlength"
        />
      </div>
    `,
  }),
};

// Mirrors "Inputs & Forms · Text Inputs" from the design reference.
export const TextInputs: Story = {
  render: () => ({
    template: `
      <div class="n-story-grid">
        <n-input label="Full name" placeholder="Enter your name" autocomplete="name" />
        <n-input
          label="Email"
          type="email"
          placeholder="you@company.com"
          autocomplete="email"
        />
        <n-input
          label="Agent ID"
          placeholder="neural-agent-01"
          hint="Unique name of the agent"
        />
        <n-input
          label="Domain"
          value="my shop.com"
          error="Remove the spaces from the domain"
        />
      </div>
    `,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="n-story-grid">
        <n-input label="Default" variant="default" placeholder="Surface field" />
        <n-input label="Filled" variant="filled" placeholder="Filled field" />
        <n-input label="Ghost" variant="ghost" placeholder="Ghost field" />
      </div>
    `,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="n-story-grid">
        <n-input label="Small" size="sm" placeholder="Small field" />
        <n-input label="Medium" size="md" placeholder="Medium field" />
        <n-input label="Large" size="lg" placeholder="Large field" />
      </div>
    `,
  }),
};

export const Search: Story = {
  render: () => ({
    template: `
      <div style="width: min(560px, calc(100vw - 48px));">
        <n-input
          type="search"
          ariaLabel="Search the documentation"
          placeholder="Search components, tokens, patterns…"
        />
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="n-story-grid">
        <n-input label="Disabled" placeholder="Disabled field" [disabled]="true" />
        <n-input label="Read only" value="neural-agent-01" [readonly]="true" />
        <n-input label="Required" placeholder="Required field" [required]="true" />
        <n-input label="Invalid" value="my shop.com" error="Remove the spaces from the domain" />
      </div>
    `,
  }),
};
