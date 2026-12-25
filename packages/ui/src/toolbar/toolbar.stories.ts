import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NToolbar } from './toolbar.component.js';

const meta: Meta<NToolbar> = {
  title: 'Panel/Toolbar',
  component: NToolbar,
  decorators: [
    moduleMetadata({
      imports: [NToolbar, NButton, NBadge, NIcon],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    density: { control: 'select', options: ['comfortable', 'compact'], table: { category: 'Inputs' } },
    bordered: { control: 'boolean', table: { category: 'Inputs' } },
    sticky: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    density: 'comfortable',
    bordered: true,
    sticky: false,
  },
};

export default meta;
type Story = StoryObj<NToolbar>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="width:min(680px,94vw);border:1px solid var(--n-border-1);border-radius:14px;overflow:hidden">
        <n-toolbar>
          <div nToolbarStart style="display:flex;align-items:center;gap:8px">
            <n-button variant="secondary" size="sm">
              <n-icon name="plus" size="xs" />
              <span>New Route</span>
            </n-button>
            <n-button variant="ghost" size="sm">
              <n-icon name="upload" size="xs" />
              <span>Import</span>
            </n-button>
          </div>

          <div nToolbarCenter style="display:flex;align-items:center;gap:8px">
            <span style="font-size:13px;font-weight:600;color:var(--n-text-1)">neural-prod-edge</span>
            <n-badge variant="success" size="sm">v0.3.0</n-badge>
          </div>

          <div nToolbarEnd style="display:flex;align-items:center;gap:8px">
            <n-button variant="secondary" size="sm" [iconOnly]="true" ariaLabel="Settings">
              <n-icon name="settings" size="xs" />
            </n-button>
            <n-button variant="primary" size="sm">Deploy</n-button>
          </div>
        </n-toolbar>
      </div>
    `,
  }),
};

export const Compact: Story = {
  render: () => ({
    template: `
      <div style="width:min(640px,94vw);border:1px solid var(--n-border-1);border-radius:14px;overflow:hidden">
        <n-toolbar density="compact">
          <div nToolbarStart style="display:flex;align-items:center;gap:8px">
            <n-icon name="code" size="sm" style="color:var(--n-color-primary-bright)" />
            <span style="font-size:12.5px;font-weight:600">server-routes.ts</span>
          </div>
          <div nToolbarEnd style="display:flex;gap:8px">
            <n-button variant="secondary" size="sm">Format</n-button>
            <n-button variant="primary" size="sm">Verify</n-button>
          </div>
        </n-toolbar>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(640px,94vw);border:1px solid var(--n-border-1);border-radius:14px;overflow:hidden">
        <n-toolbar [density]="density" [bordered]="bordered" [sticky]="sticky">
          <div nToolbarStart><n-button variant="secondary" size="sm">Back</n-button></div>
          <div nToolbarCenter><strong style="font-size:13px">Workspace Toolbar</strong></div>
          <div nToolbarEnd><n-button variant="primary" size="sm">Save</n-button></div>
        </n-toolbar>
      </div>
    `,
  }),
};

export const Sticky: Story = {
  render: () => ({
    template: `
      <div tabindex="0" aria-label="Document" role="region" style="width:min(560px,94vw);height:220px;overflow:auto;border:1px solid var(--n-border-1);border-radius:14px">
        <n-toolbar sticky ariaLabel="Document actions">
          <strong nToolbarStart style="font-size:13px">Release notes</strong>
          <div nToolbarEnd><n-button size="sm">Save</n-button></div>
        </n-toolbar>
        <p style="height:480px;margin:0;padding:16px;color:var(--n-text-2)">Scroll to see the bar stay at the top.</p>
      </div>
    `,
  }),
};
