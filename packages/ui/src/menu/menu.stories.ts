import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NMenu } from './menu.component.js';
import type { NMenuItem } from './menu.types.js';

const GROUPED_ITEMS: NMenuItem[] = [
  {
    label: 'Deployments',
    items: [
      { label: 'New Release', icon: 'plus', shortcut: '⌘N' },
      { label: 'Edge Routes', icon: 'link', badge: '14', active: true },
      { label: 'Canary Verify', icon: 'shield', shortcut: '⌘V' },
    ],
  },
  { separator: true },
  {
    label: 'Workspace',
    items: [
      { label: 'Settings', icon: 'settings', shortcut: '⌘,' },
      { label: 'Purge Cache', icon: 'trash-2', danger: true },
    ],
  },
];

@Component({
  selector: 'n-menu-popup-demo',
  standalone: true,
  imports: [NButton, NMenu],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px;min-height:140px;justify-content:center">
      <n-button variant="primary" size="sm" (click)="menu.toggle($event)">
        Open Popup Menu
      </n-button>
      <span style="font-size:12px;color:var(--n-text-2)">{{ lastAction() }}</span>
      <n-menu #menu [popup]="true" [model]="items" (itemSelect)="lastAction.set('Selected: ' + $event.label)" />
    </div>
  `,
})
class MenuPopupDemo {
  readonly items = GROUPED_ITEMS;
  readonly lastAction = signal('Click the button to toggle popup menu');
}

const meta: Meta<NMenu> = {
  title: 'Menu/Menu',
  component: NMenu,
  decorators: [
    moduleMetadata({
      imports: [NMenu, NButton, MenuPopupDemo],
    }),
  ],
  tags: ['!autodocs'],
  args: {
    model: GROUPED_ITEMS,
    popup: false,
  },
};

export default meta;
type Story = StoryObj<NMenu>;

export const Basic: Story = {
  render: () => ({
    props: { items: GROUPED_ITEMS },
    template: `
      <div style="width:260px">
        <n-menu [model]="items">
          <div nMenuStart style="display:flex;align-items:center;justify-content:space-between">
            <strong style="font-size:12.5px">Neural Console</strong>
            <span style="font-family:var(--n-font-mono);font-size:10.5px;color:var(--n-color-success)">v0.3.0</span>
          </div>
        </n-menu>
      </div>
    `,
  }),
};

export const Popup: Story = {
  render: () => ({
    template: `<n-menu-popup-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<div style="width:260px"><n-menu [model]="model" [popup]="popup" /></div>`,
  }),
};
