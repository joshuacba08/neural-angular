import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NPageHeader } from '../page-header/page-header.component.js';
import { NShell } from './shell.component.js';
import {
  NSidebar,
  NSidebarItem,
  NSidebarSection,
} from '../sidebar/sidebar.component.js';

const meta: Meta<NShell> = {
  title: 'App Patterns/Shell',
  tags: ['!autodocs'],
  component: NShell,
  decorators: [moduleMetadata({ imports: [NShell, NPageHeader, NSidebar, NSidebarItem, NSidebarSection] })],
  args: { variant: 'default', sidebarMode: 'inline' },
};

export default meta;
type Story = StoryObj<NShell>;

export const ContentOnly: Story = {
  render: () => ({
    template: `
      <n-shell style="display:block;width:820px;max-width:92vw" sidebarMode="none" contentMaxWidth="720px">
        <n-page-header eyebrow="Workspace" title="Overview" description="A shell without a sidebar centers its content." />
      </n-shell>
    `,
  }),
};

export const WithSidebar: Story = {
  render: () => ({
    template: `
      <n-shell skipLink style="display:block;width:920px;max-width:92vw">
        <n-sidebar size="sm">
          <n-sidebar-section label="Workspace">
            <n-sidebar-item icon="home" label="Overview" [active]="true" />
            <n-sidebar-item icon="settings" label="Settings" />
          </n-sidebar-section>
        </n-sidebar>
        <div nShellContent>
          <n-page-header eyebrow="Workspace" title="Overview" />
        </div>
      </n-shell>
    `,
  }),
};
