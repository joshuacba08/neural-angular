import { Component, input } from '@angular/core';
import type { Stay } from '../core/models';
import { StayCard } from './stay-card';

@Component({
  selector: 'app-nearby-stays',
  imports: [StayCard],
  template: `
    <h2>More in the same city</h2>
    <div class="grid">
      @for (stay of stays(); track stay.id) {
        <app-stay-card [stay]="stay" />
      } @empty {
        <p>This is the only stay we have here.</p>
      }
    </div>
  `,
})
export class NearbyStays {
  readonly stays = input.required<Stay[]>();
}
