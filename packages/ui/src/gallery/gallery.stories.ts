import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NGallery } from './gallery.component.js';
import type { NGalleryItem } from './gallery.types.js';

const GALLERY_ITEMS: NGalleryItem[] = [
  {
    src: '/brand/showcase/alpine-twilight.jpg',
    alt: 'Milky Way over snow-covered alpine peaks at twilight',
    title: 'Alpine Milky Way Observatory',
    description: 'Long-exposure astrophotography enhanced with neural low-light denoising.',
    meta: '4K · ASTRO HDR',
  },
  {
    src: '/brand/showcase/aurora-iceland.jpg',
    alt: 'Violet and emerald Aurora Borealis above snowy Icelandic mountains',
    title: 'Arctic Aurora Borealis',
    description: 'High-ISO spectral color reconstruction with zero chromatic banding.',
    meta: 'ISO 800 · RAW',
  },
  {
    src: '/brand/showcase/orbital-earth-network.jpg',
    alt: 'Earth city lights illuminated from low Earth orbit at night',
    title: 'Orbital Edge Mesh View',
    description: 'Nighttime planetary horizon captured from low Earth orbit.',
    meta: 'ORBIT · 60FPS',
  },
  {
    src: '/brand/showcase/neural-abstract-glass.jpg',
    alt: 'Iridescent violet and cyan fluid glass 3D abstract render',
    title: 'Generative Neural Glass',
    description: 'Physically-based dispersion shaders rendered with Neural UI tokens.',
    meta: '3D · PBR',
  },
  {
    src: '/brand/showcase/yosemite-reflection.jpg',
    alt: 'Misty sunrise reflection over Yosemite Valley river and cliffs',
    title: 'Yosemite Valley First Light',
    description: 'Warm atmospheric scattering and balanced shadow recovery.',
    meta: '12-BIT · DNG',
  },
];

const meta: Meta<NGallery> = {
  title: 'Media/Gallery',
  component: NGallery,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NGallery],
    }),
  ],
  args: {
    items: GALLERY_ITEMS,
    thumbnailsPosition: 'bottom',
    showThumbnails: true,
    showItemNavigators: true,
    showCaption: true,
    zoomable: true,
    fullscreenCapable: true,
  },
};

export default meta;
type Story = StoryObj<NGallery>;

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <div style="width: 640px; max-width: 100%;">
        <n-gallery
          [items]="items"
          [thumbnailsPosition]="thumbnailsPosition"
          [showThumbnails]="showThumbnails"
          [showItemNavigators]="showItemNavigators"
          [showCaption]="showCaption"
          [zoomable]="zoomable"
          [fullscreenCapable]="fullscreenCapable"
        />
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
