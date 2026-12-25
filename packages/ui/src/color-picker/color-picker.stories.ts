import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NColorPicker } from './color-picker.component.js';

const meta: Meta<NColorPicker> = {
  title: 'Forms/InputColor',
  component: NColorPicker,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NColorPicker],
    }),
  ],
  args: {
    value: '7B5CF6',
  },
};

export default meta;
type Story = StoryObj<NColorPicker>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      hex: args.value,
      onColorChange(val: string) {
        (this as { hex: string }).hex = val;
      },
    },
    template: `
      <div style="display: flex; align-items: flex-start; gap: 20px;">
        <n-color-picker [(value)]="hex" (change)="onColorChange($event)" />
        <div style="font-size: 13px; color: var(--n-text-2); padding-top: 8px;">
          Active Token:<br />
          <code style="font-family: var(--n-font-mono); color: var(--n-text-1);">#{{ hex }}</code>
        </div>
      </div>
    `,
  }),
};

export const CustomSwatches: Story = {
  render: () => ({
    props: {
      accent: '0F766E',
      brand: ['#0F766E', '#1D4ED8', '#B45309', '#BE123C', '#6D28D9', '#334155'],
    },
    template: `<n-color-picker label="Brand color" [swatches]="brand" [(value)]="accent" />`,
  }),
};

export const SwatchAndHex: Story = {
  render: () => ({
    props: { accent: '4285F4' },
    template: `<n-color-picker [(value)]="accent" />`,
  }),
};
