import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NIcon } from '../icon/icon.component.js';
import { NIconField } from './icon-field.component.js';
import { NInputIcon } from './input-icon.directive.js';

const meta: Meta<NIconField> = {
  title: 'Forms/IconField',
  component: NIconField,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NIconField, NInputIcon, NIcon],
    }),
  ],
};

export default meta;
type Story = StoryObj<NIconField>;

export const Playground: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 14px; width: 340px;">
        <n-icon-field>
          <span nInputIcon position="prefix">
            <n-icon name="search" size="sm" aria-hidden="true" />
          </span>
          <input type="text" placeholder="Search deployments..." aria-label="Search deployments" />
        </n-icon-field>

        <n-icon-field>
          <span nInputIcon position="prefix">
            <n-icon name="mail" size="sm" aria-hidden="true" />
          </span>
          <input type="email" value="ops@neuralangular.dev" aria-label="Operations email" />
          <span nInputIcon position="suffix">
            <n-icon name="circle-check" size="sm" aria-hidden="true" />
          </span>
        </n-icon-field>
      </div>
    `,
  }),
};

export const SuffixButton: Story = {
  render: () => ({
    props: { query: 'neural-ops' },
    template: `
      <div style="width: 340px;">
        <n-icon-field>
          <span nInputIcon>
            <n-icon name="search" size="sm" aria-hidden="true" />
          </span>
          <input
            #field
            type="text"
            aria-label="Search workspaces"
            [value]="query"
            (input)="query = field.value"
          />
          @if (query) {
            <button
              nInputIcon
              position="suffix"
              type="button"
              aria-label="Clear search"
              (click)="query = ''; field.focus()"
            >
              <n-icon name="x" size="sm" aria-hidden="true" />
            </button>
          }
        </n-icon-field>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
