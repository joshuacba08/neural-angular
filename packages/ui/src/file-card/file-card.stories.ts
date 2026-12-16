import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NFileCard } from './file-card.component.js';

const meta: Meta<NFileCard> = {
  title: 'Media/File Card',
  tags: ['!autodocs'],
  component: NFileCard,
  decorators: [moduleMetadata({ imports: [NFileCard] })],
  args: { name: 'interview.mp4', size: 48_500_000, type: 'video/mp4' },
};

export default meta;
type Story = StoryObj<NFileCard>;

export const States: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;width:440px;max-width:92vw">
        <n-file-card name="interview.mp4" type="video/mp4" [size]="48500000" status="uploading" [progress]="62" removable />
        <n-file-card name="transcript.pdf" type="application/pdf" [size]="820000" status="success" downloadable previewable removable />
        <n-file-card name="raw-footage.mov" type="video/quicktime" [size]="920000000" status="error" error="The file is larger than 500 MB." removable />
      </div>
    `,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;width:440px;max-width:92vw">
        <n-file-card variant="compact" name="notes.txt" type="text/plain" [size]="2400" />
        <n-file-card variant="default" name="cover.png" type="image/png" [size]="640000" />
        <n-file-card variant="detailed" name="dataset.csv" type="text/csv" [size]="12400000" downloadable />
      </div>
    `,
  }),
};

export const Playground: Story = {};
