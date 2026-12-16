import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NScrollTop } from './scroll-top.component.js';

const meta: Meta<NScrollTop> = {
  title: 'Misc/ScrollTop',
  component: NScrollTop,
  decorators: [moduleMetadata({ imports: [NScrollTop] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NScrollTop>;

export const ParentContainer: Story = {
  render: () => ({
    template: `
      <div
        style="width:min(460px,90vw);height:240px;overflow-y:auto;padding:18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);position:relative;color:var(--n-text-2);font-size:13px;line-height:1.65"
      >
        <strong style="display:block;color:var(--n-text-1);margin-bottom:8px;font-size:14px">
          Release Telemetry Log
        </strong>
        <p style="margin:0 0 12px">
          Scroll inside this container to trigger the floating back-to-top button or click it immediately to jump back to row 01.
        </p>
        <p style="margin:0 0 12px">
          01 · Hydrated 14 standalone islands in 18 ms with zero client-side mismatch warnings across strict CSP mode.
        </p>
        <p style="margin:0 0 12px">
          02 · Edge cache tags invalidated for /components/* and revalidated asynchronously at the nearest regional PoP.
        </p>
        <p style="margin:0 0 12px">
          03 · Design tokens synchronized across dark and light schemes with prefers-reduced-motion compliance verified.
        </p>
        <p style="margin:0 0 12px">
          04 · Telemetry trace archived with deterministic latency percentiles under P95 target budget.
        </p>
        <n-scroll-top target="parent" [threshold]="40" [alwaysVisible]="true" />
      </div>
    `,
  }),
};

export const ScrollThreshold: Story = {
  render: () => ({
    template: `
      <div
        style="width:min(460px,90vw);height:220px;overflow-y:auto;padding:18px;border:1px solid var(--n-border-1);border-radius:16px;background:var(--n-surface-1);color:var(--n-text-2);font-size:13px;line-height:1.7"
      >
        <p style="margin:0 0 14px">Scroll down past 80px to reveal the parent-scoped ScrollTop button.</p>
        <p style="margin:0 0 14px">Segment A · Core design primitives initialized with token cascade.</p>
        <p style="margin:0 0 14px">Segment B · Streaming responses buffered at edge middleware layer.</p>
        <p style="margin:0 0 14px">Segment C · Security headers applied with nonce-protected script policy.</p>
        <p style="margin:0 0 14px">Segment D · Background prefetch warm-up completed across 6 routes.</p>
        <p style="margin:0 0 14px">Segment E · End of log stream.</p>
        <n-scroll-top target="parent" [threshold]="80" />
      </div>
    `,
  }),
};
