import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NSwitch } from './switch.component.js';

const meta: Meta<NSwitch> = {
  title: 'Forms/Switch',
  component: NSwitch,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NSwitch],
    }),
  ],
  args: {
    checked: true,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NSwitch>;

export const Default: Story = {
  render: (args) => ({
    props: {
      ...args,
      state: args.checked,
      onToggle(val: boolean) {
        (this as { state: boolean }).state = val;
      },
    },
    template: `
      <div style="display: flex; align-items: center; gap: 14px;">
        <n-switch ariaLabel="Edge SWR caching" [checked]="state" [disabled]="disabled" (checkedChange)="onToggle($event)" />
        <span style="font-size: 13px; color: var(--n-text-2);">
          Edge SWR Caching: <strong style="color: var(--n-text-1);">{{ state ? 'Enabled' : 'Off' }}</strong>
        </span>
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div style="display: flex; align-items: center; gap: 22px;">
        <n-switch ariaLabel="Off" [checked]="false" />
        <n-switch ariaLabel="On" [checked]="true" />
        <n-switch ariaLabel="On and disabled" [checked]="true" [disabled]="true" />
      </div>
    `,
  }),
};
