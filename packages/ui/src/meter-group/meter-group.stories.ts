import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NMeterGroup } from './meter-group.component.js';
import type { NMeterItem } from './meter-group.types.js';

const CLUSTER_ITEMS: NMeterItem[] = [
  { label: 'Edge Cache', value: 32, icon: 'zap', color: '#8b5cf6' },
  { label: 'SSR Bundles', value: 24, icon: 'box', color: '#38bdf8' },
  { label: 'Static Assets', value: 18, icon: 'image', color: '#22c55e' },
  { label: 'Audit Logs', value: 11, icon: 'shield', color: '#f59e0b' },
];

const meta: Meta<NMeterGroup> = {
  title: 'Misc/MeterGroup',
  component: NMeterGroup,
  decorators: [moduleMetadata({ imports: [NMeterGroup] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NMeterGroup>;

export const Horizontal: Story = {
  args: {
    value: CLUSTER_ITEMS,
    max: 100,
    orientation: 'horizontal',
    labelPosition: 'end',
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(520px,90vw);padding:20px;border:1px solid var(--n-border-1);border-radius:16px;background:var(--n-surface-1)">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px">
          <strong style="font-size:14px">Region Quota Allocation</strong>
          <span style="font-size:12px;color:var(--n-text-3);font-family:var(--n-font-mono)">85 / 100 GB</span>
        </div>
        <n-meter-group
          [value]="value"
          [max]="max"
          [orientation]="orientation"
          [labelPosition]="labelPosition"
        />
      </div>
    `,
  }),
};

export const Vertical: Story = {
  args: {
    value: CLUSTER_ITEMS,
    max: 100,
    orientation: 'vertical',
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(360px,90vw);padding:20px;border:1px solid var(--n-border-1);border-radius:16px;background:var(--n-surface-1)">
        <n-meter-group [value]="value" [max]="max" [orientation]="orientation" />
      </div>
    `,
  }),
};
