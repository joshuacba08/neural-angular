import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NCarousel, NCarouselItemTemplate } from './carousel.component.js';

const SHOWCASE_SLIDES = [
  {
    image: '/brand/showcase/aurora-iceland.jpg',
    tag: 'AI VISION · 4K',
    title: 'Aurora Borealis — Tromsø',
    subtitle: 'Low-light denoising & spectral preservation',
  },
  {
    image: '/brand/showcase/orbital-earth-network.jpg',
    tag: 'EDGE TOPOLOGY',
    title: 'Global Orbital Mesh',
    subtitle: 'Sub-15ms localized SSR across 38 regions',
  },
  {
    image: '/brand/showcase/alpine-twilight.jpg',
    tag: 'ASTRO · HDR',
    title: 'Milky Way Over Alpine Ridge',
    subtitle: 'Dynamic range tone-mapping pipeline',
  },
  {
    image: '/brand/showcase/neural-abstract-glass.jpg',
    tag: 'GENERATIVE 3D',
    title: 'Chromatic Glass Surface',
    subtitle: 'Procedural shader material synthesis',
  },
  {
    image: '/brand/showcase/yosemite-reflection.jpg',
    tag: 'CINEMA · RAW',
    title: 'Yosemite Valley Dawn',
    subtitle: 'Atmospheric depth & color calibration',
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
      items: SHOWCASE_SLIDES,
    },
    template: `
      <div style="width: 780px; max-width: 100%;">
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
            <article style="position: relative; height: 224px; border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.12); background: var(--n-surface-2); box-shadow: 0 12px 28px rgba(0,0,0,0.38);">
              <img
                [src]="item.image"
                [alt]="item.title"
                style="width: 100%; height: 100%; object-fit: cover; display: block;"
              />
              <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,8,18,0.12) 0%, rgba(8,8,18,0.08) 42%, rgba(8,8,18,0.88) 100%);"></div>
              <span style="position: absolute; top: 12px; left: 12px; font-family: var(--n-font-mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.06em; padding: 3px 8px; border-radius: 999px; background: rgba(10,10,22,0.68); border: 1px solid rgba(255,255,255,0.18); color: #e2e8ff; backdrop-filter: blur(8px);">
                {{ item.tag }}
              </span>
              <div style="position: absolute; left: 14px; right: 14px; bottom: 13px;">
                <div style="font-size: 14px; font-weight: 600; color: #ffffff; letter-spacing: -0.01em;">{{ item.title }}</div>
                <div style="font-size: 11.5px; color: rgba(255,255,255,0.74); margin-top: 2px;">{{ item.subtitle }}</div>
              </div>
            </article>
          </ng-template>
        </n-carousel>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};

export const Responsive: Story = {
  render: () => ({
    props: {
      items: ['One', 'Two', 'Three', 'Four', 'Five', 'Six'],
      options: [
        { breakpoint: '600px', numVisible: 1 },
        { breakpoint: '900px', numVisible: 2 },
      ],
    },
    template: `
      <div style="width: 780px; max-width: 100%;">
        <n-carousel
          [value]="items"
          [numVisible]="3"
          [responsiveOptions]="options"
          showProgress
        />
      </div>
    `,
  }),
};
