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
            <span>MARKDOWN SOURCE · BIDIRECTIONAL SYNC</span>
            <span>Switch back to WYSIWYG to preview formatted blocks</span>
          </div>
          <textarea
            class="n-ed-source-textarea"
            [value]="root.markdown()"
            [readOnly]="root.readOnly()"
            (input)="onSourceInput($event)"
            aria-label="Markdown source editor"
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

  constructor() {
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
