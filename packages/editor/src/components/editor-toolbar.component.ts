import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { type EditorAction, runEditorAction } from './editor-actions.js';
import { NEditorRoot } from './editor-root.component.js';
import { NEditorToolbarKeys } from './toolbar-keys.directive.js';

interface ToolbarButton {
  action: EditorAction | 'link' | 'image';
  /** Text on the button. */
  text: string;
  /** Name for the tooltip and for screen readers. */
  label: string;
  keys?: string;
  /** Mark or node that turns the button on. */
  active?: string;
  attrs?: Record<string, unknown>;
  style?: string;
}

/** Classic formatting toolbar. `mode="classic"` shows it. */
@Component({
  selector: 'n-editor-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NEditorToolbarKeys],
  host: {
    class: 'n-ed-toolbar',
    role: 'toolbar',
    '[attr.aria-label]': 'root.messages.toolbar',
  },
  template: `
    @for (group of groups; track $index) {
      @if ($index > 0) {
        <span class="n-ed-tb-sep" aria-hidden="true"></span>
      }
      <div class="n-ed-tb-group">
        @for (item of group; track item.action) {
          <button
            type="button"
            class="n-ed-tb-btn"
            [class.is-active]="isActive(item)"
            [style]="item.style ?? ''"
            [title]="item.keys ? item.label + ' (' + item.keys + ')' : item.label"
            [attr.aria-label]="item.label"
            [attr.aria-pressed]="item.active ? isActive(item) : null"
            [attr.aria-disabled]="root.canEdit() ? null : true"
            (mousedown)="$event.preventDefault()"
            (click)="run(item.action)"
          >{{ item.text }}</button>
        }
      </div>
    }

    <div class="n-ed-tb-spacer"></div>

    <div class="n-ed-tb-group">
      <button
        type="button"
        class="n-ed-tb-btn"
        [title]="root.messages.undo + ' (Ctrl+Z)'"
        [attr.aria-label]="root.messages.undo"
        [attr.aria-disabled]="root.canUndo() ? null : true"
        (mousedown)="$event.preventDefault()"
        (click)="run('undo')"
      >↶</button>
      <button
        type="button"
        class="n-ed-tb-btn"
        [title]="root.messages.redo + ' (Ctrl+Y)'"
        [attr.aria-label]="root.messages.redo"
        [attr.aria-disabled]="root.canRedo() ? null : true"
        (mousedown)="$event.preventDefault()"
        (click)="run('redo')"
      >↷</button>
    </div>
  `,
})
export class NEditorToolbar {
  protected readonly root = inject(NEditorRoot);
  private readonly text = this.root.messages;

  protected readonly groups: readonly (readonly ToolbarButton[])[] = [
    ([1, 2, 3] as const).map((level) => ({
      action: `h${level}` as const,
      text: `H${level}`,
      label: this.text.heading(level),
      keys: `Ctrl+Alt+${level}`,
      active: 'heading',
      attrs: { level },
    })),
    [
      { action: 'bold', text: 'B', label: this.text.bold, keys: 'Ctrl+B', active: 'bold', style: 'font-weight: 800' },
      { action: 'italic', text: 'I', label: this.text.italic, keys: 'Ctrl+I', active: 'italic', style: 'font-style: italic' },
      { action: 'underline', text: 'U', label: this.text.underline, keys: 'Ctrl+U', active: 'underline', style: 'text-decoration: underline' },
      { action: 'strike', text: 'S', label: this.text.strike, keys: 'Ctrl+Shift+S', active: 'strike', style: 'text-decoration: line-through' },
      { action: 'code', text: '</>', label: this.text.inlineCode, keys: 'Ctrl+E', active: 'code' },
      { action: 'highlight', text: 'HL', label: this.text.highlight, active: 'highlight' },
      { action: 'link', text: '🔗\uFE0E', label: this.text.link, keys: 'Ctrl+K', active: 'link' },
    ],
    [
      { action: 'bullet', text: '•', label: this.text.bulletList, keys: 'Ctrl+Shift+8', active: 'bulletList' },
      { action: 'ordered', text: '1.', label: this.text.numberedList, keys: 'Ctrl+Shift+7', active: 'orderedList' },
      { action: 'task', text: '☑\uFE0E', label: this.text.taskList, keys: 'Ctrl+Shift+9', active: 'taskList' },
    ],
    [
      { action: 'callout', text: 'ℹ\uFE0E', label: this.text.callout, active: 'callout' },
      { action: 'quote', text: '❝', label: this.text.quote, keys: 'Ctrl+Shift+B', active: 'blockquote' },
      { action: 'codeBlock', text: '{ }', label: this.text.codeBlock, keys: 'Ctrl+Alt+C', active: 'codeBlock' },
      { action: 'table', text: '⊞', label: this.text.table },
      { action: 'image', text: '▣', label: this.text.image },
      { action: 'hr', text: '—', label: this.text.divider },
    ],
  ];

  protected isActive(item: ToolbarButton): boolean {
    return Boolean(item.active) && this.root.isActive(item.active ?? '', item.attrs);
  }

  protected run(action: ToolbarButton['action']): void {
    const editor = this.root.editor();
    if (!editor || !this.root.canEdit()) return;
    if (action === 'link') this.root.openLinkEditor();
    else if (action === 'image') void this.root.pickImage();
    else runEditorAction(editor, action);
  }
}
