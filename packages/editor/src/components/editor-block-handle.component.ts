import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  untracked,
  viewChild,
} from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Handle next to the block under the pointer: adds a block, drags it, or opens its
 * actions. With the keyboard, Alt+Shift+Up and Alt+Shift+Down move the active block.
 */
@Component({
  selector: 'n-editor-block-handle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:pointerdown)': 'onOutsidePress($event)' },
  template: `
    @let text = root.messages;
    @let handle = root.blockHandleState();
    @if (handle.visible && root.canEdit()) {
      <div
        class="n-ed-block-handle"
        [style.top.px]="handle.top"
        [style.left.px]="handle.left"
        (mouseenter)="root.holdBlockHandle(true)"
        (mouseleave)="root.holdBlockHandle(false)"
      >
        <button
          type="button"
          class="n-ed-bh-btn"
          [title]="text.addBlockBelow"
          [attr.aria-label]="text.addBlockBelow"
          (mousedown)="$event.preventDefault()"
          (click)="root.insertBlockBelow(handle.blockIndex)"
        >+</button>
        <button
          #trigger
          type="button"
          class="n-ed-bh-btn n-ed-bh-drag"
          draggable="true"
          aria-haspopup="menu"
          [title]="text.blockActions"
          [attr.aria-label]="text.blockActions"
          [attr.aria-expanded]="handle.menuOpen"
          (dragstart)="onDragStart($event)"
          (dragend)="root.endBlockDrag()"
          (click)="root.toggleBlockHandleMenu()"
        >⋮⋮</button>

        @if (handle.menuOpen) {
          <div #menu class="n-ed-block-menu" role="menu" [attr.aria-label]="text.blockActions" (keydown)="onMenuKey($event)">
            <button type="button" role="menuitem" tabindex="-1" class="n-ed-bm-item" [disabled]="!handle.canMoveUp" (click)="root.moveActiveBlock(-1)">↑ {{ text.moveUp }}</button>
            <button type="button" role="menuitem" tabindex="-1" class="n-ed-bm-item" [disabled]="!handle.canMoveDown" (click)="root.moveActiveBlock(1)">↓ {{ text.moveDown }}</button>
            <button type="button" role="menuitem" tabindex="-1" class="n-ed-bm-item" (click)="root.duplicateActiveBlock()">⧉ {{ text.duplicate }}</button>
            <button type="button" role="menuitem" tabindex="-1" class="n-ed-bm-item n-ed-bm-item--danger" (click)="root.deleteActiveBlock()">✕ {{ text.delete }}</button>
          </div>
        }
      </div>
    }
    @if (root.dropIndicator(); as line) {
      <div
        class="n-ed-drop-line"
        aria-hidden="true"
        [style.top.px]="line.top"
        [style.left.px]="line.left"
        [style.width.px]="line.width"
      ></div>
    }
  `,
})
export class NEditorBlockHandle {
  protected readonly root = inject(NEditorRoot);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');

  constructor() {
    effect(() => {
      const menu = this.menu()?.nativeElement;
      if (menu) untracked(() => menu.querySelector<HTMLElement>('button:enabled')?.focus());
    });
  }

  protected onOutsidePress(event: Event): void {
    if (!this.root.blockHandleState().menuOpen) return;
    if (!this.host.contains(event.target as Node)) this.root.toggleBlockHandleMenu();
  }

  protected onMenuKey(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      this.root.toggleBlockHandleMenu();
      this.trigger()?.nativeElement.focus();
      return;
    }
    const items = Array.from(
      this.menu()?.nativeElement.querySelectorAll<HTMLElement>('button:enabled') ?? [],
    );
    const index = items.indexOf(event.target as HTMLElement);
    const last = items.length - 1;
    const next = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index <= 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next]?.focus();
  }

  protected onDragStart(event: DragEvent): void {
    const idx = this.root.blockHandleState().blockIndex;
    event.dataTransfer?.setData('application/x-neural-editor-block', String(idx));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.root.startBlockDrag(idx);
  }
}
