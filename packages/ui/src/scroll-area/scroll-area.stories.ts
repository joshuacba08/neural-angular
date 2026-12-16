import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NScrollArea } from './scroll-area.component.js';

const meta: Meta<NScrollArea> = {
  title: 'Panel/Scroll Area',
  component: NScrollArea,
  decorators: [
    moduleMetadata({
      imports: [NScrollArea, NBadge],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    orientation: { control: 'select', options: ['vertical', 'horizontal', 'both'], table: { category: 'Inputs' } },
    height: { control: 'text', table: { category: 'Inputs' } },
    scrollbarSize: { control: 'select', options: ['thin', 'md'], table: { category: 'Inputs' } },
    bordered: { control: 'boolean', table: { category: 'Inputs' } },
    padded: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    orientation: 'vertical',
    height: '220px',
    scrollbarSize: 'thin',
    bordered: true,
    padded: true,
  },
};

export default meta;
type Story = StoryObj<NScrollArea>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="width:min(540px,90vw)">
        <n-scroll-area height="240px" ariaLabel="SSR audit log">
          <div style="display:grid;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--n-surface-2)">
              <span style="font-family:var(--n-font-mono);font-size:12px">T1 · Browser bundle secret scan</span>
              <n-badge variant="success" size="sm">Pass</n-badge>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--n-surface-2)">
              <span style="font-family:var(--n-font-mono);font-size:12px">T4 · TransferState redaction</span>
              <n-badge variant="success" size="sm">Pass</n-badge>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--n-surface-2)">
              <span style="font-family:var(--n-font-mono);font-size:12px">T7 · CSRF same-origin enforcement</span>
              <n-badge variant="success" size="sm">Pass</n-badge>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--n-surface-2)">
              <span style="font-family:var(--n-font-mono);font-size:12px">T9 · JSON Content-Type 415 check</span>
              <n-badge variant="success" size="sm">Pass</n-badge>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--n-surface-2)">
              <span style="font-family:var(--n-font-mono);font-size:12px">T11 · Body byte limit 413 guard</span>
              <n-badge variant="success" size="sm">Pass</n-badge>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:var(--n-surface-2)">
              <span style="font-family:var(--n-font-mono);font-size:12px">T14 · Rate limit 429 & Retry-After</span>
              <n-badge variant="success" size="sm">Pass</n-badge>
            </div>
          </div>
        </n-scroll-area>
      </div>
    `,
  }),
};

export const Horizontal: Story = {
  render: () => ({
    template: `
      <div style="width:min(520px,90vw)">
        <n-scroll-area orientation="horizontal" ariaLabel="Edge PoPs">
          <div style="display:flex;gap:12px;width:max-content;padding-bottom:6px">
            @for (pop of ['iad1 · US East', 'sfo1 · US West', 'fra1 · Frankfurt', 'lhr1 · London', 'hnd1 · Tokyo', 'syd1 · Sydney']; track pop) {
              <div style="min-width:160px;padding:14px;border-radius:12px;border:1px solid var(--n-border-1);background:var(--n-surface-2)">
                <div style="font-size:13px;font-weight:600;color:var(--n-text-1)">{{ pop }}</div>
                <div style="font-size:11.5px;color:var(--n-color-success);margin-top:4px">Edge Cache Active</div>
              </div>
            }
          </div>
        </n-scroll-area>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(520px,90vw)">
        <n-scroll-area
          [orientation]="orientation"
          [height]="height"
          [scrollbarSize]="scrollbarSize"
          [bordered]="bordered"
          [padded]="padded"
        >
          <p style="margin:0 0 12px">Line 1 · Custom styled translucent scrollbar region.</p>
          <p style="margin:0 0 12px">Line 2 · Smooth keyboard scrolling via tabindex="0".</p>
          <p style="margin:0 0 12px">Line 3 · Zero browser globals for deterministic SSR.</p>
          <p style="margin:0 0 12px">Line 4 · Honors prefers-reduced-motion: reduce.</p>
          <p style="margin:0 0 12px">Line 5 · Adapts cleanly to dark and light tokens.</p>
          <p style="margin:0">Line 6 · End of scrollable log.</p>
        </n-scroll-area>
      </div>
    `,
  }),
};
