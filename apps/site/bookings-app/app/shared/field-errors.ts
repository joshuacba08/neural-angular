import { Component, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

// #region errors
@Component({
  selector: 'app-field-errors',
  template: `
    @let state = field()();
    <div class="errors" role="status">
      @if (state.touched()) {
        @for (error of state.errors(); track $index) {
          <p>{{ error.message }}</p>
        }
      }
    </div>
  `,
})
export class FieldErrors {
  readonly field = input.required<FieldTree<string> | FieldTree<number>>();
}
// #endregion
