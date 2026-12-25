import { Component } from '@angular/core';

/** Text or icon attached to a field in an `n-input-group`. */
@Component({
  selector: 'n-input-group-addon',
  standalone: true,
  template: `
    <div class="n-input-group-addon">
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        align-items: stretch;
      }

      .n-input-group-addon {
        display: flex;
        align-items: center;
        padding: 0 var(--n-space-3, 12px);
        background: var(--n-surface-3);
        border: 1px solid var(--n-field-border);
        color: var(--n-text-2);
        font-size: var(--n-font-size-13);
        white-space: nowrap;
        box-sizing: border-box;
      }
    `,
  ],
})
export class NInputGroupAddon {}
