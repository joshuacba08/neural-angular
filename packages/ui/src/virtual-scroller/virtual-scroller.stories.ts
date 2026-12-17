import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import {
  NVirtualItemTemplate,
  NVirtualScroller,
} from './virtual-scroller.component.js';

const TELEMETRY_EVENTS = Array.from({ length: 10000 }, (_, i) => ({
  id: i + 1,
  route:
    i % 3 === 0
      ? '/products/neural-gpu'
      : i % 3 === 1
        ? '/api/v2/inference'
        : '/blog/angular-ssr',
  region: ['iad1', 'fra1', 'hnd1', 'sfo1'][i % 4],
  status: i % 17 === 0 ? '304' : '200',
  latency: `${(6 + (i % 19) * 1.4).toFixed(1)} ms`,
}));

const meta: Meta<NVirtualScroller> = {
  title: 'Data/VirtualScroller',
  component: NVirtualScroller,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NVirtualScroller, NVirtualItemTemplate],
    }),
  ],
  args: {
    itemSize: 44,
    scrollHeight: 310,
    overscan: 4,
    ssrInitialCount: 10,
    showStats: true,
    loading: false,
  },
};

export default meta;
type Story = StoryObj<NVirtualScroller>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      events: TELEMETRY_EVENTS,
    },
    template: `
      <div style="width: 640px; max-width: 100%;">
        <n-virtual-scroller
          [items]="events"
          [itemSize]="itemSize"
          [scrollHeight]="scrollHeight"
          [overscan]="overscan"
          [ssrInitialCount]="ssrInitialCount"
          [showStats]="showStats"
          [loading]="loading"
        >
          <ng-template nVirtualItem let-item let-idx="index">
            <div style="width: 100%; padding: 0 14px; display: grid; grid-template-columns: 72px 1fr 64px 58px 72px; align-items: center; gap: 10px; font-size: 12.5px;">
              <span style="font-family: var(--n-font-mono); color: var(--n-text-3);">#{{ item.id }}</span>
              <span style="color: var(--n-text-1); font-weight: 500;">{{ item.route }}</span>
              <span style="font-family: var(--n-font-mono); color: var(--n-color-primary-bright);">{{ item.region }}</span>
              <span style="font-family: var(--n-font-mono); color: var(--n-color-success);">{{ item.status }}</span>
              <span style="font-family: var(--n-font-mono); text-align: right; color: var(--n-text-2);">{{ item.latency }}</span>
            </div>
          </ng-template>
        </n-virtual-scroller>
      </div>
    `,
  }),
};

export const TenThousandRows: Story = {
  render: Playground.render,
};
