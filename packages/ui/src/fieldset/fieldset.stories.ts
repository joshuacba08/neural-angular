import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NFieldset } from './fieldset.component.js';

const meta: Meta<NFieldset> = {
  title: 'Panel/Fieldset',
  component: NFieldset,
  decorators: [
    moduleMetadata({
      imports: [NFieldset, NBadge],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    legend: { control: 'text', table: { category: 'Inputs' } },
    icon: { control: 'text', table: { category: 'Inputs' } },
    toggleable: { control: 'boolean', table: { category: 'Inputs' } },
    collapsed: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    legend: 'Canary Security Policy',
    icon: 'shield',
    toggleable: true,
    collapsed: false,
  },
};

export default meta;
type Story = StoryObj<NFieldset>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="width:min(540px,90vw);display:grid;gap:16px">
        <n-fieldset legend="SSR Runtime Policy" icon="cpu">
          Configure per-route render mode, Transfer Cache filtering, and regional failover behavior
          using semantic native <code>&lt;fieldset&gt;</code> and <code>&lt;legend&gt;</code> markup.
        </n-fieldset>

        <n-fieldset legend="Toggleable Security Rules" icon="shield" [toggleable]="true">
          Click the legend pill to smoothly collapse or expand this section using GPU-friendly CSS
          grid-row transitions with full <code>aria-expanded</code> semantics.
        </n-fieldset>
      </div>
    `,
  }),
};

export const CustomLegend: Story = {
  name: 'Custom Legend Slot',
  render: () => ({
    template: `
      <div style="width:min(540px,90vw)">
        <n-fieldset [toggleable]="true">
          <span nFieldsetLegend style="display:inline-flex;align-items:center;gap:8px">
            <span>Production Environment</span>
            <n-badge variant="success" size="sm">Verified</n-badge>
          </span>
          All 14 threat checks (T1–T14) verified cleanly against the compiled server output.
        </n-fieldset>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(540px,90vw)">
        <n-fieldset [legend]="legend" [icon]="icon" [toggleable]="toggleable" [(collapsed)]="collapsed">
          Grouped configuration controls and explanatory copy rendered inside a collapsible fieldset.
        </n-fieldset>
      </div>
    `,
  }),
};
