import { Component, input } from '@angular/core';
import { NAvatar, NBadge, NButton, NCard } from '@neuralangular/angular-ui';
import {
  TestimonialsFilterModel,
  type TestimonialItem,
} from './testimonials.filter';
export * from './testimonials.filter';

@Component({
  selector: 'n-testimonials-grid',
  imports: [NAvatar, NBadge, NButton, NCard],
  styleUrl: '../shared/workspace.css',
  styles: `
    .quotes {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: 14px;
    }
    .quote-card {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 18px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      justify-content: space-between;
    }
    blockquote {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.65;
      color: var(--n-text-1);
    }
    .author {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--n-border-1);
    }
  `,
  templateUrl: './testimonials.html',
})
export class TestimonialsGrid {
  readonly items = input.required<readonly TestimonialItem[]>();
  readonly model = new TestimonialsFilterModel(this.items);
}
