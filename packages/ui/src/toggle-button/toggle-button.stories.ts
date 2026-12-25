import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NToggleButton } from './toggle-button.component.js';

const meta: Meta<NToggleButton> = {
  title: 'Forms/Toggle Button',
  component: NToggleButton,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NToggleButton],
    }),
  ],
  args: {
    checked: true,
    onLabel: 'AI Guard Active',
    offLabel: 'Enable AI Guard',
    onIcon: 'shield',
    offIcon: 'sparkles',
  },
};

export default meta;
type Story = StoryObj<NToggleButton>;

export const Default: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <n-toggle-button
        [(checked)]="checked"
        [onLabel]="onLabel"
        [offLabel]="offLabel"
        [onIcon]="onIcon"
        [offIcon]="offIcon"
      />
    `,
  }),
};

export const States: Story = {
  render: () => ({
    props: {
      a: true,
      b: false,
    },
    template: `
      <div style="display: flex; align-items: center; gap: 12px;">
        <n-toggle-button [(checked)]="a" onLabel="Streaming On" offLabel="Streaming Off" onIcon="zap" offIcon="zap" />
        <n-toggle-button [(checked)]="b" onLabel="Dark Mode" offLabel="Light Mode" onIcon="moon" offIcon="sun" />
        <n-toggle-button ariaLabel="Add to favorites" onIcon="star" offIcon="star" />
      </div>
    `,
  }),
};
