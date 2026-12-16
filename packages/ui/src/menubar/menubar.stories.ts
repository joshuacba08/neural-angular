import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NButton } from '../button/button.component.js';
import type { NMenuItem } from '../menu/menu.types.js';
import { NMenubar } from './menubar.component.js';

const MENUBAR_ITEMS: NMenuItem[] = [
  { label: 'Overview', icon: 'home', active: true },
  {
    label: 'Deployments',
    icon: 'upload-cloud',
    badge: '3',
    items: [
      { label: 'Promote Canary', icon: 'zap', shortcut: '⌘P' },
      { label: 'Route Policies', icon: 'link', shortcut: '⌘R' },
      { separator: true },
      { label: 'Rollback Release', icon: 'rotate-ccw', danger: true },
    ],
  },
  {
    label: 'Security',
    icon: 'shield',
    items: [
      { label: 'Server Secrets', icon: 'key' },
      { label: 'Canary Verify', icon: 'activity', badge: 'T14' },
    ],
  },
  { label: 'Docs', icon: 'file-text' },
];

const meta: Meta<NMenubar> = {
  title: 'Menu/Menubar',
  component: NMenubar,
  decorators: [
    moduleMetadata({
      imports: [NMenubar, NButton, NBadge],
    }),
  ],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NMenubar>;

export const Basic: Story = {
  render: () => ({
    props: { items: MENUBAR_ITEMS },
    template: `
      <div style="width:min(680px,94vw);min-height:240px">
        <n-menubar [model]="items" [initialOpenIndex]="1">
          <div nMenubarStart style="display:flex;align-items:center;gap:8px;padding-right:6px">
            <strong style="font-size:13.5px">Neural</strong>
            <n-badge variant="primary" size="sm">v22</n-badge>
          </div>
          <div nMenubarEnd>
            <n-button variant="primary" size="sm">Publish</n-button>
          </div>
        </n-menubar>
      </div>
    `,
  }),
};
