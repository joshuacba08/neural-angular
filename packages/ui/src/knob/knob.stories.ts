import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NKnob } from './knob.component.js';

const meta: Meta<NKnob> = {
  title: 'Forms/Knob',
  component: NKnob,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NKnob],
    }),
  ],
  args: {
    label: 'Temperature',
    min: 0,
    max: 100,
    value: 72,
  },
};

export default meta;
type Story = StoryObj<NKnob>;

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <n-knob
        [label]="label"
        [min]="min"
        [max]="max"
        [(value)]="value"
      />
    `,
  }),
};

export const TelemetryDials: Story = {
  render: () => ({
    props: {
      temp: 72,
      topP: 88,
      quota: 45,
    },
    template: `
      <div style="display: flex; align-items: center; gap: 28px; flex-wrap: wrap;">
        <n-knob label="Temp %" [(value)]="temp" [min]="0" [max]="100" />
        <n-knob label="Top-P %" [(value)]="topP" [min]="0" [max]="100" />
        <n-knob label="GPU Quota" [(value)]="quota" [min]="0" [max]="100" />
      </div>
    `,
  }),
};
