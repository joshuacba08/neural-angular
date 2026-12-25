import { Component, computed, input } from '@angular/core';

import { matchRange } from './option-groups.js';

/** Text of a list with a search field. Marks the part that matches. */
@Component({
  selector: 'n-match-text',
  template: `{{ parts().before }}@if (parts().match) {<mark>{{ parts().match }}</mark>}{{ parts().after }}`,
  styles: [
    `
      mark {
        background: none;
        color: var(--n-color-primary-bright);
        font-weight: 600;
      }
    `,
  ],
})
export class NMatchText {
  /** Whole text. */
  readonly text = input.required<string>();
  /** Text of the search field. */
  readonly query = input('');

  protected readonly parts = computed(() => {
    const text = this.text();
    const [start, end] = matchRange(text, this.query()) ?? [0, 0];
    return {
      before: text.slice(0, start),
      match: text.slice(start, end),
      after: text.slice(end),
    };
  });
}
