import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NCascadeSelect } from './cascade-select.component.js';
import type { NCascadeOption } from './cascade-select.types.js';

const DEPLOY_REGIONS: NCascadeOption<string>[] = [
  {
    label: 'North America',
    icon: 'cpu',
    children: [
      {
        label: 'United States',
        children: [
          { label: 'Washington D.C. (iad1)', value: 'iad1' },
          { label: 'San Francisco (sfo1)', value: 'sfo1' },
          { label: 'Cleveland (cle1)', value: 'cle1' },
        ],
      },
      {
        label: 'Canada',
        children: [{ label: 'Montreal (yul1)', value: 'yul1' }],
      },
    ],
  },
  {
    label: 'Europe',
    icon: 'shield',
    children: [
      {
        label: 'Germany',
        children: [{ label: 'Frankfurt (fra1)', value: 'fra1' }],
      },
      {
        label: 'Ireland',
        children: [{ label: 'Dublin (dub1)', value: 'dub1' }],
      },
    ],
  },
  {
    label: 'Asia Pacific',
    icon: 'sparkles',
    children: [
      {
        label: 'Japan',
        children: [{ label: 'Tokyo (hnd1)', value: 'hnd1' }],
      },
      {
        label: 'Singapore',
        children: [{ label: 'Singapore (sin1)', value: 'sin1' }],
      },
    ],
  },
];

const meta: Meta<NCascadeSelect<string>> = {
  title: 'Forms/CascadeSelect',
  component: NCascadeSelect,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NCascadeSelect],
    }),
  ],
  args: {
    label: 'Primary Edge Region',
    placeholder: 'Select region hierarchy',
    options: DEPLOY_REGIONS,
    clearable: true,
    showPath: true,
    size: 'md',
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NCascadeSelect<string>>;

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <div style="width: 340px; min-height: 290px;">
        <n-cascade-select
          [label]="label"
          [placeholder]="placeholder"
          [options]="options"
          [clearable]="clearable"
          [showPath]="showPath"
          [size]="size"
          [disabled]="disabled"
          [hint]="hint"
          [error]="error"
        />
      </div>
    `,
  }),
};

export const PreviewOpen: Story = {
  // The open panel covers the page to close with a click, so the docs isolate it.
  parameters: { docs: { story: { inline: false, height: '360px' } } },
  render: () => ({
    props: {
      options: DEPLOY_REGIONS,
      selected: 'iad1',
    },
    template: `
      <div style="width: 580px; min-height: 290px; padding-top: 8px;">
        <div style="width: 320px;">
          <n-cascade-select
            label="Primary Edge Region"
            [options]="options"
            [(value)]="selected"
            [defaultOpen]="true"
          />
        </div>
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    props: { options: DEPLOY_REGIONS },
    template: `
      <div style="display: grid; gap: 14px; width: 320px;">
        <n-cascade-select label="Disabled" [options]="options" [disabled]="true" value="fra1" />
        <n-cascade-select label="Validation error" [options]="options" error="Select a compliance region" />
      </div>
    `,
  }),
};

export const InScrollContainer: Story = {
  render: () => ({
    props: { options: DEPLOY_REGIONS },
    template: `
      <div style="width: 340px; height: 130px; overflow: auto; padding: 16px; box-sizing: border-box; border: 1px solid var(--n-border-1); border-radius: var(--n-radius-md);">
        <n-cascade-select label="Edge region" [options]="options" />
        <p style="margin: 24px 0 0; height: 160px; font-size: 13px; color: var(--n-text-2);">
          Scroll this box: the panel is not part of it.
        </p>
      </div>
    `,
  }),
};
