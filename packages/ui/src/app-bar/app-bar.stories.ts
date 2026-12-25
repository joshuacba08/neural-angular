import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NAppBar } from './app-bar.component.js';

const meta: Meta<NAppBar> = {
  title: 'Menu/App Bar',
  component: NAppBar,
  decorators: [moduleMetadata({ imports: [NAppBar, NButton, NIcon] })],
  tags: ['!autodocs'],
  argTypes: {
    title: { control: 'text', table: { category: 'Inputs' } },
    subtitle: { control: 'text', table: { category: 'Inputs' } },
    headingLevel: { control: 'number', table: { category: 'Inputs' } },
    align: {
      control: 'select',
      options: ['start', 'center'],
      table: { category: 'Inputs' },
    },
    showBack: { control: 'boolean', table: { category: 'Inputs' } },
    backLabel: { control: 'text', table: { category: 'Inputs' } },
    bordered: { control: 'boolean', table: { category: 'Inputs' } },
    sticky: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    title: 'Route details',
    subtitle: '',
    headingLevel: 1,
    align: 'start',
    showBack: true,
    bordered: true,
    sticky: false,
  },
};

export default meta;
type Story = StoryObj<NAppBar>;

const phone =
  'width:min(390px,92vw);border:1px solid var(--n-border-2);border-radius:24px;overflow:hidden;background:var(--n-bg-canvas)';

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="${phone}">
        <n-app-bar title="Deployments" showBack>
          <div nAppBarEnd>
            <n-button variant="ghost" iconOnly ariaLabel="Search"><n-icon name="search" /></n-button>
            <n-button variant="ghost" iconOnly ariaLabel="More"><n-icon name="more-horizontal" /></n-button>
          </div>
        </n-app-bar>
      </div>
    `,
  }),
};

export const Centered: Story = {
  render: () => ({
    template: `
      <div style="${phone}">
        <n-app-bar title="Settings" align="center">
          <div nAppBarStart>
            <n-button variant="ghost" size="sm">Cancel</n-button>
          </div>
          <div nAppBarEnd>
            <n-button size="sm">Save</n-button>
          </div>
        </n-app-bar>
      </div>
    `,
  }),
};

export const Subtitle: Story = {
  render: () => ({
    template: `
      <div style="${phone}">
        <n-app-bar title="Release pipeline" subtitle="Updated 2 minutes ago" showBack>
          <div nAppBarEnd>
            <n-button variant="ghost" iconOnly ariaLabel="More"><n-icon name="more-horizontal" /></n-button>
          </div>
        </n-app-bar>
      </div>
    `,
  }),
};

export const Sticky: Story = {
  render: () => ({
    template: `
      <div style="${phone};height:320px;overflow:auto" tabindex="0" role="region" aria-label="Activity screen">
        <n-app-bar title="Activity" sticky />
        <div style="display:grid;gap:10px;padding:16px">
          @for (item of items; track item) {
            <div style="padding:14px;border:1px solid var(--n-border-1);border-radius:12px;background:var(--n-surface-1);color:var(--n-text-1)">{{ item }}</div>
          }
        </div>
      </div>
    `,
    props: {
      items: Array.from(
        { length: 10 },
        (_, index) => `Deployment ${index + 1}`,
      ),
    },
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="${phone}">
        <n-app-bar
          [title]="title"
          [subtitle]="subtitle"
          [headingLevel]="headingLevel"
          [align]="align"
          [showBack]="showBack"
          [bordered]="bordered"
          [sticky]="sticky"
        >
          <div nAppBarEnd>
            <n-button variant="ghost" iconOnly ariaLabel="Search"><n-icon name="search" /></n-button>
          </div>
        </n-app-bar>
      </div>
    `,
  }),
};
