import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NMetricCard } from './metric-card.component.js';

const meta: Meta<NMetricCard> = {
  title: 'App Patterns/Metric Card',
  tags: ['!autodocs'],
  component: NMetricCard,
  decorators: [moduleMetadata({ imports: [NMetricCard] })],
  args: { title: 'GPU memory', value: 18.4, unit: 'GB', icon: 'cpu' },
};

export default meta;
type Story = StoryObj<NMetricCard>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,220px);gap:14px">
        <n-metric-card title="GPU memory" subtitle="RTX 4090" [value]="18.4" unit="GB" icon="cpu" [progress]="76" footer="76% of 24 GB" />
        <n-metric-card variant="success" title="Jobs completed" [value]="1284" icon="check" footer="Last 24 hours" />
        <n-metric-card variant="warning" title="Queue" [value]="17" unit="jobs" icon="clock" footer="About 12 minutes" />
        <n-metric-card variant="danger" title="Failures" [value]="3" icon="alert-circle" footer="Needs attention" />
        <n-metric-card variant="info" title="Latency" [value]="42" unit="ms" icon="activity" footer="p95" />
        <n-metric-card variant="gradient" title="Uptime" value="99.98" unit="%" icon="shield" footer="30 days" />
      </div>
    `,
  }),
};
