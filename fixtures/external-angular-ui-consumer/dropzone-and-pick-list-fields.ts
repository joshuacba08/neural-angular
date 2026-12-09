import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NDropzone,
  NPickList,
  type NDropzoneFile,
  type NDropzoneRejectedFile,
  type NPickListItem,
  type NPickListValue,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-dropzone-and-pick-list-fields',
  imports: [NButton, NDropzone, NPickList, ReactiveFormsModule],
  template: `
    <section aria-label="File form field">
      <n-dropzone
        variant="compact"
        accept="image/png"
        [multiple]="true"
        [maxFiles]="2"
        [maxSize]="16"
        [formControl]="media"
        (filesChange)="fileEdits.set(fileEdits() + 1)"
        (filesSelected)="selectedFiles.set(fileNames($event))"
        (filesRejected)="recordRejections($event)"
      />
      <output aria-label="File form value">{{ fileNames(media.value) }}</output>
      <output aria-label="File touched">{{ media.touched }}</output>
      <output aria-label="File edits">{{ fileEdits() }}</output>
      <output aria-label="Accepted files">{{ selectedFiles() }}</output>
      <output aria-label="Rejected file reasons">{{ rejections() }}</output>
      <output aria-label="Browser files">{{
        browserFiles(media.value)
      }}</output>
      <n-button (click)="media.setValue(presetFiles)">Write files</n-button>
      <n-button (click)="media.reset()">Reset files</n-button>
      <n-button (click)="media.disable()">Disable files</n-button>
      <n-button (click)="media.enable()">Enable files</n-button>
    </section>
    <section aria-label="Standalone file field">
      <n-dropzone
        [(files)]="standaloneFiles"
        (filesSelected)="standaloneSelected.set(fileNames($event))"
      />
      <output aria-label="Standalone file value">{{
        fileNames(standaloneFiles())
      }}</output>
      <output aria-label="Standalone files selected">{{
        standaloneSelected()
      }}</output>
    </section>

    <form [formGroup]="pipeline" aria-label="Pipeline settings">
      <n-pick-list
        formControlName="queue"
        (sourceChange)="
          sourceOutput.set(itemNames($event)); queueEdits.set(queueEdits() + 1)
        "
        (targetChange)="targetOutput.set(itemNames($event))"
      />
      <output aria-label="Source form value">{{
        itemNames(queue.value?.source)
      }}</output>
      <output aria-label="Target form value">{{
        itemNames(queue.value?.target)
      }}</output>
      <output aria-label="Source change value">{{ sourceOutput() }}</output>
      <output aria-label="Target change value">{{ targetOutput() }}</output>
      <output aria-label="Queue touched">{{ queue.touched }}</output>
      <output aria-label="Queue edits">{{ queueEdits() }}</output>
      <output aria-label="Initial source changed">{{
        initialQueue.source[1].selected === true
      }}</output>
      <n-button (click)="queue.setValue(replacementQueue)"
        >Write queue</n-button
      >
      <n-button (click)="queue.reset()">Reset queue</n-button>
      <n-button (click)="queue.disable()">Disable queue</n-button>
      <n-button (click)="queue.enable()">Enable queue</n-button>
    </form>
    <section aria-label="Standalone queue">
      <n-pick-list
        [source]="standaloneSource()"
        [target]="standaloneTarget()"
        (sourceChange)="standaloneSource.set($event)"
        (targetChange)="standaloneTarget.set($event)"
      />
      <output aria-label="Standalone source value">{{
        itemNames(standaloneSource())
      }}</output>
      <output aria-label="Standalone target value">{{
        itemNames(standaloneTarget())
      }}</output>
    </section>
  `,
})
export class DropzoneAndPickListFields {
  protected readonly presetFiles: NDropzoneFile[] = [
    { name: 'preset.png', size: 4, type: 'image/png' },
  ];
  protected readonly media = new FormControl<NDropzoneFile[] | null>(
    this.presetFiles,
    { updateOn: 'blur' },
  );
  protected readonly fileEdits = signal(0);
  protected readonly selectedFiles = signal('');
  protected readonly rejections = signal('');
  protected readonly standaloneFiles = signal<NDropzoneFile[]>([]);
  protected readonly standaloneSelected = signal('');

  protected readonly initialQueue: NPickListValue = {
    source: [{ label: 'Alpha' }, { label: 'Bravo' }, { label: 'Charlie' }],
    target: [{ label: 'Delta' }],
  };
  protected readonly replacementQueue: NPickListValue = {
    source: [{ label: 'New source' }],
    target: [{ label: 'New target' }],
  };
  protected readonly queue = new FormControl<NPickListValue | null>(
    this.initialQueue,
    { updateOn: 'blur' },
  );
  protected readonly pipeline = new FormGroup({ queue: this.queue });
  protected readonly sourceOutput = signal('');
  protected readonly targetOutput = signal('');
  protected readonly queueEdits = signal(0);
  protected readonly standaloneSource = signal<NPickListItem[]>([
    { label: 'Standalone item' },
  ]);
  protected readonly standaloneTarget = signal<NPickListItem[]>([]);

  protected fileNames(files: NDropzoneFile[] | null): string {
    return files?.map((file) => file.name).join(', ') ?? '(null)';
  }

  protected browserFiles(files: NDropzoneFile[] | null): boolean {
    return (
      !!files?.length &&
      typeof File !== 'undefined' &&
      files.every((file) => file instanceof File)
    );
  }

  protected recordRejections(rejected: NDropzoneRejectedFile[]): void {
    this.rejections.set(rejected.map(({ reason }) => reason).join(', '));
  }

  protected itemNames(items: NPickListItem[] | undefined): string {
    return items?.map((item) => item.label).join(', ') ?? '(null)';
  }
}
