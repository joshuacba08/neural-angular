import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NDivider } from '../divider/divider.component.js';
import { NInput } from '../input/input.component.js';
import { NLoginButton } from './login-button.component.js';
import type { NLoginProvider } from './login-button.types.js';

const providers: NLoginProvider[] = [
  'email',
  'google',
  'github',
  'apple',
  'microsoft',
  'facebook',
  'x',
  'linkedin',
  'slack',
  'amazon',
  'claude',
];

const meta: Meta<NLoginButton> = {
  title: 'Components/Login Button',
  component: NLoginButton,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({ imports: [NButton, NDivider, NInput, NLoginButton] }),
  ],
  argTypes: {
    provider: { control: 'select', options: providers },
    variant: { control: 'select', options: ['brand', 'neutral'] },
    size: { control: 'select', options: ['sm', 'md', 'lg', 'xl'] },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    iconOnly: { control: 'boolean' },
    ariaLabel: { control: 'text' },
  },
  args: {
    provider: 'google',
    variant: 'brand',
    size: 'md',
    disabled: false,
    loading: false,
    fullWidth: false,
    iconOnly: false,
    ariaLabel: null,
  },
};

export default meta;

type Story = StoryObj<NLoginButton>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-login-button
        [provider]="provider"
        [variant]="variant"
        [size]="size"
        [disabled]="disabled"
        [loading]="loading"
        [fullWidth]="fullWidth"
        [iconOnly]="iconOnly"
        [ariaLabel]="ariaLabel"
      />
    `,
  }),
};

export const Providers: Story = {
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;width:min(520px,90vw)">
        <n-login-button provider="email" fullWidth />
        <n-login-button provider="google" fullWidth />
        <n-login-button provider="github" fullWidth />
        <n-login-button provider="apple" fullWidth />
        <n-login-button provider="microsoft" fullWidth />
        <n-login-button provider="facebook" fullWidth />
        <n-login-button provider="x" fullWidth />
        <n-login-button provider="linkedin" fullWidth />
        <n-login-button provider="slack" fullWidth />
        <n-login-button provider="amazon" fullWidth />
        <n-login-button provider="claude" fullWidth />
      </div>
    `,
  }),
};

export const Neutral: Story = {
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;width:min(520px,90vw)">
        <n-login-button provider="google" variant="neutral" fullWidth />
        <n-login-button provider="github" variant="neutral" fullWidth />
        <n-login-button provider="microsoft" variant="neutral" fullWidth />
        <n-login-button provider="linkedin" variant="neutral" fullWidth />
      </div>
    `,
  }),
};

export const Claude: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-login-button provider="claude" />
        <n-login-button provider="claude" variant="neutral" />
        <n-login-button provider="claude" size="lg">Sign up with Claude</n-login-button>
      </div>
    `,
  }),
};

export const IconOnly: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-login-button provider="google" iconOnly />
        <n-login-button provider="github" iconOnly />
        <n-login-button provider="apple" iconOnly />
        <n-login-button provider="facebook" iconOnly />
        <n-login-button provider="slack" variant="neutral" iconOnly />
      </div>
    `,
  }),
};

export const CustomText: Story = {
  render: () => ({
    template: `
      <div class="n-story-row">
        <n-login-button provider="google">Sign up with Google</n-login-button>
        <n-login-button provider="github">Link your GitHub account</n-login-button>
      </div>
    `,
  }),
};

export const SignInForm: Story = {
  render: () => {
    const pending = signal<NLoginProvider | null>(null);
    return {
      props: {
        pending,
        signIn: (provider: NLoginProvider) => {
          pending.set(provider);
          setTimeout(() => pending.set(null), 2000);
        },
      },
      template: `
        <div style="display:grid;gap:12px;width:min(340px,90vw)">
          <n-login-button
            provider="google"
            size="lg"
            fullWidth
            [loading]="pending() === 'google'"
            [disabled]="pending() !== null && pending() !== 'google'"
            (click)="signIn('google')"
          />
          <n-login-button
            provider="github"
            size="lg"
            fullWidth
            [loading]="pending() === 'github'"
            [disabled]="pending() !== null && pending() !== 'github'"
            (click)="signIn('github')"
          />
          <n-divider>or</n-divider>
          <n-input label="Email" type="email" autocomplete="email" />
          <n-button size="lg" fullWidth [disabled]="pending() !== null">Continue</n-button>
        </div>
      `,
    };
  },
};
