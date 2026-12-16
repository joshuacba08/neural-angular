import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NStreamingText } from './streaming-text.component.js';

const TEXT =
  'The build finished in 42 seconds. Two routes changed their cache policy.';

const meta: Meta<NStreamingText> = {
  title: 'AI/Streaming Text',
  tags: ['!autodocs'],
  component: NStreamingText,
  decorators: [moduleMetadata({ imports: [NStreamingText] })],
  args: { text: TEXT, state: 'streaming' },
};

export default meta;
type Story = StoryObj<NStreamingText>;

export const Playground: Story = {};

export const States: Story = {
  render: () => ({
    props: { text: TEXT },
    template: `
      <div style="display:grid;gap:14px;width:520px;max-width:92vw">
        <n-streaming-text [text]="text" state="streaming" />
        <n-streaming-text [text]="text" state="complete" />
        <n-streaming-text text="The connection was lost." state="error" />
        <n-streaming-text text="pnpm nx run-many -t build" state="complete" surface="inline" mono />
      </div>
    `,
  }),
};
