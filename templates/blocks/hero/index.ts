import { Component, input, output } from '@angular/core';
import { NBadge, NButton, NCard } from '@neuralangular/angular-ui';
import { HeroController, type HeroHighlight } from './hero.controller';
export * from './hero.controller';

@Component({
  selector: 'n-hero-section',
  imports: [NBadge, NButton, NCard],
  styleUrl: '../shared/workspace.css',
  styles: `
    .hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
      gap: 24px;
      align-items: stretch;
    }
    .copy {
      display: flex;
      flex-direction: column;
      gap: 14px;
      align-items: flex-start;
      justify-content: center;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      font-weight: 600;
      color: var(--n-text-1);
      padding: 5px 12px;
      border-radius: 99px;
      border: 1px solid var(--n-border-1);
    }
    .copy h1 {
      font-size: clamp(28px, 4.4cqi, 40px);
      font-weight: 800;
      letter-spacing: -0.045em;
      line-height: 1.08;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      width: 100%;
      padding-top: 16px;
      border-top: 1px solid var(--n-border-1);
    }
    .metrics strong {
      display: block;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      color: var(--n-text-1);
    }
    .preview-card {
      position: relative;
      border-radius: 16px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 26%, var(--n-border-1));
      background: color-mix(in srgb, var(--n-text-1) 2%, transparent);
      box-shadow: 0 20px 44px -22px rgba(0, 0, 0, 0.45);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 300px;
    }
    :host-context([data-n-theme='light']) .preview-card {
      background: #ffffff;
      box-shadow: 0 12px 28px -14px rgba(15, 23, 42, 0.14);
    }
    .preview-media {
      position: relative;
      height: 148px;
      overflow: hidden;
      border-bottom: 1px solid var(--n-border-1);
    }
    .preview-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.5s cubic-bezier(0.2, 0, 0, 1);
    }
    .preview-card:hover .preview-media img {
      transform: scale(1.05);
    }
    .preview-media::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(6, 6, 14, 0.72), transparent 60%);
    }
    .media-caption {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 10px;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #fff;
      font-size: 12px;
      font-weight: 600;
    }
    .preview-body {
      padding: 14px 16px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .metric-val {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.04em;
      color: var(--n-color-primary);
    }
    @container (max-width: 600px) {
      .hero-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './hero.html',
})
export class HeroSection {
  readonly eyebrow = input('Neural Angular · v22 Ecosystem');
  readonly headline = input('Ship production Angular interfaces twice as fast');
  readonly subtitle = input(
    'Composable UI primitives, typed Signal state managers and editorial design tokens built for teams who care about craft.',
  );
  readonly highlights = input.required<readonly HeroHighlight[]>();
  readonly primaryAction = output<void>();
  readonly secondaryAction = output<void>();

  readonly controller = new HeroController(this.highlights);
}
