import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NDatePicker } from './datepicker.component.js';

const meta: Meta<NDatePicker> = {
  title: 'Forms/DatePicker',
  component: NDatePicker,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NDatePicker],
    }),
  ],
  args: {
    label: 'Release Schedule',
    selectionMode: 'single',
  },
};

export default meta;
type Story = StoryObj<NDatePicker>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      selected: new Date(2026, 11, 16),
    },
    template: `
      <n-datepicker
        [label]="label"
        [selectionMode]="selectionMode"
        [(value)]="selected"
      />
    `,
  }),
};

export const SingleDate: Story = {
  render: () => ({
    props: { date: new Date(2026, 11, 16) },
    template: `<n-datepicker label="Deploy Window" [(value)]="date" />`,
  }),
};

export const DateRange: Story = {
  render: () => ({
    props: {
      range: [new Date(2026, 11, 10), new Date(2026, 11, 18)],
    },
    template: `
      <n-datepicker
        label="Telemetry Audit Range"
        selectionMode="range"
        [(value)]="range"
      />
    `,
  }),
};
