import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NCommandBar } from './command-bar.component.js';

const meta: Meta<NCommandBar> = {
  title: 'App Patterns/Command Bar',
  component: NCommandBar,
  decorators: [moduleMetadata({ imports: [NCommandBar, NButton] })],
  args: { density: 'comfortable', align: 'start' },
};

export default meta;
type Story = StoryObj<NCommandBar>;

export const Basic: Story = {
  render: () => ({
    template: `
      <n-command-bar style="display:block;width:520px;max-width:92vw">
        <n-button size="sm">Run</n-button>
        <n-button size="sm" variant="secondary">Duplicate</n-button>
        <n-button size="sm" variant="ghost">Archive</n-button>
      </n-command-bar>
    `,
  }),
};

export const Compact: Story = {
  render: () => ({
    template: `
      <n-command-bar density="compact" align="between" style="display:block;width:520px;max-width:92vw">
        <n-button size="sm">Run</n-button>
        <n-button size="sm" variant="secondary">Duplicate</n-button>
        <n-button size="sm" variant="ghost">Archive</n-button>
      </n-command-bar>
    `,
  }),
};
