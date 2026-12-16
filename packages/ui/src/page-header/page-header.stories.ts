import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NPageHeader } from './page-header.component.js';

const meta: Meta<NPageHeader> = {
  title: 'App Patterns/Page Header',
  tags: ['!autodocs'],
  component: NPageHeader,
  decorators: [moduleMetadata({ imports: [NPageHeader, NButton] })],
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
