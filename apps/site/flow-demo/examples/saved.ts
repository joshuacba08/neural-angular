import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  type NFlowEdge,
  type NFlowNode,
  type NFlowSavedIssue,
} from '@neuralangular/angular-flow';
import { NButton } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-saved-flow',
  imports: [
    NButton,
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowControlsComponent,
  ],
  template: `
    <div class="bar">
      <n-button size="sm" (click)="save()">Save</n-button>
      <n-button size="sm" variant="outline" (click)="open()">Open</n-button>
      <n-button size="sm" variant="outline" (click)="open(true)">
        Open what is right
      </n-button>
      <p role="status">{{ status() }}</p>
    </div>
    <div class="split">
      <div class="file">
        <textarea
          aria-label="Saved flow"
          spellcheck="false"
          [value]="file()"
          (input)="file.set($any($event.target).value)"
        ></textarea>
        @if (issues().length > 0) {
          <ul>
            @for (issue of issues(); track issue.path) {
              <li><code>{{ issue.path }}</code> {{ issue.message }}</li>
            }
          </ul>
        }
      </div>
      <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
        <n-flow-background />
        <n-flow-controls [showZoom]="false" [showLayout]="false" />
      </n-flow>
    </div>
  `,
  styles: `
    .file { display: flex; flex-direction: column; gap: 8px; min-block-size: 0; }
    textarea {
      flex: 1;
      min-block-size: 80px;
      padding: 8px;
      border: 1px solid var(--n-border-2);
      border-radius: 8px;
      background: var(--n-surface-2);
      color: inherit;
      font: 12px/1.5 var(--n-font-mono, monospace);
      resize: none;
    }
    ul { max-block-size: 40%; margin: 0; padding-inline-start: 18px; overflow: auto; font-size: 12px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SavedFlow {
  private readonly flow = viewChild.required(NFlowComponent);

  protected readonly nodes = signal<NFlowNode[]>([
    { id: 'draft', position: { x: 0, y: 0 }, data: { label: 'Draft' } },
    { id: 'review', position: { x: 0, y: 130 }, data: { label: 'Review' } },
  ]);
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'e1', source: 'draft', target: 'review' },
  ]);

  /** A file with two mistakes. */
  protected readonly file = signal(
    JSON.stringify(
      {
        version: 1,
        nodes: [
          { id: 'idea', position: { x: 0, y: 0 }, data: { label: 'Idea' } },
          { id: 'text', position: { x: 0, y: 130 }, data: { label: 'Text' } },
          { id: 'photo', position: { x: 'left' }, data: {} },
        ],
        edges: [
          { id: 'a', source: 'idea', target: 'text' },
          { id: 'b', source: 'text', target: 'print' },
        ],
      },
      null,
      2,
    ),
  );
  protected readonly issues = signal<readonly NFlowSavedIssue[]>([]);
  private readonly done = signal('');
  protected readonly status = computed(() =>
    this.issues().length > 0
      ? `${this.done()} It has ${this.issues().length} mistakes.`
      : this.done(),
  );

  protected save(): void {
    this.file.set(JSON.stringify(this.flow().toObject(), null, 2));
    this.issues.set([]);
    this.done.set('Saved.');
  }

  protected open(repair = false): void {
    const { flow, issues } = this.flow().load(this.file(), { repair });
    this.issues.set(issues);
    this.done.set(flow ? 'Opened.' : 'Nothing has changed.');
  }
}
