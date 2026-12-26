import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-nightly-rate',
  template: `<p>Average rate: {{ average() }} USD</p>`,
})
export class NightlyRate {
  readonly broken = input(false);

  protected readonly average = computed(() => {
    if (this.broken()) throw new Error('The rate widget failed to render');
    return 109;
  });
}
