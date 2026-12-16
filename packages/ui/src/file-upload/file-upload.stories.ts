import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NFileUpload } from './file-upload.component.js';
import type { NFileUploadEntry } from './file-upload.types.js';

const DEMO_QUEUE: NFileUploadEntry[] = [
  {
    id: 'demo-1',
    name: 'vercel-output-manifest.json',
    size: 48200,
    type: 'application/json',
    progress: 100,
    status: 'uploaded',
  },
  {
    id: 'demo-2',
    name: 'canary-security-report.pdf',
    size: 624000,
    type: 'application/pdf',
    progress: 64,
    status: 'uploading',
  },
  {
    id: 'demo-3',
    name: 'hero-neural-architecture.png',
    size: 1420000,
    type: 'image/png',
    progress: 0,
    status: 'pending',
  },
];

const meta: Meta<NFileUpload> = {
  title: 'File/FileUpload',
  component: NFileUpload,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NFileUpload],
    }),
  ],
  args: {
    mode: 'advanced',
    multiple: true,
    accept: '.png,.jpg,.pdf,.json',
    maxFileSize: 5 * 1024 * 1024,
    maxTotalSize: 10 * 1024 * 1024,
    maxFiles: 6,
    deduplicate: true,
    auto: false,
  },
};

export default meta;
type Story = StoryObj<NFileUpload>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      queue: [...DEMO_QUEUE],
    },
    template: `
      <div style="width: 640px; max-width: 100%;">
        <n-file-upload
          [mode]="mode"
          [multiple]="multiple"
          [accept]="accept"
          [maxFileSize]="maxFileSize"
          [maxTotalSize]="maxTotalSize"
          [maxFiles]="maxFiles"
          [deduplicate]="deduplicate"
          [auto]="auto"
          [(files)]="queue"
        />
      </div>
    `,
  }),
};

export const Advanced: Story = {
  render: Playground.render,
};

export const Basic: Story = {
  render: () => ({
    props: { queue: [DEMO_QUEUE[0]] },
    template: `<n-file-upload mode="basic" chooseLabel="Attach artifact" [(files)]="queue" />`,
  }),
};
