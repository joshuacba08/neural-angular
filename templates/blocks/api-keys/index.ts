import {
  Component,
  computed,
  DOCUMENT,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NConfirmDialog,
  NEmptyState,
  NIcon,
  NInput,
  NMessage,
  NSelectButton,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import {
  ApiKeysStore,
  type ApiKeyRecord,
  type ApiKeysGateway,
} from './api-keys.store';
export * from './api-keys.store';

@Component({
  selector: 'n-api-keys',
  imports: [
    NBadge,
    NButton,
    NCard,
    NConfirmDialog,
    NEmptyState,
    NIcon,
    NInput,
    NMessage,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    h1:focus {
      outline: none;
    }
    .create-panel {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      align-items: flex-end;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2%, transparent);
      margin-bottom: 16px;
    }
    .create-panel n-input {
      flex: 1 1 200px;
      margin: 0;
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
    .secret-box code {
      font-size: 13px;
      color: var(--n-text-1);
      overflow-wrap: anywhere;
    }
  `,
  templateUrl: './api-keys.html',
})
export class ApiKeysManager {
  readonly keys = input.required<readonly ApiKeyRecord[]>();
  readonly gateway = input.required<ApiKeysGateway>();
  readonly created = output<ApiKeyRecord>();
  readonly revoked = output<ApiKeyRecord>();
  readonly store = new ApiKeysStore(this.keys);

  private readonly document = inject(DOCUMENT);
  private readonly copiedSecret = signal('');
  readonly copied = computed(
    () => this.copiedSecret() === this.store.created()?.secret,
  );
  private readonly finished = signal(0);

  constructor() {
    // The button that had the focus goes away with its key.
    injectStepFocus(this.finished);
  }

  async generate() {
    const record = await this.store.create(this.gateway());
    if (record) this.created.emit(record);
  }

  async copy(secret: string) {
    await this.document.defaultView?.navigator.clipboard.writeText(secret);
    this.copiedSecret.set(secret);
  }

  closeSecret() {
    this.store.closeSecret();
    this.finished.update((count) => count + 1);
  }

  async revoke() {
    const record = await this.store.revoke(this.gateway());
    if (!record) return;
    this.finished.update((count) => count + 1);
    this.revoked.emit(record);
  }
}
