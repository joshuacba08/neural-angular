import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Editable document surface for `<n-editor-root>`.
 * Renders static HTML during SSR, hydrates Tiptap (ProseMirror) in the browser,
 * and swaps instantaneously to a monospace Markdown Source editor in `sourceMode`.
 */
@Component({
  selector: 'n-editor-content',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-content-host',
  },
  template: `
    <div class="n-ed-canvas">
      <div
        #proseHost
        class="n-ed-wysiwyg"
        [hidden]="root.sourceMode()"
      >
        @if (!root.editor()) {
          <div class="n-ed-prosemirror n-ed-ssr-preview" [innerHTML]="root.ssrHtml()"></div>
        }
      </div>

      @if (root.sourceMode()) {
        <div class="n-ed-source-wrap">
          <div class="n-ed-source-banner">
            <span>{{ root.messages.sourceTitle }}</span>
            <span>{{ root.messages.sourceDescription }}</span>
          </div>
          <textarea
            class="n-ed-source-textarea"
            [value]="root.markdown()"
            [readOnly]="root.readOnly()"
            (input)="onSourceInput($event)"
            #source
            (keydown)="root.handleShortcut($event)"
            [attr.aria-label]="root.messages.sourceEditor"
            spellcheck="false"
          ></textarea>
        </div>
      }
    </div>
  `,
})
export class NEditorContent {
  protected readonly root = inject(NEditorRoot);
  private readonly destroyRef = inject(DestroyRef);
  private readonly proseHost = viewChild.required<ElementRef<HTMLDivElement>>('proseHost');

  private readonly source = viewChild<ElementRef<HTMLTextAreaElement>>('source');

  constructor() {
    // The document that had the focus is hidden now.
    effect(() => this.source()?.nativeElement.focus({ preventScroll: true }));

    effect(() => {
      const hostEl = this.proseHost().nativeElement;
      this.root.registerContentHost(hostEl);
    });

    this.destroyRef.onDestroy(() => {
      this.root.registerContentHost(null);
    });
  }

  protected onSourceInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement | null;
    if (target) {
      this.root.updateSourceMarkdown(target.value);
    }
  }
}
