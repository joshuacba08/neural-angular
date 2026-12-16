import {
  Component,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NPaginatorState } from './paginator.types.js';

/**
 * Buttons to move between the pages of a list.
 *
 * @experimental Its API can change in a minor release.
 */
@Component({
  selector: 'n-paginator',
  standalone: true,
  imports: [NIcon],
  template: `
    <nav
      class="n-paginator"
      [class.n-paginator--compact]="compact()"
      [attr.aria-label]="ariaLabel()"
    >
      @if (showCurrentPageReport()) {
        <span class="n-paginator__report" aria-live="polite">
          {{ formattedReport() }}
        </span>
      }

      <div class="n-paginator__controls">
        @if (showFirstLast()) {
          <button
            type="button"
            class="n-paginator__btn"
            [attr.aria-label]="t.firstPage"
            [disabled]="isFirstPage()"
            (click)="changePage(0)"
          >
            <n-icon name="chevrons-left" size="xs" aria-hidden="true" />
          </button>
        }

        <button
          type="button"
          class="n-paginator__btn"
          [attr.aria-label]="t.previousPage"
          [disabled]="isFirstPage()"
          (click)="changePage(currentPage() - 1)"
        >
          <n-icon name="chevron-left" size="xs" aria-hidden="true" />
        </button>

        @for (item of pageTokens(); track $index) {
          @if (item === 'ellipsis') {
            <span class="n-paginator__ellipsis" aria-hidden="true">…</span>
          } @else {
            <button
              type="button"
              class="n-paginator__btn n-paginator__page"
              [class.n-paginator__page--active]="item === currentPage()"
              [attr.aria-current]="item === currentPage() ? 'page' : null"
              [attr.aria-label]="t.page(item + 1)"
              (click)="changePage(item)"
            >
              {{ item + 1 }}
            </button>
          }
        }

        <button
          type="button"
          class="n-paginator__btn"
          [attr.aria-label]="t.nextPage"
          [disabled]="isLastPage()"
          (click)="changePage(currentPage() + 1)"
        >
          <n-icon name="chevron-right" size="xs" aria-hidden="true" />
        </button>

        @if (showFirstLast()) {
          <button
            type="button"
            class="n-paginator__btn"
            [attr.aria-label]="t.lastPage"
            [disabled]="isLastPage()"
            (click)="changePage(pageCount() - 1)"
          >
            <n-icon name="chevrons-right" size="xs" aria-hidden="true" />
          </button>
        }
      </div>

      @if (rowsPerPageOptions().length > 0 || showJumpToPage()) {
        <div class="n-paginator__extras">
          @if (rowsPerPageOptions().length > 0) {
            <label class="n-paginator__rpp">
              <span class="n-paginator__rpp-label">{{ t.rows }}</span>
              <select
                class="n-paginator__select"
                [value]="rows()"
                [attr.aria-label]="t.rowsPerPage"
                (change)="onRowsChange($event)"
              >
                @for (opt of rowsPerPageOptions(); track opt) {
                  <option [value]="opt" [selected]="opt === rows()">{{ opt }}</option>
                }
              </select>
            </label>
          }

          @if (showJumpToPage()) {
            <label class="n-paginator__jump">
              <span class="n-paginator__rpp-label">{{ t.goTo }}</span>
              <input
                #jumpInput
                type="number"
                class="n-paginator__jump-input"
                [min]="1"
                [max]="Math.max(1, pageCount())"
                [value]="jumpDraft() || currentPage() + 1"
                [attr.aria-label]="t.jumpToPage"
                (input)="jumpDraft.set(jumpInput.value)"
                (keydown.enter)="commitJump(jumpInput.value)"
                (blur)="commitJump(jumpInput.value)"
              />
            </label>
          }
        </div>
      }
    </nav>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-paginator {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px 16px;
        padding: 10px 14px;
        border-radius: var(--n-radius-md);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        box-sizing: border-box;
      }

      .n-paginator--compact {
        padding: 6px 10px;
        gap: 8px 12px;
      }

      .n-paginator__report {
        font-family: var(--n-font-mono);
        font-size: 12px;
        color: var(--n-text-3);
        white-space: nowrap;
      }

      .n-paginator__controls {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }

      .n-paginator__btn {
        min-width: var(--n-touch-target, 32px);
        height: 32px;
        padding: 0 8px;
        border-radius: var(--n-radius-sm);
        border: 1px solid transparent;
        background: transparent;
        color: var(--n-text-2);
        font-family: var(--n-font-mono);
        font-size: 12.5px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
        min-height: var(--n-touch-target, auto);
      }

      .n-paginator--compact .n-paginator__btn {
        min-width: 28px;
        height: 28px;
        font-size: 12px;
      }

      @media (hover: hover) {
        .n-paginator__btn:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
          border-color: var(--n-border-1);
        }
      }

      .n-paginator__btn:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 1px;
      }

      .n-paginator__btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      .n-paginator__page--active {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        color: #fff;
        font-weight: 700;
        border-color: transparent;
      }

      @media (hover: hover) {
        .n-paginator__page--active:hover:not(:disabled) {
          color: #fff;
          filter: brightness(1.08);
        }
      }

      .n-paginator__ellipsis {
        padding: 0 4px;
        color: var(--n-text-4);
        font-size: 12px;
        user-select: none;
      }

      .n-paginator__extras {
        display: inline-flex;
        align-items: center;
        gap: 12px;
      }

      .n-paginator__rpp,
      .n-paginator__jump {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: var(--n-text-3);
      }

      .n-paginator__rpp-label {
        font-family: var(--n-font-mono);
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .n-paginator__select,
      .n-paginator__jump-input {
        height: 30px;
        min-height: var(--n-touch-target, auto);
        padding: 0 8px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-field-border);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: 12px;
        outline: none;
      }

      .n-paginator__jump-input {
        width: 58px;
        text-align: center;
      }

      .n-paginator__select:focus,
      .n-paginator__jump-input:focus {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }
    `,
  ],
})
export class NPaginator {
  protected readonly t = injectNeuralMessages();
  protected readonly Math = Math;

  /** Total dataset cardinality. */
  readonly totalRecords = input(0);
  /** Items per page. */
  readonly rows = model(10);
  /** Zero-based start offset. */
  readonly first = model(0);
  /** Maximum number of page buttons, at least 3. */
  readonly pageLinkSize = input(5);
  /** Optional page-size dropdown choices. */
  readonly rowsPerPageOptions = input<number[]>([]);
  /** Shows the buttons that jump to the first and last pages. */
  readonly showFirstLast = input(true);
  /** Shows the range of visible records. */
  readonly showCurrentPageReport = input(true);
  /**
   * Text of the report. Supports `{first}`, `{last}`, `{totalRecords}`,
   * `{currentPage}` and `{totalPages}`.
   */
  readonly currentPageReportTemplate = input(
    this.t.pageReport,
  );
  /** Adds direct Go-to-page numeric input. */
  readonly showJumpToPage = input(false);
  /** Reduced padding for embedded panels. */
  readonly compact = input(false);
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.pagination);

  /** Emitted with the new page state when the page or page size changes. */
  readonly pageChange = output<NPaginatorState>();

  protected readonly jumpDraft = signal('');

  readonly pageCount = computed(() => {
    const r = Math.max(1, this.rows());
    return Math.max(1, Math.ceil(this.totalRecords() / r));
  });

  readonly currentPage = computed(() => {
    const r = Math.max(1, this.rows());
    const raw = Math.floor(this.first() / r);
    return Math.max(0, Math.min(this.pageCount() - 1, raw));
  });

  readonly isFirstPage = computed(() => this.currentPage() <= 0);
  readonly isLastPage = computed(
    () => this.currentPage() >= this.pageCount() - 1,
  );

  protected readonly formattedReport = computed(() => {
    const total = this.totalRecords();
    const firstRecord = total === 0 ? 0 : this.first() + 1;
    const lastRecord = Math.min(total, this.first() + this.rows());
    return this.currentPageReportTemplate()
      .replace('{first}', String(firstRecord))
      .replace('{last}', String(lastRecord))
      .replace('{totalRecords}', String(total))
      .replace('{currentPage}', String(this.currentPage() + 1))
      .replace('{totalPages}', String(this.pageCount()));
  });

  protected readonly pageTokens = computed<Array<number | 'ellipsis'>>(() => {
    const total = this.pageCount();
    const current = this.currentPage();
    const windowSize = Math.max(3, this.pageLinkSize());

    if (total <= windowSize + 2) {
      return Array.from({ length: total }, (_, idx) => idx);
    }

    const half = Math.floor(windowSize / 2);
    let start = Math.max(1, current - half);
    const end = Math.min(total - 2, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);

    const tokens: Array<number | 'ellipsis'> = [0];
    if (start > 1) {
      tokens.push('ellipsis');
    }
    for (let i = start; i <= end; i++) {
      tokens.push(i);
    }
    if (end < total - 2) {
      tokens.push('ellipsis');
    }
    tokens.push(total - 1);
    return tokens;
  });

  changePage(targetPage: number): void {
    const clamped = Math.max(0, Math.min(this.pageCount() - 1, targetPage));
    const nextFirst = clamped * Math.max(1, this.rows());
    this.first.set(nextFirst);
    this.jumpDraft.set('');
    this.pageChange.emit({
      page: clamped,
      first: nextFirst,
      rows: this.rows(),
      pageCount: this.pageCount(),
    });
  }

  protected onRowsChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const nextRows = Math.max(1, Number(select.value) || this.rows());
    this.rows.set(nextRows);
    this.first.set(0);
    this.pageChange.emit({
      page: 0,
      first: 0,
      rows: nextRows,
      pageCount: this.pageCount(),
    });
  }

  protected commitJump(raw: string): void {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      this.changePage(parsed - 1);
    }
  }
}
