import { Directive, TemplateRef, inject } from '@angular/core';

/** Template for each item of an `n-data-view` in the grid layout. */
@Directive({
  selector: '[nGridItem]',
  standalone: true,
})
export class NGridItem {
  readonly templateRef = inject(TemplateRef);
}

/** Template for each item of an `n-data-view` in the list layout. */
@Directive({
  selector: '[nListItem]',
  standalone: true,
})
export class NListItem {
  readonly templateRef = inject(TemplateRef);
}
