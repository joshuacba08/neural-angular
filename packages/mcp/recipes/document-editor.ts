import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import {
  NEditor,
  createFetchSseAiProvider,
  type NEditorImageUploadHandler,
} from '@neuralangular/angular-editor';

@Component({
  selector: 'app-document-editor',
  imports: [NEditor],
  template: `
    <n-editor
      placeholder="Write, or type / to add a block"
      [(markdown)]="draft"
      [mentions]="[]"
      [aiProvider]="aiProvider"
      [uploadImage]="uploadImage"
    />
    <button type="button" [disabled]="!changed()" (click)="saved.emit(draft())">
      Save
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentEditor {
  /** Saved document, as Markdown. Update it after saving. */
  readonly document = input.required<string>();
  readonly saved = output<string>();

  protected readonly draft = linkedSignal(() => this.document());
  protected readonly changed = computed(() => this.draft() !== this.document());

  protected readonly aiProvider = createFetchSseAiProvider('/api/ai/editor');

  protected readonly uploadImage: NEditorImageUploadHandler = async (file) => {
    const body = new FormData();
    body.append('file', file);
    const response = await fetch('/api/images', { method: 'POST', body });
    if (!response.ok) throw new Error('The image could not be uploaded.');
    const { url } = (await response.json()) as { url: string };
    return url;
  };
}
