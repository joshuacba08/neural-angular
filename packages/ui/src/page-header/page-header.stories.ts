import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBreadcrumb } from '../breadcrumb/breadcrumb.component.js';
import { NButton } from '../button/button.component.js';
import { NPageHeader } from './page-header.component.js';

const meta: Meta<NPageHeader> = {
  title: 'App Patterns/Page Header',
  tags: ['!autodocs'],
  component: NPageHeader,
  decorators: [moduleMetadata({ imports: [NPageHeader, NBreadcrumb, NButton] })],
  args: {
    eyebrow: 'Workspace',
    title: 'Deployments',
    description: 'Review builds, promote previews, and roll back releases.',
    icon: 'zap',
  },
};

export default meta;
type Story = StoryObj<NPageHeader>;

export const Playground: Story = {};

export const WithActions: Story = {
  render: () => ({
    template: `
      <n-page-header style="display:block;width:760px;max-width:92vw" eyebrow="Workspace" title="Deployments" description="Review builds, promote previews, and roll back releases." icon="zap">
        <n-button pageHeaderAction variant="secondary" size="sm">View logs</n-button>
        <n-button pageHeaderAction size="sm">New deployment</n-button>
      </n-page-header>
    `,
  }),
};

export const WithBreadcrumb: Story = {
  render: () => ({
    props: {
      items: [
        { label: 'Projects', url: '#projects' },
        { label: 'Oroya', url: '#oroya' },
        { label: 'Settings' },
      ],
    },
    template: `
      <n-page-header style="display:block;width:720px;max-width:92vw" title="Settings" description="Name, region and members of the project.">
        <n-breadcrumb pageHeaderBreadcrumb [items]="items" />
      </n-page-header>
    `,
  }),
};
