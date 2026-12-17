import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Notion-style left block handle (`+` and `⋮⋮`) that follows the hovered top-level block.
 * Supports drag-and-drop block reordering, 1-click `+` Slash insert below, and an accessible
 * block actions popover (Move Up, Move Down, Duplicate, Delete).
 */
@Component({
  selector: 'n-editor-block-handle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.blockHandleState().visible && !root.sourceMode() && !root.readOnly()) {
      <div
        class="n-ed-block-handle"
        [style.top.px]="root.blockHandleState().top"
        [style.left.px]="root.blockHandleState().left"
        (mouseenter)="root.holdBlockHandle(true)"
        (mouseleave)="root.holdBlockHandle(false)"
      >
        <button
          type="button"
          class="n-ed-bh-btn"
          title="Add block below (/)"
          aria-label="Add block below"
          (mousedown)="$event.preventDefault()"
          (click)="root.insertBlockBelow(root.blockHandleState().blockIndex)"
        >
          +
        </button>
        <button
          type="button"
          class="n-ed-bh-btn n-ed-bh-drag"
          draggable="true"
          title="Drag to reorder, or click for block actions"
          aria-label="Block actions or drag to reorder"
          [attr.aria-expanded]="root.blockHandleState().menuOpen"
          (dragstart)="onDragStart($event)"
          (dragend)="root.endBlockDrag()"
          (click)="root.toggleBlockHandleMenu()"
        >
          ⋮⋮
        </button>

        @if (root.blockHandleState().menuOpen) {
          <div class="n-ed-block-menu" role="menu" aria-label="Block actions">
            <button
              type="button"
              role="menuitem"
              class="n-ed-bm-item"
              [disabled]="!root.blockHandleState().canMoveUp"
              (click)="root.moveActiveBlock(-1)"
            >
              <span>↑ Move up</span>
            </button>
            <button
              type="button"
              role="menuitem"
              class="n-ed-bm-item"
              [disabled]="!root.blockHandleState().canMoveDown"
              (click)="root.moveActiveBlock(1)"
            >
              <span>↓ Move down</span>
            </button>
            <button
              type="button"
              role="menuitem"
              class="n-ed-bm-item"
              (click)="root.duplicateActiveBlock()"
            >
              <span>⧉ Duplicate</span>
            </button>
            <button
              type="button"
              role="menuitem"
              class="n-ed-bm-item n-ed-bm-item--danger"
              (click)="root.deleteActiveBlock()"
            >
              <span>✕ Delete</span>
            </button>
          </div>
        }
      </div>
    }
  `,
})
export class NEditorBlockHandle {
  protected readonly root = inject(NEditorRoot);

  protected onDragStart(event: DragEvent): void {
    const idx = this.root.blockHandleState().blockIndex;
    event.dataTransfer?.setData('application/x-neural-editor-block', String(idx));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.root.startBlockDrag(idx);
  }
}
