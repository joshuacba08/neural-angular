import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NVoiceOrb } from './voice-orb.component.js';

const meta: Meta<NVoiceOrb> = {
  title: 'AI/Voice Orb',
  tags: ['!autodocs'],
  component: NVoiceOrb,
  decorators: [moduleMetadata({ imports: [NVoiceOrb] })],
  args: { state: 'listening', label: 'Listening' },
};

export default meta;
type Story = StoryObj<NVoiceOrb>;

export const Playground: Story = {};

export const States: Story = {
  render: () => ({
    props: {
      states: ['idle', 'listening', 'thinking', 'speaking', 'error', 'muted'],
    },
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,170px);gap:28px;justify-items:center">
        @for (state of states; track state) {
          <n-voice-orb [state]="state" [label]="state" />
        }
      </div>
    `,
  }),
};

export const Interactive: Story = {
  render: () => ({
    template: `
      <n-voice-orb interactive state="idle" label="Start listening" size="lg" />
    `,
  }),
};
