import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NInput } from '../input/input.component.js';
import { NMessage } from './message.component.js';
import type { NMessageSeverity } from './message.types.js';

@Component({
  selector: 'n-message-dynamic-demo',
  standalone: true,
  imports: [NButton, NMessage],
  template: `
    <div style="display:grid;gap:14px;width:min(520px,90vw)">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <n-button variant="primary" size="sm" (click)="add('info', 'Edge route rules synchronized.')">
          Add info
        </n-button>
        <n-button variant="secondary" size="sm" (click)="add('success', 'All 14 canary security checks passed.')">
          Add success
        </n-button>
        <n-button variant="danger" size="sm" (click)="add('error', 'Origin header validation failed on /api/chat.')">
          Add error
        </n-button>
        <n-button variant="ghost" size="sm" (click)="clear()">
          Clear all
        </n-button>
      </div>

      <div style="display:grid;gap:8px">
        @for (m of messages(); track m.id) {
          <n-message [severity]="m.severity" [closable]="true" (close)="remove(m.id)">
            {{ m.text }}
          </n-message>
        }
      </div>
    </div>
  `,
})
class MessageDynamicDemo {
  private seq = 2;
  readonly messages = signal<Array<{ id: number; severity: NMessageSeverity; text: string }>>([
    { id: 1, severity: 'success', text: 'Production bundle verified with zero secret leaks.' },
    { id: 2, severity: 'warn', text: 'Canary rollout is currently pinned to 15% of EU traffic.' },
  ]);

  add(severity: NMessageSeverity, text: string): void {
    this.messages.update((list) => [...list, { id: ++this.seq, severity, text }]);
  }

  remove(id: number): void {
    this.messages.update((list) => list.filter((m) => m.id !== id));
  }

  clear(): void {
    this.messages.set([]);
  }
}

const meta: Meta<NMessage> = {
  title: 'Messages/Message',
  component: NMessage,
  decorators: [
    moduleMetadata({
      imports: [NMessage, NButton, NInput, MessageDynamicDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    severity: {
      control: 'select',
      options: ['success', 'info', 'warn', 'error', 'secondary', 'contrast'],
      table: { category: 'Inputs' },
    },
    variant: {
      control: 'select',
      options: ['filled', 'outlined', 'simple'],
      table: { category: 'Inputs' },
    },
    size: {
      control: 'select',
      options: ['small', 'normal', 'large'],
      table: { category: 'Inputs' },
    },
    text: { control: 'text', table: { category: 'Inputs' } },
    showIcon: { control: 'boolean', table: { category: 'Inputs' } },
    closable: { control: 'boolean', table: { category: 'Inputs' } },
    life: { control: 'number', table: { category: 'Inputs' } },
  },
  args: {
    severity: 'info',
    variant: 'filled',
    size: 'normal',
    text: 'ISR cache policy updated to public-swr (300s).',
    showIcon: true,
    closable: false,
  },
};

export default meta;
type Story = StoryObj<NMessage>;

export const Severities: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:10px;width:min(540px,90vw)">
        <n-message severity="success">Deployment promoted to production across 14 edge regions.</n-message>
        <n-message severity="info">Incremental hydration is active for 8 deferred route blocks.</n-message>
        <n-message severity="warn">Canary cohort B is holding at 15% until latency p95 stabilizes.</n-message>
        <n-message severity="error">Missing required server secret OPENAI_API_KEY in staging.</n-message>
        <n-message severity="secondary">Secondary neutral status message for subtle context.</n-message>
        <n-message severity="contrast">High-contrast callout message for critical announcements.</n-message>
      </div>
    `,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:16px;width:min(540px,90vw)">
        <div style="display:grid;gap:8px">
          <span style="font-size:11px;color:var(--n-text-3);text-transform:uppercase;letter-spacing:0.06em">Filled (default)</span>
          <n-message severity="info" variant="filled">Filled tonal surface with matching semantic border.</n-message>
        </div>
        <div style="display:grid;gap:8px">
          <span style="font-size:11px;color:var(--n-text-3);text-transform:uppercase;letter-spacing:0.06em">Outlined</span>
          <n-message severity="success" variant="outlined">Transparent background with crisp semantic outline.</n-message>
        </div>
        <div style="display:grid;gap:8px">
          <span style="font-size:11px;color:var(--n-text-3);text-transform:uppercase;letter-spacing:0.06em">Simple (inline validation)</span>
          <n-message severity="error" variant="simple">Canonical origin must use HTTPS in production.</n-message>
        </div>
      </div>
    `,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:10px;width:min(520px,90vw)">
        <n-message severity="info" size="small">Small compact inline feedback</n-message>
        <n-message severity="info" size="normal">Normal default message sizing</n-message>
        <n-message severity="info" size="large">Large prominent inline callout</n-message>
      </div>
    `,
  }),
};

export const FormValidation: Story = {
  name: 'Form Validation',
  render: () => ({
    template: `
      <div style="display:grid;gap:14px;width:min(420px,90vw)">
        <div style="display:grid;gap:6px">
          <n-input label="Canonical Origin" value="http://store.example" />
          <n-message severity="error" variant="simple" size="small">
            Production origin must start with https://
          </n-message>
        </div>
        <div style="display:grid;gap:6px">
          <n-input label="Project Slug" value="neural-commerce" />
          <n-message severity="success" variant="simple" size="small">
            Slug is available and valid for Vercel Output v3
          </n-message>
        </div>
      </div>
    `,
  }),
};

export const ClosableAndDynamic: Story = {
  name: 'Closable & Dynamic',
  render: () => ({
    template: `<n-message-dynamic-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(520px,90vw)">
        <n-message
          [severity]="severity"
          [variant]="variant"
          [size]="size"
          [text]="text"
          [showIcon]="showIcon"
          [closable]="closable"
          [life]="life"
        />
      </div>
    `,
  }),
};
