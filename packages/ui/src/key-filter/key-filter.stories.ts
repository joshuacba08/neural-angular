import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NKeyFilterDirective } from './key-filter.directive.js';

const meta: Meta<NKeyFilterDirective> = {
  title: 'Forms/KeyFilter',
  component: NKeyFilterDirective,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NKeyFilterDirective],
    }),
  ],
};

export default meta;
type Story = StoryObj<NKeyFilterDirective>;

export const Playground: Story = {
  render: () => ({
    props: {
      lastBlocked: 'None',
      onBlocked(ch: string) {
        (this as { lastBlocked: string }).lastBlocked = JSON.stringify(ch);
      },
    },
    template: `
      <div style="display: grid; gap: 14px; width: 340px;">
        <label style="display: grid; gap: 6px; font-size: 13px; color: var(--n-text-2);">
          <span>Positive Integers (<code>pint</code>)</span>
          <input
            type="text"
            nKeyFilter="pint"
            value="4096"
            placeholder="Digits only"
            (blockedKey)="onBlocked($event)"
            style="height: 42px; padding: 0 12px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono);"
          />
        </label>

        <label style="display: grid; gap: 6px; font-size: 13px; color: var(--n-text-2);">
          <span>Hexadecimal (<code>hex</code>)</span>
          <input
            type="text"
            nKeyFilter="hex"
            value="7B5CF6"
            placeholder="0-9, A-F"
            (blockedKey)="onBlocked($event)"
            style="height: 42px; padding: 0 12px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono);"
          />
        </label>

        <label style="display: grid; gap: 6px; font-size: 13px; color: var(--n-text-2);">
          <span>Alphanumeric Slug (<code>alphanum</code>)</span>
          <input
            type="text"
            nKeyFilter="alphanum"
            value="neural_edge_01"
            placeholder="Letters, digits, _"
            (blockedKey)="onBlocked($event)"
            style="height: 42px; padding: 0 12px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono);"
          />
        </label>

        <div style="font-size: 12px; color: var(--n-text-3);">
          Last blocked key/paste: <code style="color: var(--n-color-primary-bright);">{{ lastBlocked }}</code>
        </div>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
