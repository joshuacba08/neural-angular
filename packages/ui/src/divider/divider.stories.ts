import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NDivider } from './divider.component.js';

const meta: Meta<NDivider> = {
  title: 'Panel/Divider',
  component: NDivider,
  decorators: [
    moduleMetadata({
      imports: [NDivider, NBadge, NIcon],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    layout: { control: 'select', options: ['horizontal', 'vertical'], table: { category: 'Inputs' } },
    type: { control: 'select', options: ['solid', 'dashed', 'dotted'], table: { category: 'Inputs' } },
    align: {
      control: 'select',
      options: ['left', 'center', 'right', 'top', 'bottom'],
      table: { category: 'Inputs' },
    },
  },
  args: {
    layout: 'horizontal',
    type: 'solid',
    align: 'center',
  },
};

export default meta;
type Story = StoryObj<NDivider>;

export const TypesAndAlignment: Story = {
  name: 'Types & Alignment',
  render: () => ({
    template: `
      <div style="width:min(540px,90vw);display:grid;gap:4px">
        <p style="margin:0;font-size:13px;color:var(--n-text-2)">Primary SSR route manifest configuration</p>
        <n-divider type="solid" align="left">
          <n-icon name="shield" size="xs" />
          <span>Security Layer</span>
        </n-divider>
        <p style="margin:0;font-size:13px;color:var(--n-text-2)">Strict CSP nonces and origin verification enabled.</p>
        <n-divider type="dashed" align="center">
          <n-badge variant="primary" size="sm">OR</n-badge>
        </n-divider>
        <p style="margin:0;font-size:13px;color:var(--n-text-2)">Fallback edge caching with Stale-While-Revalidate.</p>
        <n-divider type="dotted" align="right">
          <span>Edge Metadata</span>
        </n-divider>
      </div>
    `,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div style="display:flex;align-items:center;height:120px;width:min(520px,90vw);padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-1)">
        <div style="flex:1;text-align:center">
          <div style="font-size:13px;font-weight:600">SSR Render</div>
          <div style="font-size:12px;color:var(--n-text-3)">Node 22 Function</div>
        </div>
        <n-divider layout="vertical" align="center">OR</n-divider>
        <div style="flex:1;text-align:center">
          <div style="font-size:13px;font-weight:600">Edge Prerender</div>
          <div style="font-size:12px;color:var(--n-text-3)">Static CDN Asset</div>
        </div>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(480px,90vw);min-height:110px;display:flex;align-items:center;justify-content:center">
        <n-divider [layout]="layout" [type]="type" [align]="align">Section</n-divider>
      </div>
    `,
  }),
};
