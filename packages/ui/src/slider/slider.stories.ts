import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NSlider } from './slider.component.js';

const meta: Meta<NSlider> = {
  title: 'Forms/Slider',
  component: NSlider,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NSlider],
    }),
  ],
  args: {
    label: 'Canary Traffic Split (%)',
    min: 0,
    max: 100,
    step: 5,
    value: 35,
    showValue: true,
    disabled: false,
    color: 'primary',
  },
};

export default meta;
type Story = StoryObj<NSlider>;

export const Default: Story = {
  render: (args) => ({
    props: {
      ...args,
      current: args.value,
      onChange(v: number) {
        (this as { current: number }).current = v;
      },
    },
    template: `
      <div style="width: 320px;">
        <n-slider
          [label]="label"
          [min]="min"
          [max]="max"
          [step]="step"
          [value]="current"
          [showValue]="showValue"
          [disabled]="disabled"
          [color]="color"
          (valueChange)="onChange($event)"
        />
      </div>
    `,
  }),
};

export const Colors: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 18px; width: 320px;">
        <n-slider label="Primary" color="primary" [value]="65" />
        <n-slider label="Secondary" color="secondary" [value]="48" />
        <n-slider label="Disabled" [value]="25" [disabled]="true" />
      </div>
    `,
  }),
};
