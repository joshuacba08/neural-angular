import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  model,
  OnDestroy,
  output,
  PLATFORM_ID,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import type { OverlayRef } from '@angular/cdk/overlay';

import { openBottomSheet } from './bottom-sheet-overlay.js';
import type { NBottomSheetRef } from './bottom-sheet-ref.js';
import type { NBottomSheetConfig } from './bottom-sheet.types.js';

/**
 * Modal panel that rises from the bottom edge and fits its content. People can
 * drag it down to close it. Use it in a template with `[(visible)]`. To open
 * one from code use `NBottomSheetService`.
 */
@Component({
  selector: 'n-bottom-sheet',
  standalone: true,
  template: `
    <ng-template #content><ng-content /></ng-template>
    <ng-template #footer
      ><ng-content select="[nBottomSheetFooter]"
    /></ng-template>
  `,
  styles: [
    `
      :host {
        display: none;
      }
    `,
  ],
})
export class NBottomSheet implements OnDestroy {
  /** Two-way bound open state. */
  readonly visible = model(false);
  /** Title of the sheet. */
  readonly header = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly description = input<string | undefined>(undefined);
  /** Accessible name of a sheet without `header`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Shows the close button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Closes the sheet when the backdrop is pressed. */
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  /** Closes the sheet with the Escape key. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Shows a handle and lets people drag the sheet down to close it. */
  readonly dragToClose = input(true, { transform: booleanAttribute });
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when the sheet opens. */
  readonly show = output<void>();
  /** Emitted when the sheet closes. */
  readonly hide = output<void>();

  private readonly content =
    viewChild.required<TemplateRef<unknown>>('content');
  private readonly footer = viewChild.required<TemplateRef<unknown>>('footer');
  private readonly config = computed<NBottomSheetConfig>(() => ({
    header: this.header(),
    description: this.description(),
    ariaLabel: this.ariaLabel(),
    closable: this.closable(),
    dismissableMask: this.dismissableMask(),
    closeOnEscape: this.closeOnEscape(),
    dragToClose: this.dragToClose(),
    panelClass: this.panelClass(),
  }));
  private readonly injector = inject(Injector);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  /** Set while the sheet is open. */
  private ref: NBottomSheetRef | undefined;
  /** Outlives `ref` until the next opening, because of the exit animation. */
  private overlayRef: OverlayRef | undefined;
  private destroyed = false;

  constructor() {
    effect(() => {
      const visible = this.visible();
      if (!this.isBrowser) return;
      untracked(() => (visible ? this.open() : this.ref?.close()));
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.overlayRef?.dispose();
  }

  private open(): void {
    if (this.ref) return;
    // The content can only be in one sheet: drop one that is still leaving.
    this.overlayRef?.dispose();

    const { ref, overlayRef } = openBottomSheet(this.injector, {
      config: this.config,
      content: this.content(),
      footer: this.footer(),
    });
    this.ref = ref;
    this.overlayRef = overlayRef;
    this.show.emit();
    ref.afterClosed().subscribe(() => {
      this.ref = undefined;
      if (this.destroyed) return;
      this.visible.set(false);
      this.hide.emit();
    });
  }
}
