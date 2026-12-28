import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NBadge } from '../badge/badge.component.js';
import { NDrawerComponent } from './drawer.component.js';
import type { NDrawerPosition } from './drawer.types.js';

@Component({
  selector: 'n-drawer-positions-demo',
  standalone: true,
  imports: [NButton, NBadge, NDrawerComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">
      <n-button variant="secondary" size="sm" (click)="openAt('start')">Start</n-button>
      <n-button variant="primary" size="sm" (click)="openAt('end')">End</n-button>
      <n-button variant="secondary" size="sm" (click)="openAt('top')">Top</n-button>
      <n-button variant="secondary" size="sm" (click)="openAt('bottom')">Bottom</n-button>
      <n-button variant="outline" size="sm" (click)="openAt('full')">Full screen</n-button>
    </div>

    <n-drawer
      [(visible)]="visible"
      [position]="position()"
      header="Edge Deployment Inspector"
      description="Inspect active ISR cache tags, region latencies, and CSP nonces."
      size="md"
    >
      <div style="display:grid;gap:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;border:1px solid var(--n-border-1);background:var(--n-surface-1)">
          <div>
            <div style="font-size:13px;font-weight:600">Vercel Edge · iad1</div>
            <div style="font-size:12px;color:var(--n-text-2)">Streaming SSR + SWR 300s</div>
          </div>
          <n-badge variant="success">Healthy</n-badge>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;border:1px solid var(--n-border-1);background:var(--n-surface-1)">
          <div>
            <div style="font-size:13px;font-weight:600">Canary Cohort B</div>
            <div style="font-size:12px;color:var(--n-text-2)">15% traffic · v0.3.0-rc</div>
          </div>
          <n-badge variant="primary">Active</n-badge>
        </div>
      </div>

      <div nDrawerFooter style="display:flex;gap:8px">
        <n-button variant="secondary" size="sm" (click)="visible.set(false)">Close</n-button>
        <n-button variant="primary" size="sm" (click)="visible.set(false)">Purge tags</n-button>
      </div>
    </n-drawer>
  `,
})
class DrawerPositionsDemo {
  readonly visible = signal(false);
  readonly position = signal<NDrawerPosition>('end');

  openAt(pos: NDrawerPosition): void {
    this.position.set(pos);
    this.visible.set(true);
  }
}

const meta: Meta<NDrawerComponent> = {
  title: 'Overlay/Drawer',
  component: NDrawerComponent,
  decorators: [
    moduleMetadata({
      imports: [NDrawerComponent, NButton, NBadge, DrawerPositionsDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    header: { control: 'text', table: { category: 'Inputs' } },
    description: { control: 'text', table: { category: 'Inputs' } },
    position: {
      control: 'select',
      options: ['start', 'end', 'left', 'right', 'top', 'bottom', 'full'],
      table: { category: 'Inputs' },
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl'],
      table: { category: 'Inputs' },
    },
    modal: { control: 'boolean', table: { category: 'Inputs' } },
    closable: { control: 'boolean', table: { category: 'Inputs' } },
    dismissableMask: { control: 'boolean', table: { category: 'Inputs' } },
    closeOnEscape: { control: 'boolean', table: { category: 'Inputs' } },
    ariaLabel: { control: 'text', table: { category: 'Inputs' } },
  },
  args: {
    header: 'Filters & Route Rules',
    description: 'Refine active SSR route manifests by render mode and cache TTL.',
    position: 'end',
    size: 'md',
    modal: true,
    closable: true,
    dismissableMask: true,
    closeOnEscape: true,
  },
};

export default meta;
type Story = StoryObj<NDrawerComponent>;

export const Basic: Story = {
  render: () => ({
    template: `<n-drawer-positions-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height:380px;display:flex;align-items:center;justify-content:center">
        <n-button variant="primary" size="sm" (click)="open = true">Open Drawer</n-button>
        <n-drawer
          [(visible)]="open"
          position="end"
          size="sm"
          header="Route Inspector"
          description="Live SSR & edge cache telemetry."
        >
          <div style="display:grid;gap:12px">
            <div style="padding:12px;border-radius:12px;border:1px solid var(--n-border-1);background:var(--n-surface-1)">
              <div style="font-size:11px;color:var(--n-text-3);text-transform:uppercase;letter-spacing:0.06em">Render mode</div>
              <div style="font-size:14px;font-weight:600;margin-top:4px">Hybrid · SWR 300s</div>
            </div>
            <div style="padding:12px;border-radius:12px;border:1px solid var(--n-border-1);background:var(--n-surface-1)">
              <div style="font-size:11px;color:var(--n-text-3);text-transform:uppercase;letter-spacing:0.06em">CSP Policy</div>
              <div style="font-size:14px;font-weight:600;margin-top:4px">Strict Nonce · Enforced</div>
            </div>
          </div>
          <div nDrawerFooter style="display:flex;gap:8px">
            <n-button variant="secondary" size="sm" (click)="open = false">Close</n-button>
            <n-button variant="primary" size="sm" (click)="open = false">Apply</n-button>
          </div>
        </n-drawer>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <div style="display:flex;justify-content:center;align-items:center;min-height:120px">
        <n-button variant="primary" (click)="open = true">Open Drawer</n-button>
        <n-drawer
          [(visible)]="open"
          [header]="header"
          [description]="description"
          [position]="position"
          [size]="size"
          [modal]="modal"
          [closable]="closable"
          [dismissableMask]="dismissableMask"
          [closeOnEscape]="closeOnEscape"
          [ariaLabel]="ariaLabel"
        >
          <p style="margin:0;color:var(--n-text-2);line-height:1.65">
            Project navigation menus, filter panels, or detail inspectors inside <code>&lt;n-drawer&gt;</code>.
          </p>
          <div nDrawerFooter style="display:flex;gap:8px">
            <n-button variant="secondary" size="sm" (click)="open = false">Cancel</n-button>
            <n-button variant="primary" size="sm" (click)="open = false">Save</n-button>
          </div>
        </n-drawer>
      </div>
    `,
  }),
};
