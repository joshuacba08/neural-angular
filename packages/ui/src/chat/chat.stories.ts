import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import type { NAIMessage } from './chat.types.js';
import { NChat } from './chat.component.js';

const MESSAGES: NAIMessage[] = [
  {
    id: '1',
    role: 'user',
    content: 'Why did the last deployment fail?',
    timestamp: '10:24',
  },
  {
    id: '2',
    role: 'assistant',
    content: 'The build ran out of memory while prerendering 1,200 routes.',
    timestamp: '10:24',
  },
  {
    id: '3',
    role: 'user',
    content: 'How can I fix it?',
    timestamp: '10:25',
  },
];

const meta: Meta<NChat> = {
  title: 'AI/Chat',
  tags: ['!autodocs'],
  component: NChat,
  decorators: [moduleMetadata({ imports: [NChat] })],
  args: { messages: MESSAGES },
};

export default meta;
type Story = StoryObj<NChat>;

export const Conversation: Story = {
  render: () => ({
    props: { messages: MESSAGES },
    template: `
      <n-chat style="display:block;width:560px;max-width:92vw" [messages]="messages" />
    `,
  }),
};

export const Compact: Story = {
  render: () => ({
    props: { messages: MESSAGES },
    template: `
      <n-chat style="display:block;width:480px;max-width:92vw" compact surface="inline" [showAvatars]="false" [messages]="messages" />
    `,
  }),
};

export const Loading: Story = {
  render: () => ({
    props: { messages: MESSAGES.slice(0, 1) },
    template: `
      <n-chat style="display:block;width:560px;max-width:92vw" loading [messages]="messages" />
    `,
  }),
};

export const Empty: Story = {
  render: () => ({
    template: `
      <n-chat style="display:block;width:560px;max-width:92vw" emptyTitle="No messages yet" emptyDescription="Ask about your deployments." />
    `,
  }),
};

export const Playground: Story = {};

export const Scrolling: Story = {
  render: () => ({
    props: { messages: [...MESSAGES, ...MESSAGES, ...MESSAGES].map((message, index) => ({ ...message, id: String(index) })) },
    template: `
      <n-chat style="display:block;width:560px;max-width:92vw" maxHeight="280px" ariaLabel="Support" [messages]="messages" />
    `,
  }),
};
