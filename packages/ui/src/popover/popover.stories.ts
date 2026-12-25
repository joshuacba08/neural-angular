import { afterNextRender, Component, ElementRef, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NPopoverComponent } from './popover.component.js';
import { NPopoverDirective } from './popover.directive.js';
import { NTooltipDirective } from '../tooltip/tooltip.directive.js';

const metricRow = (label: string, value: string, valueStyle = '') => `
  <div style="display:flex;justify-content:space-between;gap:12px">
    <span style="font-size:11px;color:var(--n-text-3)">${label}</span>
    <span style="font-family:var(--n-font-mono);font-size:10.5px;${valueStyle}">${value}</span>
  </div>
`;

@Component({
  selector: 'n-popover-declarative-demo',
  standalone: true,
  imports: [NButton, NIcon, NPopoverComponent],
  template: `
    <div style="display:flex;justify-content:center;align-items:center;min-height:180px">
      <n-button variant="primary" size="sm" (click)="op.toggle($event)">
        Share deployment
      </n-button>
      <n-popover #op position="bottom" ariaLabel="Deployment details" [showCloseIcon]="true">
        <div style="min-width:230px;display:grid;gap:10px">
          <div style="display:flex;align-items:center;gap:8px">
            <n-icon name="info" size="sm" style="color:var(--n-color-primary-light)" />
            <span style="font-size:12.5px;font-weight:600">Preview Environment</span>
          </div>
          ${metricRow('Runtime', 'Angular 22 SSR')}
          ${metricRow('Cache Policy', 'SWR 300s', 'color:var(--n-color-success)')}
          ${metricRow('Region', 'iad1 · Edge', 'color:var(--n-color-primary-light)')}
        </div>
      </n-popover>
    </div>
  `,
})
class PopoverDeclarativeDemo {}

@Component({
  selector: 'n-popover-preview-open',
  standalone: true,
  imports: [NButton, NIcon, NPopoverComponent],
  template: `
    <div style="display:flex;justify-content:center;align-items:flex-start;padding-top:32px;min-height:310px">
      <n-button #trigger variant="secondary" size="sm" (click)="op.toggle($event)">
        Inspect Edge Node
      </n-button>
      <n-popover #op position="bottom" ariaLabel="Deployment details" [showCloseIcon]="true">
        <div style="min-width:250px;display:grid;gap:8px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:2px">
            <n-icon name="info" size="sm" style="color:var(--n-color-primary-light)" />
            <span style="font-size:12.5px;font-weight:600">Edge Node · iad1</span>
          </div>
          ${metricRow('Bundle', '28.4 kB gzip')}
          ${metricRow('TTFB p95', '42 ms', 'color:var(--n-color-success)')}
          ${metricRow('CSP Mode', 'Strict Nonce', 'color:var(--n-color-warning)')}
          <div style="height:1px;background:var(--n-border-0);margin:4px 0"></div>
          <n-button variant="primary" size="sm" [fullWidth]="true" (click)="op.hide()">
            Flush Cache Tags
          </n-button>
        </div>
      </n-popover>
    </div>
  `,
})
class PopoverPreviewOpenDemo {
  private readonly trigger = viewChild('trigger', { read: ElementRef });
  private readonly op = viewChild<NPopoverComponent>('op');

  constructor() {
    afterNextRender(() => {
      const el = this.trigger();
      if (el) {
        this.op()?.show(el);
      }
    });
  }
}

const meta: Meta<NPopoverDirective> = {
  title: 'Overlay/Popover',
  component: NPopoverDirective,
  decorators: [
    moduleMetadata({
      imports: [
        NPopoverComponent,
        NPopoverDirective,
        NTooltipDirective,
        NButton,
        NIcon,
        CommonModule,
        PopoverDeclarativeDemo,
        PopoverPreviewOpenDemo,
      ],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    content: {
      name: 'nPopover',
      description: 'The text content or TemplateRef to display inside the popover.',
      control: 'text',
      table: {
        category: 'Inputs',
        type: { summary: 'NPopoverContent' },
        defaultValue: { summary: '' },
      },
    },
    position: {
      name: 'nPopoverPosition',
      description: 'Preferred positioning relative to trigger element.',
      control: 'select',
      options: ['top', 'bottom', 'left', 'right'],
      table: {
        category: 'Inputs',
        type: { summary: 'NPopoverPosition' },
        defaultValue: { summary: 'bottom' },
      },
    },
    trigger: {
      name: 'nPopoverTrigger',
      description: 'Event type that displays the popover.',
      control: 'select',
      options: ['click', 'hover', 'focus'],
      table: {
        category: 'Inputs',
        type: { summary: 'NPopoverTrigger' },
        defaultValue: { summary: 'click' },
      },
    },
    disabled: {
      name: 'nPopoverDisabled',
      description: 'Boolean flag to conditionally prevent display.',
      control: 'boolean',
      table: {
        category: 'Inputs',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
  },
  args: {
    content: 'Save current frame as PNG.',
    position: 'bottom',
    trigger: 'click',
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NPopoverDirective>;

export const Declarative: Story = {
  name: 'Declarative Popover',
  render: () => ({
    template: `<n-popover-declarative-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    template: `<n-popover-preview-open />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;justify-content:center;align-items:center;height:140px">
        <n-button
          [nPopover]="content"
          [nPopoverPosition]="position"
          [nPopoverTrigger]="trigger"
          [nPopoverDisabled]="disabled"
        >
          Interactive Trigger
        </n-button>
      </div>
    `,
  }),
};

export const PopoverBasic: Story = {
  name: 'Directive Triggers',
  render: () => ({
    template: `
      <div style="display:flex;gap:16px;align-items:center;justify-content:center;height:150px">
        <n-button nPopover="Save current frame as PNG." nPopoverPosition="top">
          Popover Top
        </n-button>
        <n-button nPopover="Model metadata and quick actions." nPopoverPosition="bottom" nPopoverTrigger="click">
          Popover Bottom (Click)
        </n-button>
        <n-button nPopover="Hover to reveal more details." nPopoverPosition="right" nPopoverTrigger="hover">
          Popover Right (Hover)
        </n-button>
      </div>
    `,
  }),
};

export const PopoverTemplate: Story = {
  name: 'Template Ref',
  render: () => ({
    template: `
      <div style="display:flex;justify-content:center;align-items:center;height:180px">
        <n-button [nPopover]="popoverContent" nPopoverPosition="bottom" nPopoverTrigger="click">
          Model Info
        </n-button>

        <ng-template #popoverContent>
          <div style="min-width:220px;display:grid;gap:6px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <n-icon name="info" size="sm" style="color:var(--n-color-primary-light)" />
              <span style="font-size:12px;font-weight:600">Real-ESRGAN x4</span>
            </div>
            ${metricRow('VRAM', '8 GB req.', 'color:var(--n-color-warning)')}
            ${metricRow('Version', 'v1.2 ✓', 'color:var(--n-color-success)')}
          </div>
        </ng-template>
      </div>
    `,
  }),
};
