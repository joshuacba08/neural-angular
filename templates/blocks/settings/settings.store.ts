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

@Injectable()
export class SettingsFormStore {
  readonly section = signal<SettingsSection>('general');
  private readonly baseline = signal<WorkspaceSettings>({
    workspaceName: 'Neural Studio',
    domain: 'studio.neural.dev',
    region: 'us-east-1',
    deployAlerts: true,
    weeklyDigest: false,
    enforceSso: true,
  });
  readonly draft = signal<WorkspaceSettings>(this.baseline());

  readonly dirty = computed(
    () => JSON.stringify(this.draft()) !== JSON.stringify(this.baseline()),
  );

  load(initial: WorkspaceSettings) {
    this.baseline.set(initial);
    this.draft.set(initial);
  }

  selectSection(section: SettingsSection) {
    this.section.set(section);
  }

  patch(partial: Partial<WorkspaceSettings>) {
    this.draft.update((current) => ({ ...current, ...partial }));
  }

  discard() {
    this.draft.set(this.baseline());
  }

  commit(): WorkspaceSettings {
    const next = this.draft();
    this.baseline.set(next);
    return next;
  }
}
