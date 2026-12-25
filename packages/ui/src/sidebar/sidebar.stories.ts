import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NSidebar, NSidebarItem, NSidebarSection } from './sidebar.component.js';

@Component({
  selector: 'n-sidebar-demo',
  standalone: true,
  imports: [NSidebar, NSidebarSection, NSidebarItem, NIcon, NBadge],
  template: `
    <div style="height:360px;display:flex;border:1px solid var(--n-border-1);border-radius:16px;overflow:hidden;width:min(640px,94vw)">
      <n-sidebar size="sm">
        <div nSidebarBrand>
          <n-icon name="sparkles" size="sm" style="color:var(--n-color-primary-bright)" />
          <div>
            <strong style="font-size:13px">Neural Console</strong>
            <small>SSR 0.3.0 · EDGE</small>
          </div>
        </div>

        <n-sidebar-section label="Core">
          <n-sidebar-item icon="home" label="Overview" [active]="active() === 'overview'" (itemClick)="active.set('overview')" />
          <n-sidebar-item icon="link" label="SSR Routes" badge="14" [active]="active() === 'routes'" (itemClick)="active.set('routes')" />
          <n-sidebar-item icon="shield" label="Security Audit" [active]="active() === 'security'" (itemClick)="active.set('security')" />
        </n-sidebar-section>

        <n-sidebar-section label="Deploy">
          <n-sidebar-item icon="zap" label="Vercel Edge" [active]="active() === 'vercel'" (itemClick)="active.set('vercel')" />
          <n-sidebar-item icon="settings" label="Settings" [active]="active() === 'settings'" (itemClick)="active.set('settings')" />
        </n-sidebar-section>

        <div nSidebarFooter style="justify-content:space-between;width:100%">
          <span style="font-size:11.5px;color:var(--n-text-3)">iad1 · Healthy</span>
          <n-badge variant="success" size="sm">Live</n-badge>
        </div>
      </n-sidebar>

      <div style="flex:1;padding:24px;background:var(--n-surface-1);display:flex;flex-direction:column;justify-content:center;gap:6px">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:var(--n-text-3)">Active view</div>
        <div style="font-size:20px;font-weight:700;color:var(--n-text-1)">{{ active() }}</div>
        <p style="margin:0;font-size:13px;color:var(--n-text-2)">Click sidebar items to switch active navigation state.</p>
      </div>
    </div>
  `,
})
class SidebarDemo {
  readonly active = signal('routes');
}

const meta: Meta<NSidebar> = {
  title: 'Menu/Sidebar',
  component: NSidebar,
  decorators: [
    moduleMetadata({
      imports: [NSidebar, NSidebarSection, NSidebarItem, SidebarDemo],
    }),
  ],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NSidebar>;

export const Collapsed: Story = {
  render: () => ({
    template: `
      <div style="height:300px;border:1px solid var(--n-border-1);border-radius:16px;overflow:hidden">
        <n-sidebar collapsed>
          <n-sidebar-section label="Core">
            <n-sidebar-item icon="home" label="Overview" active />
            <n-sidebar-item icon="link" label="SSR Routes" badge="14" />
            <n-sidebar-item icon="shield" label="Security Audit" />
          </n-sidebar-section>
          <n-sidebar-section label="Deploy">
            <n-sidebar-item icon="zap" label="Vercel Edge" />
            <n-sidebar-item icon="settings" label="Settings" />
          </n-sidebar-section>
        </n-sidebar>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: () => ({ template: `<n-sidebar-demo />` }),
};
