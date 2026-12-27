import { Component } from '@angular/core';
import {
  NAvatar,
  NCard,
  NCardFooter,
  NCarousel,
  NCarouselItemTemplate,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'n-stories-panel',
  imports: [NAvatar, NCard, NCardFooter, NCarousel, NCarouselItemTemplate],
  styleUrl: '../shared/feature.css',
  template: `
    <aside data-n-theme="dark">
      <h2>From our community</h2>
      <n-carousel
        [value]="stories"
        [numVisible]="1"
        [showNavigators]="false"
        ariaLabel="Customer stories"
      >
        <ng-template nCarouselItem let-story>
          <n-card variant="secondary">
            <blockquote>“{{ story.quote }}”</blockquote>
            <n-card-footer>
              <n-avatar [name]="story.name" />
              <div>
                <strong>{{ story.name }}</strong
                ><br />{{ story.role }}
              </div>
            </n-card-footer>
          </n-card>
        </ng-template>
      </n-carousel>
    </aside>
  `,
})
export class StoriesPanel {
  readonly stories = [
    {
      name: 'Avery Lee',
      role: 'Product designer',
      quote:
        'Our whole team can see what shipped this week and what needs a decision. Monday planning takes fifteen minutes now.',
    },
    {
      name: 'Sam Patel',
      role: 'Engineering lead',
      quote:
        'I can follow a feature from its first sketch to the release notes without jumping between tabs.',
    },
    {
      name: 'Morgan Kim',
      role: 'Founder',
      quote:
        'Every project has a clear owner. We spend our weekly check-in talking about customers again.',
    },
  ];
}
