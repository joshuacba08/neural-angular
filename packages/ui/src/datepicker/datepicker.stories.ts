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
    display: 'inline',
    clearable: true,
    required: false,
    disabled: false,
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
        [display]="display"
        [placeholder]="placeholder"
        [clearable]="clearable"
        [hint]="hint"
        [error]="error"
        [required]="required"
        [disabled]="disabled"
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

export const PopupField: Story = {
  render: () => ({
    props: { date: null },
    template: `
      <div style="width:300px;min-height:420px">
        <n-datepicker
          label="Delivery day"
          display="popup"
          hint="We deliver from Monday to Saturday."
          [(value)]="date"
        />
      </div>
    `,
  }),
};

export const LimitsAndBlockedDays: Story = {
  render: () => ({
    props: {
      date: new Date(2026, 11, 16),
      min: new Date(2026, 11, 7),
      max: new Date(2027, 0, 22),
      isWeekend: (date: Date) => date.getDay() === 0 || date.getDay() === 6,
    },
    template: `
      <n-datepicker
        label="Appointment"
        [min]="min"
        [max]="max"
        [disabledDates]="isWeekend"
        [(value)]="date"
      />
    `,
  }),
};
