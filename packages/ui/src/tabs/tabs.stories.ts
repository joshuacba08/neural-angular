import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NTabItem, NTabPanel, NTabs } from './tabs.component.js';

@Component({
  selector: 'n-tabs-basic-demo',
  standalone: true,
  imports: [NTabs, NTabItem, NTabPanel],
  template: `
    <div style="width:min(540px,90vw)">
      <n-tabs [value]="active()" (valueChange)="active.set($event)">
        <n-tab-item value="overview" label="Overview" icon="info" />
        <n-tab-item value="routes" label="Routes" icon="link" badge="14" />
        <n-tab-item value="security" label="Security" icon="shield" />
        <n-tab-item value="disabled" label="Legacy" [disabled]="true" />
      </n-tabs>

      <n-tab-panel value="overview" [activeValue]="active()">
        <p style="margin:0;color:var(--n-text-2);font-size:13.5px;line-height:1.6">
          Angular-native SSR orchestration with typed route policies, multi-domain locales, and deterministic hydration.
        </p>
      </n-tab-panel>
      <n-tab-panel value="routes" [activeValue]="active()">
        <p style="margin:0;color:var(--n-text-2);font-size:13.5px;line-height:1.6">
          14 active hybrid routes configured with SWR edge caching and localized Vary headers.
        </p>
      </n-tab-panel>
      <n-tab-panel value="security" [activeValue]="active()">
        <p style="margin:0;color:var(--n-text-2);font-size:13.5px;line-height:1.6">
          Canary threat verification (T1–T14) enforced in CI with strict secret redaction.
        </p>
      </n-tab-panel>
    </div>
  `,
})
class TabsBasicDemo {
  readonly active = signal('overview');
}

@Component({
  selector: 'n-tabs-pill-demo',
  standalone: true,
  imports: [NTabs, NTabItem, NTabPanel],
  template: `
    <div style="width:min(540px,90vw)">
      <n-tabs variant="pill" size="sm" [value]="active()" (valueChange)="active.set($event)">
        <n-tab-item value="edge" label="Vercel Edge" icon="zap" />
        <n-tab-item value="node" label="Node 22" icon="cpu" />
        <n-tab-item value="static" label="Static SSG" icon="box" />
      </n-tabs>
      <n-tab-panel value="edge" [activeValue]="active()">
        <p style="margin:0;color:var(--n-text-2);font-size:13px">Deployed via Build Output API v3 with automatic regional CDN caching.</p>
      </n-tab-panel>
      <n-tab-panel value="node" [activeValue]="active()">
        <p style="margin:0;color:var(--n-text-2);font-size:13px">Streaming SSR served from Node.js 22 with hardened API route middleware.</p>
      </n-tab-panel>
      <n-tab-panel value="static" [activeValue]="active()">
        <p style="margin:0;color:var(--n-text-2);font-size:13px">Pre-rendered immutable HTML artifacts for marketing and docs pages.</p>
      </n-tab-panel>
    </div>
  `,
})
class TabsPillDemo {
  readonly active = signal('edge');
}

const meta: Meta<NTabs> = {
  title: 'Panel/Tabs',
  component: NTabs,
  decorators: [
    moduleMetadata({
      imports: [NTabs, NTabItem, NTabPanel, TabsBasicDemo, TabsPillDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['line', 'pill'], table: { category: 'Inputs' } },
    size: { control: 'select', options: ['sm', 'md'], table: { category: 'Inputs' } },
    value: { control: 'text', table: { category: 'Inputs' } },
  },
  args: {
    variant: 'line',
    size: 'md',
    value: 'overview',
  },
};

export default meta;
type Story = StoryObj<NTabs>;

export const Basic: Story = {
  render: () => ({
    template: `<n-tabs-basic-demo />`,
  }),
};

export const PillVariant: Story = {
  name: 'Pill Variant',
  render: () => ({
    template: `<n-tabs-pill-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(520px,90vw)">
        <n-tabs [variant]="variant" [size]="size" [value]="value" (valueChange)="value = $event">
          <n-tab-item value="overview" label="Overview" />
          <n-tab-item value="specs" label="Specs" badge="New" />
          <n-tab-item value="a11y" label="Accessibility" />
        </n-tabs>
      </div>
    `,
  }),
};

export const PanelsInside: Story = {
  render: () => ({
    template: `
      <div style="width:min(520px,90vw)">
        <n-tabs value="overview" ariaLabel="Project">
          <n-tab-item value="overview" label="Overview" />
          <n-tab-item value="routes" label="Routes" />
          <n-tab-item value="security" label="Security" />
          <n-tab-panel value="overview">What the project does.</n-tab-panel>
          <n-tab-panel value="routes">14 routes in production.</n-tab-panel>
          <n-tab-panel value="security">Two reviews are pending.</n-tab-panel>
        </n-tabs>
      </div>
    `,
  }),
};
