import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type { NSchedulerResourceRow } from '@neuralangular/angular-scheduler/core';

import {
  type NSchedulerColumn,
  NSchedulerStore,
} from '../store/scheduler.store.js';
import { columnRuns } from '../utils/column-runs.js';
import { NSchedulerResourceName } from './resource-name.component.js';

interface Head {
  key: string;
  span: number;
  /** It is empty next to a group, when the other line has the name. */
  row: NSchedulerResourceRow | null;
}

/** Headers of the columns of each resource, and of the groups around them. */
@Component({
  selector: 'ns-resource-heads',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerResourceName],
  host: { role: 'presentation', class: 'ns-contents' },
  template: `
    @for (line of lines(); track $index) {
      <div role="row" class="ns-head-row">
        @if (gutter()) {
          <div class="ns-gutter" aria-hidden="true"></div>
        }
        @for (head of line; track head.key) {
          <div
            role="columnheader"
            class="ns-head-cell ns-head-cell--resource"
            data-slot="scheduler-resource"
            [attr.aria-colspan]="head.span > 1 ? head.span : null"
            [style.grid-column]="'span ' + head.span"
          >
            @if (head.row; as row) {
              <ns-resource-name [row]="row" />
            }
          </div>
        }
      </div>
    }
  `,
})
export class NSchedulerResourceHeads {
  private readonly store = inject(NSchedulerStore);

  readonly columns = input.required<readonly NSchedulerColumn[]>();
  /** Whether the rows have a column before the days. */
  readonly gutter = input(false);

  protected readonly lines = computed((): Head[][] => {
    // The selector of the toolbar already says which one it is.
    if (!this.store.grouped() || this.store.picksResource()) return [];
    const byDate = this.store.groupBy() === 'date';
    const rows = new Map(this.store.resourceRows().map((row) => [row.id, row]));
    const heads = (
      rowOf: (row: NSchedulerResourceRow) => NSchedulerResourceRow,
      isNamed: (row: NSchedulerResourceRow) => boolean,
    ) =>
      columnRuns(this.columns(), ({ date, resource }) => {
        const { id } = rowOf(rows.get(resource)!);
        return `${byDate ? date : ''} ${id ?? ''}`;
      }).map(({ key, first, span }) => {
        const row = rowOf(rows.get(first.resource)!);
        return { key, span, row: isNamed(row) ? row : null };
      });
    const hasGroups = this.store
      .shownColumnRows()
      .some(({ depth }) => depth > 0);
    return [
      ...(hasGroups
        ? [
            heads(
              (row) => rows.get(row.root) ?? row,
              ({ group }) => group,
            ),
          ]
        : []),
      heads(
        (row) => row,
        ({ collapsed, depth }) => !hasGroups || !collapsed || depth > 0,
      ),
    ];
  });
}
