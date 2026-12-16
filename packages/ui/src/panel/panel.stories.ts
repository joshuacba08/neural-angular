import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NButton } from '../button/button.component.js';
import { NPanel } from './panel.component.js';

const meta: Meta<NPanel> = {
  title: 'Panel/Panel',
  component: NPanel,
  decorators: [
    moduleMetadata({
      imports: [NPanel, NButton, NBadge],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    header: { control: 'text', table: { category: 'Inputs' } },
    subheader: { control: 'text', table: { category: 'Inputs' } },
    icon: { control: 'text', table: { category: 'Inputs' } },
    variant: { control: 'select', options: ['default', 'outlined', 'elevated'], table: { category: 'Inputs' } },
    toggleable: { control: 'boolean', table: { category: 'Inputs' } },
    collapsed: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    header: 'Vercel Edge Manifest',
    subheader: 'Build Output API v3 · Node.js 22',
    icon: 'cpu',
    variant: 'elevated',
    toggleable: true,
    collapsed: false,
  },
};

export default meta;
type Story = StoryObj<NPanel>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="width:min(540px,90vw)">
        <n-panel
          header="Edge Route Configuration"
          subheader="Localized CDN cache headers and stale-while-revalidate rules"
          icon="settings"
          variant="elevated"
          [toggleable]="true"
        >
          <n-badge nPanelIcons variant="success" size="sm">Active</n-badge>

          <p style="margin:0">
            Routes matched by <code>/products/:slug</code> emit <code>Vary: Accept-Language, Host</code>
            and revalidate in the background every 300 seconds across all edge PoPs.
          </p>

          <div nPanelFooter style="display:flex;justify-content:space-between;align-items:center;width:100%">
            <span>Last verified 2m ago</span>
            <n-button variant="primary" size="sm">Sync manifest</n-button>
          </div>
        </n-panel>
      </div>
    `,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="width:min(540px,90vw);display:grid;gap:14px">
        <n-panel header="Default Surface" variant="default" [toggleable]="true">
          Standard panel container on <code>--n-surface-1</code>.
        </n-panel>
        <n-panel header="Outlined Surface" variant="outlined" [toggleable]="true">
          Transparent fill with stronger hairline border for nested sections.
        </n-panel>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(540px,90vw)">
        <n-panel
          [header]="header"
          [subheader]="subheader"
          [icon]="icon"
          [variant]="variant"
          [toggleable]="toggleable"
          [(collapsed)]="collapsed"
        >
          Project forms, inspectors, or telemetry summaries inside <code>&lt;n-panel&gt;</code>.
        </n-panel>
      </div>
    `,
  }),
};
