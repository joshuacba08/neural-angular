import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import { ApiKeysStore, type ApiKeyRecord } from './api-keys.store';
export * from './api-keys.store';

@Component({
  selector: 'n-api-keys',
  imports: [NBadge, NButton, NCard, NEmptyState, NIcon, NInput],
  providers: [ApiKeysStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .create-panel {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2%, transparent);
      margin-bottom: 16px;
    }
    .create-panel n-input {
      flex: 1;
      min-width: 180px;
      margin-bottom: 0;
    }
    .secret-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px 14px;
      margin-bottom: 14px;
      border-radius: 12px;
      border: 1px solid var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
    }
    .secret-code {
      font-family: monospace;
      font-size: 13px;
      color: var(--n-text-1);
      word-break: break-all;
    }
  `,
  templateUrl: './api-keys.html',
})
export class ApiKeysManager implements OnChanges {
  readonly keys = input.required<readonly ApiKeyRecord[]>();
  readonly created = output<ApiKeyRecord>();
  readonly revoked = output<ApiKeyRecord>();
  readonly store = inject(ApiKeysStore);

  ngOnChanges() {
    this.store.load(this.keys());
  }

  generate() {
    const rec = this.store.createKey();
    if (rec) this.created.emit(rec);
  }

  remove(rec: ApiKeyRecord) {
    this.store.revoke(rec.id);
    this.revoked.emit(rec);
  }
}
