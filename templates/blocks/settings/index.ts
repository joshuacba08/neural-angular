import {
  Component,
  inject,
  input,
  OnChanges,
  output,
} from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
  NSwitch,
  type NIconName,
} from '@neuralangular/angular-ui';
import {
  SettingsFormStore,
  type SettingsSection,
  type WorkspaceSettings,
} from './settings.store';
export * from './settings.store';

@Component({
  selector: 'n-settings-panel',
  imports: [NBadge, NButton, NCard, NIcon, NInput, NSwitch],
  providers: [SettingsFormStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .split {
      display: grid;
      grid-template-columns: 190px minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }
    .menu {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .fields {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 0;
      border-bottom: 1px solid var(--n-border-1);
    }
    @container (max-width: 520px) {
      .split {
        grid-template-columns: 1fr;
      }
      .menu {
        flex-direction: row;
        overflow-x: auto;
      }
      .menu .nav-btn {
        width: auto;
      }
    }
  `,
  templateUrl: './settings.html',
})
export class SettingsPanel implements OnChanges {
  readonly settings = input.required<WorkspaceSettings>();
  readonly saved = output<WorkspaceSettings>();
  readonly store = inject(SettingsFormStore);

  readonly sections: readonly { id: SettingsSection; label: string; icon: NIconName }[] = [
    { id: 'general', label: 'General', icon: 'settings' },
    { id: 'notifications', label: 'Notifications', icon: 'bell' },
    { id: 'security', label: 'Security', icon: 'shield' },
  ];

  ngOnChanges() {
    this.store.load(this.settings());
  }

  save() {
    if (!this.store.dirty() || !this.store.valid()) return;
    this.saved.emit(this.store.commit());
  }
}
