import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NSelectButton } from './select-button.component.js';

const meta: Meta<NSelectButton> = {
  title: 'Forms/Select Button',
  component: NSelectButton,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NSelectButton],
    }),
  ],
  args: {
    options: ['Prerender', 'SSR', 'Client'],
    value: 'SSR',
    multiple: false,
    ariaLabel: 'Render mode',
  },
};

export default meta;
type Story = StoryObj<NSelectButton>;

export const Default: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <n-select-button
        [options]="options"
        [multiple]="multiple"
        [ariaLabel]="ariaLabel"
        [(value)]="value"
      />
    `,
  }),
};

export const Multiple: Story = {
  render: () => ({
    props: {
      options: ['CSP', 'HSTS', 'Origin Guard', 'Rate Limit'],
      selected: ['CSP', 'HSTS'],
    },
    template: `
      <n-select-button
        [options]="options"
        [multiple]="true"
        ariaLabel="Security headers"
        [(value)]="selected"
      />
    `,
  }),
};
