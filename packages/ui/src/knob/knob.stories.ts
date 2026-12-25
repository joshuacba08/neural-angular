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
    step: 1,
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
        [step]="step"
        [(value)]="value"
      />
    `,
  }),
};

export const Steps: Story = {
  render: () => ({
    template: `
      <div style="display: flex; align-items: center; gap: 28px; flex-wrap: wrap;">
        <n-knob label="Volume" [step]="5" [value]="45" hint="Steps of 5" />
        <n-knob label="Top-P" [min]="0" [max]="1" [step]="0.05" [value]="0.85" hint="Steps of 0.05" />
      </div>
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
