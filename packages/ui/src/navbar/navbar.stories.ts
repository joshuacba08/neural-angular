import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { provideRouter, RouterLink } from '@angular/router';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NNavbar, NNavbarItem } from './navbar.component.js';

@Component({ template: '' })
class EmptyPage {}

const meta: Meta<NNavbar> = {
  title: 'Menu/Navbar',
  component: NNavbar,
  decorators: [
    moduleMetadata({
      imports: [NButton, NIcon, NNavbar, NNavbarItem, RouterLink],
    }),
    // The stories navigate in memory, so the URL of Storybook does not change.
    applicationConfig({
      providers: [
        provideRouter([{ path: '**', component: EmptyPage }]),
        provideLocationMocks(),
      ],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['line', 'pill'],
      table: { category: 'Inputs' },
    },
    align: {
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
      table: { category: 'Inputs' },
    },
    sticky: { control: 'boolean', table: { category: 'Inputs' } },
    bordered: { control: 'boolean', table: { category: 'Inputs' } },
    collapsible: { control: 'boolean', table: { category: 'Inputs' } },
    open: { control: 'boolean', table: { category: 'Inputs' } },
    ariaLabel: { control: 'text', table: { category: 'Inputs' } },
    menuLabel: { control: 'text', table: { category: 'Inputs' } },
  },
  args: {
    variant: 'line',
    align: 'start',
    sticky: false,
    bordered: true,
    collapsible: true,
    open: false,
    ariaLabel: 'Main navigation',
    menuLabel: 'Menu',
  },
};

export default meta;
type Story = StoryObj<NNavbar>;

const frame =
  'width:min(880px,92vw);min-height:180px;border:1px solid var(--n-border-2);border-radius:16px;overflow:hidden;background:var(--n-bg-canvas)';

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="${frame}">
        <n-navbar>
          <a nNavbarBrand routerLink="/"><n-icon name="sparkles" /> Neural</a>
          <a n-navbar-item routerLink="/">Home</a>
          <a n-navbar-item routerLink="/docs">Docs</a>
          <a n-navbar-item routerLink="/components" badge="New">Components</a>
          <a n-navbar-item routerLink="/blog">Blog</a>
          <div nNavbarEnd><n-button size="sm">Sign in</n-button></div>
        </n-navbar>
      </div>
    `,
  }),
};

export const Pill: Story = {
  render: () => ({
    template: `
      <div style="${frame}">
        <n-navbar variant="pill" align="center">
          <a nNavbarBrand routerLink="/">Neural</a>
          <a n-navbar-item routerLink="/" icon="home">Home</a>
          <a n-navbar-item routerLink="/search" icon="search">Search</a>
          <a n-navbar-item routerLink="/settings" icon="settings">Settings</a>
          <div nNavbarEnd><n-button size="sm" variant="ghost">Help</n-button></div>
        </n-navbar>
      </div>
    `,
  }),
};

export const Narrow: Story = {
  render: () => ({
    props: { open: true },
    template: `
      <div style="${frame};width:min(390px,92vw);min-height:320px">
        <n-navbar [(open)]="open">
          <a nNavbarBrand routerLink="/">Neural</a>
          <a n-navbar-item routerLink="/">Home</a>
          <a n-navbar-item routerLink="/docs">Docs</a>
          <a n-navbar-item routerLink="/components" badge="New">Components</a>
          <a n-navbar-item routerLink="/blog">Blog</a>
          <div nNavbarEnd><n-button size="sm">Sign in</n-button></div>
        </n-navbar>
      </div>
    `,
  }),
};

export const Buttons: Story = {
  render: () => ({
    props: { view: 'List', views: ['List', 'Board', 'Calendar'] },
    template: `
      <div style="${frame};min-height:0">
        <n-navbar variant="pill" ariaLabel="Views" [collapsible]="false">
          @for (name of views; track name) {
            <button type="button" n-navbar-item [active]="view === name" (click)="view = name">{{ name }}</button>
          }
          <button type="button" n-navbar-item disabled>Archive</button>
        </n-navbar>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="${frame}">
        <n-navbar [variant]="variant" [align]="align" [sticky]="sticky" [bordered]="bordered" [collapsible]="collapsible" [open]="open" [ariaLabel]="ariaLabel" [menuLabel]="menuLabel">
          <a nNavbarBrand routerLink="/">Neural</a>
          <a n-navbar-item routerLink="/">Home</a>
          <a n-navbar-item routerLink="/docs">Docs</a>
          <a n-navbar-item routerLink="/blog">Blog</a>
          <div nNavbarEnd><n-button size="sm">Sign in</n-button></div>
        </n-navbar>
      </div>
    `,
  }),
};
