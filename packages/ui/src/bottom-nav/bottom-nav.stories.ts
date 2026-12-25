import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBottomNav, NBottomNavItem } from './bottom-nav.component.js';

const meta: Meta<NBottomNav> = {
  title: 'Menu/Bottom Nav',
  component: NBottomNav,
  decorators: [moduleMetadata({ imports: [NBottomNav, NBottomNavItem] })],
  tags: ['!autodocs'],
  argTypes: {
    fixed: { control: 'boolean', table: { category: 'Inputs' } },
    bordered: { control: 'boolean', table: { category: 'Inputs' } },
    ariaLabel: { control: 'text', table: { category: 'Inputs' } },
  },
  args: {
    fixed: false,
    bordered: true,
    ariaLabel: 'Main navigation',
  },
};

export default meta;
type Story = StoryObj<NBottomNav>;

const phone =
  'width:min(390px,92vw);border:1px solid var(--n-border-2);border-radius:24px;overflow:hidden;background:var(--n-bg-canvas)';

export const Basic: Story = {
  render: () => ({
    props: {
      current: 'home',
      tabs: [
        { id: 'home', label: 'Home', icon: 'home' },
        { id: 'search', label: 'Search', icon: 'search' },
        { id: 'chat', label: 'Chat', icon: 'message-square', badge: 3, badgeLabel: '3 unread messages' },
        { id: 'profile', label: 'Profile', icon: 'user' },
      ],
    },
    template: `
      <div style="${phone}">
        <div style="display:grid;place-items:center;height:220px;color:var(--n-text-2)">Screen: {{ current }}</div>
        <n-bottom-nav>
          @for (tab of tabs; track tab.id) {
            <n-bottom-nav-item
              [icon]="tab.icon"
              [label]="tab.label"
              [badge]="tab.badge"
              [badgeLabel]="tab.badgeLabel ?? ''"
              [active]="current === tab.id"
              (itemClick)="current = tab.id"
            />
          }
        </n-bottom-nav>
      </div>
    `,
  }),
};

export const Badges: Story = {
  render: () => ({
    template: `
      <div style="${phone}">
        <n-bottom-nav ariaLabel="Inbox sections">
          <n-bottom-nav-item icon="message-square" label="Chat" [badge]="128" [badgeMax]="99" badgeLabel="128 unread messages" active />
          <n-bottom-nav-item icon="bell" label="Alerts" [badge]="true" badgeLabel="New alerts" />
          <n-bottom-nav-item icon="user" label="Profile" />
        </n-bottom-nav>
      </div>
    `,
  }),
};

export const Links: Story = {
  render: () => ({
    template: `
      <div style="${phone}">
        <n-bottom-nav ariaLabel="Documentation">
          <n-bottom-nav-item icon="file-text" label="Guides" href="#guides" active />
          <n-bottom-nav-item icon="code" label="API" href="#api" badge="New" />
          <n-bottom-nav-item icon="settings" label="Settings" disabled />
        </n-bottom-nav>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="${phone}">
        <n-bottom-nav [fixed]="fixed" [bordered]="bordered" [ariaLabel]="ariaLabel">
          <n-bottom-nav-item icon="home" label="Home" active />
          <n-bottom-nav-item icon="bell" label="Alerts" [badge]="12" />
          <n-bottom-nav-item icon="user" label="Profile" />
        </n-bottom-nav>
      </div>
    `,
  }),
};
