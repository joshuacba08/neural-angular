import {
  Component,
  inject,
  input,
  OnChanges,
  output,
  type SimpleChanges,
} from '@angular/core';
import { PercentPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NInput,
  NSwitch,
} from '@neuralangular/angular-ui';
import { RagIndexStore, type KnowledgeSource } from './rag-sources.store';
export * from './rag-sources.store';

@Component({
  selector: 'n-rag-sources',
  imports: [
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NInput,
    NSwitch,
    PercentPipe,
  ],
  providers: [RagIndexStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .rag-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 18px;
      align-items: start;
    }
    .panel {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .panel .line {
      flex-wrap: nowrap;
    }
    .panel .identity {
      flex: 1;
      min-width: 0;
    }
    .panel .line .actions {
      flex-wrap: nowrap;
    }
    .chunk-card {
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    @container (max-width: 600px) {
      .rag-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './rag-sources.html',
})
export class KnowledgeRagSources implements OnChanges {
  readonly sources = input.required<readonly KnowledgeSource[]>();
  /** Question to start with. */
  readonly question = input('');
  /** Indexes the source again and returns its number of chunks. */
  readonly sync = input.required<(source: KnowledgeSource) => Promise<number>>();
  readonly reindexed = output<KnowledgeSource>();
  readonly toggled = output<{ id: string; enabled: boolean }>();
  readonly store = inject(RagIndexStore);

  ngOnChanges(changes: SimpleChanges) {
    if (changes['sources']) this.store.load(this.sources());
    if (changes['question']) this.store.search(this.question());
  }

  toggle(source: KnowledgeSource) {
    const enabled = this.store.toggleSource(source.id);
    this.toggled.emit({ id: source.id, enabled });
  }

  async reindex(source: KnowledgeSource) {
    if (await this.store.reindex(source, this.sync()))
      this.reindexed.emit(source);
  }
}
