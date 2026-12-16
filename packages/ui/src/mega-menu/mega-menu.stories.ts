import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NMegaMenu } from './mega-menu.component.js';
import type { NMegaMenuItem } from './mega-menu.types.js';

const MEGA_ITEMS: NMegaMenuItem[] = [
  {
    label: 'Platform',
    icon: 'cpu',
    columns: [
      {
        label: 'SSR Core',
        items: [
          { label: 'Hybrid Routing', icon: 'link' },
          { label: 'Multi-Domain i18n', icon: 'sparkles', badge: 'v0.3' },
          { label: 'Transfer Cache', icon: 'box' },
        ],
      },
      {
        label: 'Security',
        items: [
          { label: 'Server Secrets', icon: 'key' },
          { label: 'Hardened APIs', icon: 'shield' },
          { label: 'Canary Verify CLI', icon: 'activity', badge: 'T14' },
        ],
      },
    ],
  },
  {
    label: 'UI Suite',
    icon: 'component',
    columns: [
      {
        label: 'Overlays & Menus',
        items: [
          { label: 'Dialog & Drawer', icon: 'box' },
          { label: 'ConfirmDialog', icon: 'alert-circle' },
          { label: 'MegaMenu & Dock', icon: 'command' },
        ],
      },
      {
        label: 'Messages & Forms',
        items: [
          { label: 'Message & Toast', icon: 'bell' },
          { label: 'Reactive Forms (27)', icon: 'check' },
        ],
      },
    ],
  },
  { label: 'Vercel', icon: 'zap' },
];

const meta: Meta<NMegaMenu> = {
  title: 'Menu/Mega Menu',
  component: NMegaMenu,
  decorators: [
    moduleMetadata({
      imports: [NMegaMenu, NButton],
    }),
  ],
  tags: ['!autodocs'],
  args: {
    model: MEGA_ITEMS,
    orientation: 'horizontal',
  },
};

export default meta;
type Story = StoryObj<NMegaMenu>;

export const Basic: Story = {
  render: () => ({
    props: { items: MEGA_ITEMS },
    template: `
      <div style="width:min(660px,94vw);min-height:260px">
        <n-mega-menu [model]="items" [initialOpenIndex]="0">
          <strong nMegaMenuStart style="font-size:13px;padding:0 6px">Neural</strong>
          <n-button nMegaMenuEnd variant="primary" size="sm">Deploy</n-button>
        </n-mega-menu>
      </div>
    `,
  }),
};

export const Vertical: Story = {
  render: () => ({
    props: { items: MEGA_ITEMS },
    template: `
      <div style="width:min(680px,94vw);min-height:240px">
        <n-mega-menu [model]="items" orientation="vertical" [initialOpenIndex]="0" />
      </div>
    `,
  }),
};
