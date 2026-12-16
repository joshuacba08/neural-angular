import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import type { NMenuItem } from '../menu/menu.types.js';
import { NTieredMenu } from './tiered-menu.component.js';

const TIERED_ITEMS: NMenuItem[] = [
  {
    label: 'Deployments',
    icon: 'upload-cloud',
    items: [
      {
        label: 'Edge Regions',
        icon: 'zap',
        items: [
          { label: 'US East (iad1)', icon: 'activity' },
          { label: 'EU Central (fra1)', icon: 'activity' },
          { label: 'Asia Pacific (hnd1)', icon: 'activity' },
        ],
      },
      { label: 'Canary Rollout', icon: 'sparkles', badge: '15%' },
    ],
  },
  {
    label: 'Security Policies',
    icon: 'shield',
    items: [
      { label: 'CSP Nonce Rules', icon: 'code' },
      { label: 'Rate Limit Store', icon: 'hard-drive' },
    ],
  },
  { separator: true },
  { label: 'Purge All Tags', icon: 'trash-2', danger: true },
];

@Component({
  selector: 'n-tiered-menu-popup-demo',
  standalone: true,
  imports: [NButton, NTieredMenu],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px;min-height:160px;justify-content:center">
      <n-button variant="primary" size="sm" (click)="tm.toggle($event)">
        Open Tiered Popup
      </n-button>
      <span style="font-size:12px;color:var(--n-text-2)">{{ selected() }}</span>
      <n-tiered-menu #tm [popup]="true" [model]="items" (itemSelect)="selected.set('Selected: ' + $event.label)" />
    </div>
  `,
})
class TieredMenuPopupDemo {
  readonly items = TIERED_ITEMS;
  readonly selected = signal('Click to open recursive tiered popup');
}

const meta: Meta<NTieredMenu> = {
  title: 'Menu/Tiered Menu',
  component: NTieredMenu,
  decorators: [
    moduleMetadata({
      imports: [NTieredMenu, NButton, TieredMenuPopupDemo],
    }),
  ],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NTieredMenu>;

export const Basic: Story = {
  render: () => ({
    props: { items: TIERED_ITEMS },
    template: `
      <div style="width:min(680px,94vw);min-height:240px;display:flex;align-items:flex-start;padding-top:16px">
        <n-tiered-menu [model]="items" initialOpenPath="0.0" />
      </div>
    `,
  }),
};

export const Popup: Story = {
  render: () => ({ template: `<n-tiered-menu-popup-demo />` }),
};
