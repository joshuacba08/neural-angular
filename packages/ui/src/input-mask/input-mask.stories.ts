import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NInputMaskDirective } from './input-mask.directive.js';

const meta: Meta<NInputMaskDirective> = {
  title: 'Forms/InputMask',
  component: NInputMaskDirective,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [FormsModule, NInputMaskDirective],
    }),
  ],
};

export default meta;
type Story = StoryObj<NInputMaskDirective>;

export const Playground: Story = {
  render: () => ({
    props: {
      phone: '(415) 555-0199',
      serial: 'NA-4821-XK92',
      date: '2026-12-16',
    },
    template: `
      <div style="display: grid; gap: 14px; width: 320px;">
        <label style="display: grid; gap: 6px; font-size: 13px; color: var(--n-text-2);">
          <span>Phone — <code>(999) 999-9999</code></span>
          <input
            type="text"
            nInputMask="(999) 999-9999"
            [(ngModel)]="phone"
            placeholder="(999) 999-9999"
            style="height: 44px; padding: 0 14px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono);"
          />
        </label>

        <label style="display: grid; gap: 6px; font-size: 13px; color: var(--n-text-2);">
          <span>License Key — <code>aa-9999-****</code></span>
          <input
            type="text"
            nInputMask="aa-9999-****"
            [(ngModel)]="serial"
            placeholder="AA-9999-****"
            style="height: 44px; padding: 0 14px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono);"
          />
        </label>

        <label style="display: grid; gap: 6px; font-size: 13px; color: var(--n-text-2);">
          <span>ISO Date — <code>9999-99-99</code></span>
          <input
            type="text"
            nInputMask="9999-99-99"
            [(ngModel)]="date"
            placeholder="YYYY-MM-DD"
            style="height: 44px; padding: 0 14px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono);"
          />
        </label>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
