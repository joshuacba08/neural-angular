import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NOrderList } from './order-list.component.js';

const PIPELINE_STAGES = [
  { id: 'origin', label: 'Origin & Host Allowlist Guard' },
  { id: 'ratelimit', label: 'Distributed Redis Rate Limiter' },
  { id: 'cache', label: 'Localized SWR Cache Lookup' },
  { id: 'ssr', label: 'Angular 22 Streaming SSR Render' },
  { id: 'csp', label: 'CSP Nonce & Security Headers' },
];

const meta: Meta<NOrderList> = {
  title: 'Data/OrderList',
  component: NOrderList,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NOrderList],
    }),
  ],
  args: {
    header: 'Middleware Execution Priority',
    filter: true,
    dragDrop: true,
    showRankIndex: true,
    showUndo: true,
    controlsPosition: 'start',
  },
};

export default meta;
type Story = StoryObj<NOrderList>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      stages: [...PIPELINE_STAGES],
    },
    template: `
      <div style="width: 460px; max-width: 100%;">
        <n-order-list
          [header]="header"
          [filter]="filter"
          [dragDrop]="dragDrop"
          [showRankIndex]="showRankIndex"
          [showUndo]="showUndo"
          [controlsPosition]="controlsPosition"
          [(value)]="stages"
        />
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
