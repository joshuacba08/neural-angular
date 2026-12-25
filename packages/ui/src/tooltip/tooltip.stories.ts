import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NInput } from '../input/input.component.js';
import { NTooltipDirective } from './tooltip.directive.js';

@Component({
  selector: 'n-tooltip-text-demo',
  standalone: true,
  imports: [NButton, NTooltipDirective],
  template: `
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;justify-content:center;min-height:170px">
      <n-button
        variant="secondary"
        size="sm"
        nTooltip="Removes the cached pages of this route in all regions. The next visit to each page renders it again."
      >
        Long text
      </n-button>
      <n-button
        variant="secondary"
        size="sm"
        [nTooltip]="copied() ? 'Copied' : 'Copy the link'"
        (click)="copied.set(true)"
        (mouseleave)="copied.set(false)"
      >
        Copy link
      </n-button>
    </div>
  `,
})
class TooltipTextDemo {
  readonly copied = signal(false);
}

const meta: Meta<NTooltipDirective> = {
  title: 'Overlay/Tooltip',
  component: NTooltipDirective,
  decorators: [
    moduleMetadata({
      imports: [NTooltipDirective, NButton, NInput, TooltipTextDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    tooltip: {
      name: 'nTooltip',
      control: 'text',
      table: { category: 'Inputs' },
    },
    position: {
      name: 'nTooltipPosition',
      control: 'select',
      options: ['top', 'bottom', 'left', 'right'],
      table: { category: 'Inputs' },
    },
    event: {
      name: 'nTooltipEvent',
      control: 'select',
      options: ['both', 'hover', 'focus'],
      table: { category: 'Inputs' },
    },
    showDelay: {
      name: 'nTooltipShowDelay',
      control: 'number',
      table: { category: 'Inputs' },
    },
    hideDelay: {
      name: 'nTooltipHideDelay',
      control: 'number',
      table: { category: 'Inputs' },
    },
    disabled: {
      name: 'nTooltipDisabled',
      control: 'boolean',
      table: { category: 'Inputs' },
    },
  },
  args: {
    tooltip: 'Purge edge cache tags for this route',
    position: 'top',
    event: 'both',
    showDelay: 120,
    hideDelay: 80,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NTooltipDirective>;

export const Positions: Story = {
  render: () => ({
    template: `
      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;justify-content:center;min-height:150px">
        <n-button variant="secondary" size="sm" nTooltip="Anchored above target" nTooltipPosition="top">
          Top
        </n-button>
        <n-button variant="secondary" size="sm" nTooltip="Anchored below target" nTooltipPosition="bottom">
          Bottom
        </n-button>
        <n-button variant="secondary" size="sm" nTooltip="Anchored left of target" nTooltipPosition="left">
          Left
        </n-button>
        <n-button variant="secondary" size="sm" nTooltip="Anchored right of target" nTooltipPosition="right">
          Right
        </n-button>
      </div>
    `,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    template: `
      <div style="display:flex;gap:40px;align-items:center;justify-content:center;min-height:240px;flex-wrap:wrap">
        <div style="position:relative;padding-top:42px">
          <n-button variant="primary" size="sm">Export snapshot</n-button>
          <div
            class="n-tooltip n-tooltip--top"
            role="tooltip"
            style="position:absolute;top:0;left:50%;transform:translateX(-50%);pointer-events:none"
          >
            Save current SSR manifest
            <span class="n-tooltip__arrow" aria-hidden="true"></span>
          </div>
        </div>

        <div style="position:relative;padding-bottom:42px">
          <n-button variant="secondary" size="sm">Purge cache</n-button>
          <div
            class="n-tooltip n-tooltip--bottom"
            role="tooltip"
            style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);pointer-events:none"
          >
            Invalidates edge SWR tags
            <span class="n-tooltip__arrow" aria-hidden="true"></span>
          </div>
        </div>
      </div>
    `,
  }),
};

export const LongAndChangingText: Story = {
  name: 'Long and Changing Text',
  render: () => ({
    template: `<n-tooltip-text-demo />`,
  }),
};

export const FocusEvent: Story = {
  name: 'Focus Trigger',
  render: () => ({
    template: `
      <div style="width:280px;padding:48px 0">
        <n-input
          label="Webhook secret"
          placeholder="whsec_live_..."
          nTooltip="Used to verify HMAC-SHA256 cache purge payloads"
          nTooltipEvent="focus"
          nTooltipPosition="top"
        />
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;justify-content:center;align-items:center;height:140px">
        <n-button
          variant="primary"
          [nTooltip]="tooltip"
          [nTooltipPosition]="position"
          [nTooltipEvent]="event"
          [nTooltipShowDelay]="showDelay"
          [nTooltipHideDelay]="hideDelay"
          [nTooltipDisabled]="disabled"
        >
          Hover or focus me
        </n-button>
      </div>
    `,
  }),
};
