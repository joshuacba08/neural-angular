import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Notion-style floating contextual formatting bar shown when the user selects text.
 */
@Component({
  selector: 'n-editor-bubble-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.bubbleState().open) {
      <div
        class="n-ed-bubble"
        role="toolbar"
        aria-label="Selection formatting"
        [style.top.px]="root.bubbleState().top"
        [style.left.px]="root.bubbleState().left"
      >
        <button type="button" class="n-ed-bubble-btn n-ed-bubble-btn--ai" (mousedown)="$event.preventDefault()" (click)="root.openAiPanel()" title="Ask Neural AI">✦ Ask AI</button>
        <button type="button" class="n-ed-bubble-btn" (mousedown)="$event.preventDefault()" (click)="root.openCommentComposer()" title="Add inline comment">💬</button>
        <span class="n-ed-bubble-sep" aria-hidden="true"></span>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('bold')" (mousedown)="$event.preventDefault()" (click)="toggle('bold')" title="Bold"><strong>B</strong></button>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('italic')" (mousedown)="$event.preventDefault()" (click)="toggle('italic')" title="Italic"><em>I</em></button>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('underline')" (mousedown)="$event.preventDefault()" (click)="toggle('underline')" title="Underline"><u>U</u></button>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('strike')" (mousedown)="$event.preventDefault()" (click)="toggle('strike')" title="Strike"><s>S</s></button>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('code')" (mousedown)="$event.preventDefault()" (click)="toggle('code')" title="Inline code">&lt;/&gt;</button>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('highlight')" (mousedown)="$event.preventDefault()" (click)="toggle('highlight')" title="Highlight">HL</button>
        <span class="n-ed-bubble-sep" aria-hidden="true"></span>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('heading', { level: 2 })" (mousedown)="$event.preventDefault()" (click)="toggle('h2')" title="Heading 2">H2</button>
        <button type="button" class="n-ed-bubble-btn" [class.is-active]="root.isActive('callout')" (mousedown)="$event.preventDefault()" (click)="toggle('callout')" title="Wrap in callout">Note</button>
      </div>
    }
  `,
})
export class NEditorBubbleMenu {
  protected readonly root = inject(NEditorRoot);

  protected toggle(mark: string): void {
    const ed = this.root.editor();
    if (!ed) return;
    switch (mark) {
      case 'bold':
        ed.chain().focus().toggleBold().run();
        break;
      case 'italic':
        ed.chain().focus().toggleItalic().run();
        break;
      case 'underline':
        ed.chain().focus().toggleUnderline().run();
        break;
      case 'strike':
        ed.chain().focus().toggleStrike().run();
        break;
      case 'code':
        ed.chain().focus().toggleCode().run();
        break;
      case 'highlight':
        ed.chain().focus().toggleHighlight().run();
        break;
      case 'h2':
        ed.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case 'callout':
        ed.chain().focus().toggleCallout({ tone: 'tip' }).run();
        break;
      default:
        break;
    }
  }
}
