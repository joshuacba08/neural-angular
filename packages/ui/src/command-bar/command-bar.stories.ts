import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NCommandBar } from './command-bar.component.js';

const meta: Meta<NCommandBar> = {
  title: 'App Patterns/Command Bar',
  tags: ['!autodocs'],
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

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-command-bar style="display:block;width:520px;max-width:92vw" [density]="density" [align]="align">
        <span style="font-size:13px;color:var(--n-text-1)">3 selected</span>
        <button type="button">Archive</button>
      </n-command-bar>
    `,
  }),
};
