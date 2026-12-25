import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NPromptInput } from './prompt-input.component.js';

const meta: Meta<NPromptInput> = {
  title: 'AI/Prompt Input',
  tags: ['!autodocs'],
  component: NPromptInput,
  decorators: [moduleMetadata({ imports: [NPromptInput, NBadge] })],
  args: { label: 'Prompt', placeholder: 'Ask Neural...' },
};

export default meta;
type Story = StoryObj<NPromptInput>;

export const Basic: Story = {
  render: () => ({
    template: `
      <n-prompt-input style="display:block;width:600px;max-width:92vw" label="Prompt" hint="Press Ctrl+Enter to send." showCounter [maxLength]="400" value="Summarize the last deployment">
        <n-badge nPromptMeta variant="neutral">Claude</n-badge>
      </n-prompt-input>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:16px;width:600px;max-width:92vw">
        <n-prompt-input label="Default" variant="default" />
        <n-prompt-input label="Gradient" variant="gradient" size="md" />
        <n-prompt-input label="Sending" loading value="Generate release notes" />
        <n-prompt-input label="Disabled" disabled />
      </div>
    `,
  }),
};

export const Playground: Story = {};

export const ChatStyle: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:16px;width:600px;max-width:92vw">
        <n-prompt-input label="Message" submitOnEnter clearOnSubmit hint="Press Enter to send and Shift+Enter for a new line." />
        <n-prompt-input label="Waiting for the answer" loading stoppable />
      </div>
    `,
  }),
};
