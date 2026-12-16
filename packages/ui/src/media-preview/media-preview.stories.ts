import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NMediaPreview } from './media-preview.component.js';

const IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'%3E%3ClinearGradient id='g'%3E%3Cstop stop-color='%234285f4'/%3E%3Cstop offset='1' stop-color='%237b5cf6'/%3E%3C/linearGradient%3E%3Crect width='160' height='90' fill='url(%23g)'/%3E%3C/svg%3E";
const AUDIO =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const meta: Meta<NMediaPreview> = {
  title: 'Media/Media Preview',
  tags: ['!autodocs'],
  component: NMediaPreview,
  decorators: [moduleMetadata({ imports: [NMediaPreview] })],
  args: { kind: 'image', title: 'Frame 0240' },
};

export default meta;
type Story = StoryObj<NMediaPreview>;

export const Image: Story = {
  render: () => ({
    props: { src: IMAGE },
    template: `
      <n-media-preview style="display:block;width:520px;max-width:92vw" kind="image" [src]="src" alt="Blue and violet gradient" title="Frame 0240" description="3840 × 2160 · PNG" />
    `,
  }),
};

export const Audio: Story = {
  render: () => ({
    props: { src: AUDIO },
    template: `
      <n-media-preview style="display:block;width:520px;max-width:92vw" kind="audio" ratio="auto" [src]="src" title="Voice note" description="0:01 · WAV" />
    `,
  }),
};

export const Empty: Story = {
  render: () => ({
    template: `
      <n-media-preview style="display:block;width:520px;max-width:92vw" />
    `,
  }),
};

export const Playground: Story = {};
