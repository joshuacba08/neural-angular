import { Component, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NFileUpload } from './file-upload.component.js';
import type { NFileUploadEntry, NFileUploadMode } from './file-upload.types.js';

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

/** Stands in for an app: pretends to send the files and reports the result. */
@Component({
  selector: 'n-file-upload-demo',
  imports: [NFileUpload],
  template: `
    <n-file-upload
      [mode]="mode()"
      [multiple]="multiple()"
      [accept]="accept()"
      [maxFileSize]="maxFileSize()"
      [maxTotalSize]="maxTotalSize()"
      [maxFiles]="maxFiles()"
      [deduplicate]="deduplicate()"
      [auto]="auto()"
      [disabled]="disabled()"
      [(files)]="files"
      (upload)="send($event)"
    />
  `,
  styles: `
    :host {
      display: block;
      width: 640px;
      max-width: 100%;
    }
  `,
})
class FileUploadDemo {
  readonly mode = input<NFileUploadMode>('advanced');
  readonly multiple = input(true);
  readonly accept = input('');
  readonly maxFileSize = input(0);
  readonly maxTotalSize = input(0);
  readonly maxFiles = input(0);
  readonly deduplicate = input(true);
  readonly auto = input(false);
  readonly disabled = input(false);
  protected readonly files = signal<NFileUploadEntry[]>(DEMO_QUEUE);

  protected send(entries: NFileUploadEntry[]): void {
    for (const { id } of entries) {
      setTimeout(() => this.change(id, { progress: 50 }), 600);
      setTimeout(
        () => this.change(id, { progress: 100, status: 'uploaded' }),
        1200,
      );
    }
  }

  private change(id: string, change: Partial<NFileUploadEntry>): void {
    this.files.update((files) =>
      files.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)),
    );
  }
}

const meta: Meta<NFileUpload> = {
  title: 'File/FileUpload',
  component: NFileUpload,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NFileUpload, FileUploadDemo],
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
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NFileUpload>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-file-upload-demo
        [mode]="mode"
        [multiple]="multiple"
        [accept]="accept"
        [maxFileSize]="maxFileSize"
        [maxTotalSize]="maxTotalSize"
        [maxFiles]="maxFiles"
        [deduplicate]="deduplicate"
        [auto]="auto"
        [disabled]="disabled"
      />
    `,
  }),
};

export const Advanced: Story = {
  render: Playground.render,
  parameters: {
    docs: {
      source: {
        code: `<n-file-upload
  accept=".png,.jpg,.pdf,.json"
  [maxFileSize]="5242880"
  [maxTotalSize]="10485760"
  [maxFiles]="6"
  [(files)]="files"
  (upload)="send($event)"
/>`,
      },
    },
  },
};

export const Basic: Story = {
  render: () => ({
    props: { queue: [DEMO_QUEUE[0]] },
    template: `<n-file-upload mode="basic" chooseLabel="Attach artifact" [(files)]="queue" />`,
  }),
};
