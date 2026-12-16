import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import {
  NCarousel,
  NCarouselItemTemplate,
} from './carousel.component.js';

const MODULES = [
  {
    badge: 'v0.3.0',
    title: '@neuralangular/angular-ssr',
    desc: 'Typed route rules, localized SWR caching & strict T1–T14 security invariants.',
    accent: '#4285f4',
  },
  {
    badge: 'v0.2.0',
    title: '@neuralangular/angular-ui',
    desc: '96 standalone Angular 22 primitives powered by --n-* tokens & Angular CDK.',
    accent: '#7b5cf6',
  },
  {
    badge: 'v0.2.0',
    title: '@neuralangular/angular-adapters',
    desc: 'Vercel Build Output API v3 emitter for Node 22/24/26 with secret scanning.',
    accent: '#06b6d4',
  },
  {
    badge: 'CLI',
    title: 'neural-verify --strict',
    desc: 'Zero-trust canary runtime verification proving zero secret leaks in browser bundles.',
    accent: '#58d68d',
  },
  {
    badge: 'IDE',
    title: 'Monaco Playground',
    desc: 'Interactive Angular 22 sandbox with live SSR header inspector & security labs.',
    accent: '#f43f5e',
  },
];

const meta: Meta<NCarousel> = {
  title: 'Media/Carousel',
  component: NCarousel,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NCarousel, NCarouselItemTemplate],
    }),
  ],
  args: {
    numVisible: 3,
    numScroll: 1,
    circular: true,
    showNavigators: true,
    showIndicators: true,
    showProgress: true,
    autoplayInterval: 0,
  },
};

export default meta;
type Story = StoryObj<NCarousel>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      items: MODULES,
    },
    template: `
      <div style="width: 740px; max-width: 100%;">
        <n-carousel
          [value]="items"
          [numVisible]="numVisible"
          [numScroll]="numScroll"
          [circular]="circular"
          [showNavigators]="showNavigators"
          [showIndicators]="showIndicators"
          [showProgress]="showProgress"
          [autoplayInterval]="autoplayInterval"
        >
          <ng-template nCarouselItem let-item>
            <div style="height: 170px; padding: 18px; border-radius: 14px; border: 1px solid var(--n-border-1); background: var(--n-surface-2); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box;">
              <span style="align-self: flex-start; font-family: var(--n-font-mono); font-size: 10.5px; padding: 3px 8px; border-radius: 999px; background: rgba(123,92,246,0.16); color: var(--n-color-primary-bright); border: 1px solid rgba(123,92,246,0.34);">
                {{ item.badge }}
              </span>
              <div>
                <div style="font-size: 14px; font-weight: 600; color: var(--n-text-1); margin-bottom: 6px;">{{ item.title }}</div>
                <div style="font-size: 12px; line-height: 1.5; color: var(--n-text-3);">{{ item.desc }}</div>
              </div>
            </div>
          </ng-template>
        </n-carousel>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
