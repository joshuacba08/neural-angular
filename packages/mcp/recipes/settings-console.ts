import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import {
  NAlert,
  NButton,
  NCard,
  NCardContent,
  NCardDescription,
  NCardFooter,
  NCardHeader,
  NCardTitle,
  NConfirmDialog,
  NInput,
  NPageHeader,
  NSelectButton,
  NSwitch,
  NTabItem,
  NTabPanel,
  NTabs,
  NeuralThemeService,
  type NeuralMotionScheme,
  type NeuralThemeName,
} from '@neuralangular/angular-ui';

export interface WorkspacePreferences {
  name: string;
  emailDigest: boolean;
  releaseAlerts: boolean;
}

@Component({
  selector: 'app-settings-console',
  imports: [
    NAlert,
    NButton,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardTitle,
    NConfirmDialog,
    NInput,
    NPageHeader,
    NSelectButton,
    NSwitch,
    NTabItem,
    NTabPanel,
    NTabs,
  ],
  template: `
    <n-page-header
      eyebrow="Workspace"
      title="Settings"
      description="Manage workspace details, appearance, notifications and lifecycle actions."
    />

    <n-tabs
      [value]="activeTab()"
      (valueChange)="activeTab.set($event)"
      ariaLabel="Settings sections"
    >
      <n-tab-item value="general" label="General" />
      <n-tab-item value="appearance" label="Appearance" />
      <n-tab-item value="danger" label="Danger zone" />

      <n-tab-panel value="general" [activeValue]="activeTab()">
        <n-card>
          <n-card-header>
            <n-card-title>Workspace profile</n-card-title>
            <n-card-description>
              Changes apply to all members of this workspace.
            </n-card-description>
          </n-card-header>
          <n-card-content>
            <div class="stack">
              <n-input
                label="Workspace name"
                [value]="workspaceName()"
                (valueChange)="workspaceName.set($event)"
              />
              <n-switch
                label="Weekly summary email"
                hint="Receive a digest of key metrics every Monday."
                [checked]="emailDigest()"
                (checkedChange)="emailDigest.set($event)"
              />
              <n-switch
                label="Release failure alerts"
                hint="Notify workspace owners when a deployment fails."
                [checked]="releaseAlerts()"
                (checkedChange)="releaseAlerts.set($event)"
              />
              @if (savedMessage()) {
                <n-alert
                  variant="success"
                  [title]="savedMessage()"
                  [closable]="true"
                  (close)="savedMessage.set('')"
                />
              }
            </div>
          </n-card-content>
          <n-card-footer>
            <div class="actions">
              <n-button variant="ghost" [disabled]="!dirty()" (click)="reset()">
                Discard
              </n-button>
              <n-button
                variant="primary"
                [disabled]="!dirty() || workspaceName().trim().length === 0"
                (click)="save()"
              >
                Save changes
              </n-button>
            </div>
          </n-card-footer>
        </n-card>
      </n-tab-panel>

      <n-tab-panel value="appearance" [activeValue]="activeTab()">
        <n-card>
          <n-card-header>
            <n-card-title>Theme & motion</n-card-title>
            <n-card-description>
              Choose how Neural Angular renders surfaces and transitions.
            </n-card-description>
          </n-card-header>
          <n-card-content>
            <div class="stack">
              <n-select-button
                label="Color mode"
                [options]="themeOptions"
                [value]="theme.theme()"
                (valueChange)="setTheme($event)"
              />
              <n-select-button
                label="Motion physics"
                [options]="motionOptions"
                [value]="theme.motionScheme()"
                (valueChange)="setMotion($event)"
              />
            </div>
          </n-card-content>
        </n-card>
      </n-tab-panel>

      <n-tab-panel value="danger" [activeValue]="activeTab()">
        <n-card class="danger-card">
          <n-card-header>
            <n-card-title>Delete workspace</n-card-title>
            <n-card-description>
              Permanently remove this workspace, its API keys and all saved
              data.
            </n-card-description>
          </n-card-header>
          <n-card-footer>
            <n-button variant="danger" (click)="confirmDelete.set(true)">
              Delete workspace
            </n-button>
          </n-card-footer>
        </n-card>
      </n-tab-panel>
    </n-tabs>

    <n-confirm-dialog
      [(visible)]="confirmDelete"
      header="Delete workspace?"
      message="This action cannot be undone. All projects and keys will be removed."
      severity="danger"
      acceptLabel="Delete permanently"
      acceptButtonVariant="danger"
      rejectLabel="Cancel"
      (accepted)="deleted.emit()"
    />
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--n-space-6);
      max-width: 760px;
    }
    .stack {
      display: grid;
      gap: var(--n-space-4);
    }
    .actions {
      display: flex;
      gap: var(--n-space-3);
      justify-content: flex-end;
      width: 100%;
    }
    .danger-card {
      border: 1px solid var(--n-color-danger);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsConsole {
  readonly saved = output<WorkspacePreferences>();
  readonly deleted = output<void>();

  protected readonly theme = inject(NeuralThemeService);
  protected readonly activeTab = signal('general');
  protected readonly confirmDelete = signal(false);
  protected readonly savedMessage = signal('');

  protected readonly initialName = signal('Acme Studio');
  protected readonly workspaceName = signal('Acme Studio');
  protected readonly emailDigest = signal(true);
  protected readonly releaseAlerts = signal(true);

  protected readonly themeOptions = [
    { label: 'Dark', value: 'dark' },
    { label: 'Light', value: 'light' },
    { label: 'System', value: 'system' },
  ];
  protected readonly motionOptions = [
    { label: 'Standard', value: 'standard' },
    { label: 'Expressive', value: 'expressive' },
  ];

  protected readonly dirty = computed(
    () => this.workspaceName().trim() !== this.initialName(),
  );

  protected save(): void {
    const trimmed = this.workspaceName().trim();
    if (!trimmed) return;
    this.initialName.set(trimmed);
    this.savedMessage.set('Workspace settings saved.');
    this.saved.emit({
      name: trimmed,
      emailDigest: this.emailDigest(),
      releaseAlerts: this.releaseAlerts(),
    });
  }

  protected reset(): void {
    this.workspaceName.set(this.initialName());
    this.savedMessage.set('');
  }

  protected setTheme(value: unknown): void {
    if (typeof value === 'string') {
      this.theme.setTheme(value as NeuralThemeName);
    }
  }

  protected setMotion(value: unknown): void {
    if (value === 'standard' || value === 'expressive') {
      this.theme.setMotionScheme(value as NeuralMotionScheme);
    }
  }
}
