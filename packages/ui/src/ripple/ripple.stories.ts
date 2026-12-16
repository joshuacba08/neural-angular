import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NRippleDirective } from './ripple.directive.js';

const meta: Meta<NRippleDirective> = {
  title: 'Misc/Ripple',
  component: NRippleDirective,
  decorators: [moduleMetadata({ imports: [NRippleDirective] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NRippleDirective>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:min(520px,90vw)">
        <button
          type="button"
          nRipple
          style="padding:26px 16px;border:1px solid var(--n-border-2);border-radius:14px;background:var(--n-surface-1);color:var(--n-text-1);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:center"
        >
          Default Ripple
        </button>
        <button
          type="button"
          nRipple
          nRippleColor="rgba(139, 92, 246, 0.36)"
          style="padding:26px 16px;border:1px solid color-mix(in srgb,var(--n-color-primary) 35%,transparent);border-radius:14px;background:color-mix(in srgb,var(--n-color-primary) 10%,var(--n-surface-1));color:var(--n-color-primary-bright);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:center"
        >
          Primary Wave
        </button>
        <button
          type="button"
          nRipple
          nRippleColor="rgba(34, 197, 94, 0.34)"
          style="padding:26px 16px;border:1px solid color-mix(in srgb,var(--n-color-success) 35%,transparent);border-radius:14px;background:color-mix(in srgb,var(--n-color-success) 10%,var(--n-surface-1));color:var(--n-color-success);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:center"
        >
          Success Wave
        </button>
      </div>
    `,
  }),
};
