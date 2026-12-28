import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NIcon } from '../icon/icon.component.js';
import { NButton } from './button.component.js';

const meta: Meta<NButton> = {
  title: 'Components/Button',
  component: NButton,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NButton, NIcon],
    }),
  ],
  argTypes: {
    variant: {
      description: 'Visual treatment of the button.',
      control: 'select',
      table: {
        category: 'Appearance',
        type: { summary: 'NButtonVariant' },
        defaultValue: { summary: 'primary' },
      },
      options: [
        'primary',
        'gemini',
        'accent',
        'danger',
        'outline',
        'outline-gemini',
        'tonal',
        'tonal-violet',
        'ghost',
        'secondary',
        'neutral',
      ],
    },
    size: {
      description: 'Button height and horizontal padding.',
      control: 'select',
      table: {
        category: 'Appearance',
        type: { summary: "'sm' | 'md' | 'lg' | 'xl'" },
        defaultValue: { summary: 'md' },
      },
      options: ['sm', 'md', 'lg', 'xl'],
    },
    href: {
      description: 'Turns the button into a link to this address.',
      control: 'text',
      table: {
        category: 'Behavior',
        type: { summary: 'string' },
        defaultValue: { summary: 'undefined' },
      },
    },
    target: {
      description: 'Where the link opens, such as `_blank` for a new tab.',
      control: 'text',
      table: {
        category: 'Behavior',
        type: { summary: 'string' },
        defaultValue: { summary: 'undefined' },
      },
    },
    type: {
      description: 'Native button type attribute. Links ignore it.',
      control: 'select',
      table: {
        category: 'Behavior',
        type: { summary: "'button' | 'submit' | 'reset'" },
        defaultValue: { summary: 'button' },
      },
      options: ['button', 'submit', 'reset'],
    },
    disabled: {
      description: 'Disables user interaction.',
      control: 'boolean',
      table: {
        category: 'State',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    loading: {
      description: 'Shows a spinner and ignores presses. The button keeps the focus.',
      control: 'boolean',
      table: {
        category: 'State',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    fullWidth: {
      description: 'Expands the button to the full container width.',
      control: 'boolean',
      table: {
        category: 'Layout',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    iconOnly: {
      description: 'Renders a circular icon button. Pair with ariaLabel.',
      control: 'boolean',
      table: {
        category: 'Layout',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    ripple: {
      description: 'Draws a wave where the button is pressed.',
      control: 'boolean',
      table: {
        category: 'Behavior',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'true' },
      },
    },
    selected: {
      description: 'Turns the button into a toggle and says if it is on.',
      control: 'boolean',
      table: {
        category: 'State',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'undefined' },
      },
    },
    expressive: {
      description: 'Rounds the corners less, with a spring, while it is pressed or selected.',
      control: 'boolean',
      table: {
        category: 'Appearance',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    ariaLabel: {
      description: 'Accessible name, needed when the button only has an icon.',
      control: 'text',
      table: {
        category: 'Accessibility',
        type: { summary: 'string | null' },
        defaultValue: { summary: 'null' },
      },
    },
  },
  args: {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
    fullWidth: false,
    iconOnly: false,
    ripple: true,
  },
};

export default meta;

type Story = StoryObj<NButton>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-button
        [variant]="variant"
        [size]="size"
        [type]="type"
        [href]="href || undefined"
        [target]="target || undefined"
        [disabled]="disabled"
        [loading]="loading"
        [fullWidth]="fullWidth"
        [iconOnly]="iconOnly"
        [ripple]="ripple"
        [selected]="selected"
        [expressive]="expressive"
        [ariaLabel]="iconOnly ? 'Save changes' : null"
      >
        @if (iconOnly) {
          <n-icon name="check" size="sm" />
        } @else {
          Save changes
        }
      </n-button>
    `,
  }),
};

export const Basic: Story = {
  render: () => ({
    template: `<n-button>Save changes</n-button>`,
  }),
};

export const GradientFilled: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button variant="primary">primary</n-button>
        <n-button variant="gemini">gemini</n-button>
        <n-button variant="accent">accent</n-button>
        <n-button variant="danger">danger</n-button>
      </div>
    `,
  }),
};

export const OutlinedTonalGhost: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button variant="outline">outline</n-button>
        <n-button variant="outline-gemini">outline-gemini</n-button>
        <n-button variant="tonal">tonal</n-button>
        <n-button variant="tonal-violet">tonal-violet</n-button>
        <n-button variant="ghost">ghost</n-button>
        <n-button variant="secondary">secondary</n-button>
        <n-button variant="neutral">neutral</n-button>
      </div>
    `,
  }),
};

export const Ripple: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button size="lg">Press and hold</n-button>
        <n-button variant="tonal" size="lg">Press and hold</n-button>
        <n-button variant="neutral" size="lg" [ripple]="false">No ripple</n-button>
      </div>
    `,
  }),
};

export const Toggle: Story = {
  render: () => {
    const on = signal(true);
    return {
      props: { on },
      template: `
        <div class="n-story-row">
          <n-button variant="secondary" [selected]="on()" (click)="on.set(!on())">Pin</n-button>
          <n-button variant="tonal" [selected]="on()" (click)="on.set(!on())">Pin</n-button>
          <n-button variant="outline" expressive [selected]="on()" (click)="on.set(!on())">Pin</n-button>
        </div>
      `,
    };
  },
};

export const Links: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button href="https://angular.dev">Read the docs</n-button>
        <n-button variant="outline" href="https://angular.dev" target="_blank">
          Open in a new tab
          <n-icon name="external-link" size="sm" />
        </n-button>
      </div>
    `,
  }),
};

export const CustomColors: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button
          variant="neutral"
          style="--n-button-background: #5865f2; --n-button-color: #fff; --n-button-border-color: transparent"
        >
          <n-icon name="users" size="sm" />
          Join the community
        </n-button>
        <n-button
          variant="neutral"
          style="--n-button-background: #fee502; --n-button-color: #181600; --n-button-border-color: #f1d800"
        >
          Upgrade plan
        </n-button>
      </div>
    `,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button size="sm">sm</n-button>
        <n-button size="md">md</n-button>
        <n-button size="lg">lg</n-button>
        <n-button size="xl">xl</n-button>
      </div>
    `,
  }),
};

export const IconButtons: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button size="sm" iconOnly ariaLabel="Add">
          <n-icon name="plus" size="sm" />
        </n-button>
        <n-button variant="outline" iconOnly ariaLabel="Information">
          <n-icon name="info" size="md" />
        </n-button>
        <n-button variant="neutral" iconOnly ariaLabel="Settings">
          <n-icon name="settings" size="md" />
        </n-button>
        <n-button variant="tonal-violet" size="lg" iconOnly ariaLabel="Next">
          <n-icon name="arrow-right" size="lg" />
        </n-button>
      </div>
    `,
  }),
};

export const WithIcon: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button variant="gemini">
          <n-icon name="sparkles" size="sm" />
          Generate
        </n-button>
        <n-button variant="ghost">
          Continue
          <n-icon name="arrow-right" size="sm" />
        </n-button>
      </div>
    `,
  }),
};

export const FullWidthCtas: Story = {
  render: () => ({
    template: `
      <div class="n-button-cta-stack">
        <n-button variant="gemini" size="lg" fullWidth>
          <n-icon name="sparkles" size="sm" />
          Start with Neural AI
        </n-button>
        <n-button variant="outline-gemini" size="lg" fullWidth>
          See the plans
        </n-button>
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-button>Enabled</n-button>
        <n-button loading>Loading</n-button>
        <n-button disabled>Disabled</n-button>
      </div>
    `,
  }),
};

export const SaveWithLoading: Story = {
  render: () => {
    const saving = signal(false);
    return {
      props: {
        saving,
        save: () => {
          saving.set(true);
          setTimeout(() => saving.set(false), 2000);
        },
      },
      template: `
        <n-button [loading]="saving()" (click)="save()">
          Save changes
        </n-button>
      `,
    };
  },
};
