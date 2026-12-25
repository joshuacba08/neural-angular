import { Component, inject, input, OnChanges, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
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
    DecimalPipe,
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NInput,
    NSwitch,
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
  readonly reindexed = output<KnowledgeSource>();
  readonly store = inject(RagIndexStore);

  ngOnChanges() {
    this.store.load(this.sources());
  }

  sync(source: KnowledgeSource) {
    this.store.reindex(source.id);
    this.reindexed.emit(source);
  }
}
