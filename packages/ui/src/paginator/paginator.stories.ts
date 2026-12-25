import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NPaginator } from './paginator.component.js';

const meta: Meta<NPaginator> = {
  title: 'Data/Paginator',
  component: NPaginator,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NPaginator],
    }),
  ],
  args: {
    totalRecords: 1240,
    rows: 20,
    first: 40,
    rowsPerPageOptions: [10, 20, 50, 100],
    showFirstLast: true,
    showCurrentPageReport: true,
    showJumpToPage: true,
    compact: false,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NPaginator>;

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <div style="width: min(720px, 92vw);">
        <n-paginator
          [totalRecords]="totalRecords"
          [(rows)]="rows"
          [(first)]="first"
          [rowsPerPageOptions]="rowsPerPageOptions"
          [showFirstLast]="showFirstLast"
          [showCurrentPageReport]="showCurrentPageReport"
          [showJumpToPage]="showJumpToPage"
          [compact]="compact"
          [disabled]="disabled"
        />
      </div>
    `,
  }),
};

export const FullFeatured: Story = {
  render: Playground.render,
};

export const Disabled: Story = {
  render: Playground.render,
  args: { disabled: true },
};

export const Compact: Story = {
  render: () => ({
    props: { first: 20, rows: 10 },
    template: `
      <div style="width: min(520px, 92vw);">
        <n-paginator
          [totalRecords]="240"
          [(rows)]="rows"
          [(first)]="first"
          [compact]="true"
          currentPageReportTemplate="Page {currentPage} of {totalPages}"
        />
      </div>
    `,
  }),
};
