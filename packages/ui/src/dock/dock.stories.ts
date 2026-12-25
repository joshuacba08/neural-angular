import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NDock } from './dock.component.js';
import type { NDockItem } from './dock.types.js';

const DOCK_ITEMS: NDockItem[] = [
  { label: 'Home', icon: 'home', active: true },
  { label: 'Routes', icon: 'link' },
  { label: 'Security', icon: 'shield' },
  { label: 'AI Studio', icon: 'sparkles', active: true },
  { label: 'Telemetry', icon: 'activity' },
  { label: 'Settings', icon: 'settings' },
];

@Component({
  selector: 'n-dock-demo',
  standalone: true,
  imports: [NDock],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:22px;padding:36px 24px 18px">
      <span style="font-size:12.5px;color:var(--n-text-2)">{{ activeApp() }}</span>
      <n-dock [model]="items" position="bottom" (itemSelect)="activeApp.set('Launched: ' + $event.label)" />
    </div>
  `,
})
class DockDemo {
  readonly items = DOCK_ITEMS;
  readonly activeApp = signal('Hover dock icons to preview spring magnification');
}

const meta: Meta<NDock> = {
  title: 'Menu/Dock',
  component: NDock,
  decorators: [
    moduleMetadata({
      imports: [NDock, DockDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    position: { control: 'select', options: ['bottom', 'top', 'left', 'right'], table: { category: 'Inputs' } },
  },
  args: {
    position: 'bottom',
    model: DOCK_ITEMS,
  },
};

export default meta;
type Story = StoryObj<NDock>;

export const Basic: Story = {
  render: () => ({ template: `<n-dock-demo />` }),
};

export const Left: Story = {
  render: () => ({
    props: { items: DOCK_ITEMS },
    template: `<div style="padding:20px 120px 20px 20px"><n-dock [model]="items" position="left" /></div>`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<div style="padding:40px"><n-dock [model]="model" [position]="position" /></div>`,
  }),
};
