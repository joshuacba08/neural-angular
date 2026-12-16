import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NGallery } from './gallery.component.js';
import type { NGalleryItem } from './gallery.types.js';

function svgCard(title: string, subtitle: string, c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="#0d0e1a" />
    <circle cx="620" cy="120" r="190" fill="url(#g)" opacity="0.28" />
    <circle cx="190" cy="360" r="160" fill="url(#g)" opacity="0.18" />
    <rect x="64" y="88" width="672" height="274" rx="22" fill="rgba(20,21,36,0.78)" stroke="${c1}" stroke-opacity="0.45" stroke-width="2" />
    <text x="108" y="196" fill="#ffffff" font-family="sans-serif" font-size="38" font-weight="700">${title}</text>
    <text x="108" y="246" fill="#a8b3cf" font-family="monospace" font-size="20">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const GALLERY_ITEMS: NGalleryItem[] = [
  {
    src: svgCard('Edge SSR Topology', 'iad1 · fra1 · hnd1 · 12ms p95', '#4285f4', '#7b5cf6'),
    alt: 'Edge SSR Topology visualization',
    title: 'Multi-Region SSR Topology',
    description: 'Localized Vercel Edge cache promotion across 3 continents.',
    meta: '1600×900 · SVG',
  },
  {
    src: svgCard('Canary Security Probe', 'T1–T14 Zero Secret Leaks Verified', '#7b5cf6', '#f43f5e'),
    alt: 'Canary Security Probe diagram',
    title: 'Canary Runtime Verification',
    description: 'Automated secret boundary check before every production release.',
    meta: 'STRICT · PASS',
  },
  {
    src: svgCard('Design Token Matrix', '128 --n-* CSS Custom Properties', '#06b6d4', '#58d68d'),
    alt: 'Design Token Matrix preview',
    title: 'Neural Design Token Engine',
    description: 'Zero-Tailwind lock-in with scoped light & dark token layers.',
    meta: 'v0.2.0 · AA/AAA',
  },
  {
    src: svgCard('Virtual DOM Engine', '10,000 Rows · 99.9% Pruned', '#34a853', '#4285f4'),
    alt: 'Virtual DOM Engine telemetry',
    title: 'O(1) Virtual Scroller',
    description: 'SSR-deterministic initial slicing with GPU translate3d windowing.',
    meta: '60 FPS · O(1)',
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
      <div style="width: 620px; max-width: 100%;">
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
