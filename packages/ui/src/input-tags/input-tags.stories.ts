import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NInputTags } from './input-tags.component.js';

const meta: Meta<NInputTags> = {
  title: 'Forms/InputTags',
  component: NInputTags,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NInputTags],
    }),
  ],
  args: {
    label: 'Cache Revalidation Tags',
    placeholder: 'Add tag and press Enter...',
    maxTags: 6,
    allowDuplicates: false,
    clearable: true,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NInputTags>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      tags: ['ssr-home', 'pricing-v2', 'edge-eu'],
    },
    template: `
      <div style="width: 380px;">
        <n-input-tags
          [label]="label"
          [placeholder]="placeholder"
          [maxTags]="maxTags"
          [allowDuplicates]="allowDuplicates"
          [clearable]="clearable"
          [disabled]="disabled"
          hint="Press Enter or comma to add; Backspace removes the last chip."
          [(value)]="tags"
        />
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};

export const States: Story = {
  render: () => ({
    props: {
      locked: ['production', 'immutable'],
      invalid: ['invalid tag'],
    },
    template: `
      <div style="display: grid; gap: 16px; width: 380px;">
        <n-input-tags label="Limit reached" [maxTags]="2" [value]="['edge-eu', 'edge-us']" />
        <n-input-tags label="Disabled" [(value)]="locked" [disabled]="true" />
        <n-input-tags label="Validation error" [(value)]="invalid" error="Tags must be lowercase kebab-case." />
      </div>
    `,
  }),
};
