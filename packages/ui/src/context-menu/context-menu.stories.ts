import { afterNextRender, Component, signal, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import type { NMenuItem } from '../menu/menu.types.js';
import { NContextMenu } from './context-menu.component.js';

const CONTEXT_ITEMS: NMenuItem[] = [
  { label: 'Inspect Route', icon: 'eye', shortcut: '⌘I' },
  {
    label: 'Deploy To',
    icon: 'upload-cloud',
    items: [
      { label: 'Production (iad1)', icon: 'zap' },
      { label: 'Canary Cohort B', icon: 'activity' },
      { label: 'Preview Branch', icon: 'code' },
    ],
  },
  { label: 'Copy Origin URL', icon: 'link', shortcut: '⌘C' },
  { separator: true },
  { label: 'Purge Edge Cache', icon: 'trash-2', danger: true, shortcut: '⌫' },
];

@Component({
  selector: 'n-context-menu-demo',
  standalone: true,
  imports: [NContextMenu],
  template: `
    <div
      (contextmenu)="cm.show($event)"
      style="width:min(460px,90vw);height:190px;display:grid;place-items:center;border:1px dashed var(--n-border-2);border-radius:16px;background:var(--n-surface-1);cursor:context-menu;text-align:center;padding:20px"
    >
      <div>
        <div style="font-size:13.5px;font-weight:600;color:var(--n-text-1)">Right-click anywhere in this zone</div>
        <div style="font-size:12px;color:var(--n-text-2);margin-top:6px">{{ lastAction() }}</div>
      </div>
    </div>
    <n-context-menu #cm [model]="items" (itemSelect)="lastAction.set('Executed: ' + $event.label)" />
  `,
})
class ContextMenuBasicDemo {
  readonly items = CONTEXT_ITEMS;
  readonly lastAction = signal('ContextMenu attaches at exact pointer coordinates');
}

@Component({
  selector: 'n-context-menu-preview',
  standalone: true,
  imports: [NContextMenu],
  template: `
    <div
      (contextmenu)="cm.show($event)"
      style="width:460px;height:300px;display:grid;place-items:center;border:1px dashed var(--n-border-2);border-radius:16px;background:var(--n-surface-1)"
    >
      <span style="font-size:12px;color:var(--n-text-3)">Right-click target surface</span>
    </div>
    <n-context-menu #cm [model]="items" />
  `,
})
class ContextMenuPreviewDemo {
  readonly items = CONTEXT_ITEMS;
  private readonly cm = viewChild<NContextMenu>('cm');

  constructor() {
    afterNextRender(() => {
      this.cm()?.showAt(275, 110);
    });
  }
}

const meta: Meta<NContextMenu> = {
  title: 'Menu/Context Menu',
  component: NContextMenu,
  decorators: [
    moduleMetadata({
      imports: [NContextMenu, ContextMenuBasicDemo, ContextMenuPreviewDemo],
    }),
  ],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NContextMenu>;

export const Basic: Story = {
  render: () => ({ template: `<n-context-menu-demo />` }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({ template: `<n-context-menu-preview />` }),
};
