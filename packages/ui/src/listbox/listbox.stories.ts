import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NListbox } from './listbox.component.js';

const RUNTIMES = [
  'Vercel Edge (V8)',
  'Node.js 22 LTS (SSR)',
  'Cloudflare Workers',
  'Docker Container (Standalone)',
  'Static Prerender (SSG)',
];

const meta: Meta<NListbox> = {
  title: 'Forms/Listbox',
  component: NListbox,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NListbox],
    }),
  ],
  args: {
    label: 'Target Runtimes',
    options: RUNTIMES,
    multiple: true,
  },
};

export default meta;
type Story = StoryObj<NListbox>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      selected: ['Vercel Edge (V8)', 'Node.js 22 LTS (SSR)'],
    },
    template: `
      <div style="width: 320px;">
        <n-listbox
          [label]="label"
          [options]="options"
          [multiple]="multiple"
          [(value)]="selected"
        />
      </div>
    `,
  }),
};

export const SingleAndMultiple: Story = {
  render: () => ({
    props: {
      options: RUNTIMES,
      single: 'Vercel Edge (V8)',
      multi: ['Vercel Edge (V8)', 'Node.js 22 LTS (SSR)'],
    },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; width: min(500px, calc(100vw - 48px));">
        <n-listbox label="Single Select" [options]="options" [multiple]="false" required [(value)]="single" />
        <n-listbox label="Multi Select" [options]="options" [multiple]="true" [(value)]="multi" />
      </div>
    `,
  }),
};
