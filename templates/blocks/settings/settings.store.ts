import { computed, Injectable, signal } from '@angular/core';

export type SettingsSection = 'general' | 'notifications' | 'security';

export interface WorkspaceSettings {
  readonly workspaceName: string;
  readonly domain: string;
  readonly region: string;
  readonly deployAlerts: boolean;
  readonly weeklyDigest: boolean;
  readonly enforceSso: boolean;
}

const EMPTY: WorkspaceSettings = {
  workspaceName: '',
  domain: '',
  region: '',
  deployAlerts: false,
  weeklyDigest: false,
  enforceSso: false,
};

@Injectable()
export class SettingsFormStore {
  private readonly sectionState = signal<SettingsSection>('general');
  private readonly baseline = signal<WorkspaceSettings>(EMPTY);
  private readonly draftState = signal<WorkspaceSettings>(EMPTY);
  readonly section = this.sectionState.asReadonly();
  readonly draft = this.draftState.asReadonly();

  readonly dirty = computed(
    () => JSON.stringify(this.draft()) !== JSON.stringify(this.baseline()),
  );

  readonly valid = computed(() => this.draft().workspaceName.trim() !== '');

  load(initial: WorkspaceSettings) {
    this.baseline.set(initial);
    this.draftState.set(initial);
  }

  selectSection(section: SettingsSection) {
    this.sectionState.set(section);
  }

  patch(partial: Partial<WorkspaceSettings>) {
    this.draftState.update((current) => ({ ...current, ...partial }));
  }

  discard() {
    this.draftState.set(this.baseline());
  }

  commit(): WorkspaceSettings {
    const next = this.draft();
    this.baseline.set(next);
    return next;
  }
}
