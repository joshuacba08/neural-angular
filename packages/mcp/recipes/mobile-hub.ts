import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { NeuralMobileService } from '@neuralangular/angular-mobile';
import {
  NAppBar,
  NBottomNav,
  NBottomNavItem,
  NBottomSheet,
  NButton,
  NEmptyState,
  NIcon,
  NStatCard,
} from '@neuralangular/angular-ui';

type MobileTab = 'home' | 'activity' | 'profile';

@Component({
  selector: 'app-mobile-hub',
  imports: [
    NAppBar,
    NBottomNav,
    NBottomNavItem,
    NBottomSheet,
    NButton,
    NEmptyState,
    NIcon,
    NStatCard,
  ],
  template: `
    <div class="shell">
      <n-app-bar
        [title]="tabTitle()"
        [subtitle]="mobile.platform"
        [sticky]="true"
      >
        <n-button
          nAppBarEnd
          variant="ghost"
          aria-label="Quick actions"
          (click)="openSheet()"
        >
          <n-icon name="plus" />
        </n-button>
      </n-app-bar>

      <main class="content">
        @if (tab() === 'home') {
          <div class="grid">
            <n-stat-card
              label="Active runs"
              [value]="12"
              delta="+3 today"
              deltaTone="success"
            />
            <n-stat-card
              label="Latency"
              [value]="184"
              unit="ms"
              delta="-12%"
              deltaTone="success"
            />
          </div>
        } @else {
          <n-empty-state
            icon="inbox"
            title="All caught up"
            description="New items will appear here as soon as they arrive."
          >
            <n-button variant="primary" (click)="openSheet()">
              Create item
            </n-button>
          </n-empty-state>
        }
      </main>

      <n-bottom-nav [fixed]="true" ariaLabel="Primary mobile navigation">
        <n-bottom-nav-item
          icon="home"
          label="Home"
          [active]="tab() === 'home'"
          (itemClick)="selectTab('home')"
        />
        <n-bottom-nav-item
          icon="activity"
          label="Activity"
          [badge]="3"
          [active]="tab() === 'activity'"
          (itemClick)="selectTab('activity')"
        />
        <n-bottom-nav-item
          icon="user"
          label="Profile"
          [active]="tab() === 'profile'"
          (itemClick)="selectTab('profile')"
        />
      </n-bottom-nav>

      <n-bottom-sheet
        [(visible)]="sheetOpen"
        header="Quick action"
        description="Choose what to create from your phone."
      >
        <div class="sheet-actions">
          <n-button variant="primary" fullWidth (click)="sheetOpen.set(false)">
            New note
          </n-button>
          <n-button
            variant="secondary"
            fullWidth
            (click)="sheetOpen.set(false)"
          >
            Upload photo
          </n-button>
        </div>
      </n-bottom-sheet>
    </div>
  `,
  styles: `
    .shell {
      display: grid;
      grid-template-rows: auto 1fr;
      min-height: 100dvh;
      background: var(--n-bg-canvas);
    }
    .content {
      padding: var(--n-space-4);
      padding-bottom: calc(
        var(--n-bottom-nav-height) + var(--n-safe-bottom) + var(--n-space-6)
      );
    }
    .grid {
      display: grid;
      gap: var(--n-space-3);
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    }
    .sheet-actions {
      display: grid;
      gap: var(--n-space-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileHub {
  protected readonly mobile = inject(NeuralMobileService);
  protected readonly tab = signal<MobileTab>('home');
  protected readonly sheetOpen = signal(false);

  constructor() {
    const removeBack = this.mobile.onBack(() => {
      if (this.sheetOpen()) {
        this.sheetOpen.set(false);
        return true;
      }
      if (this.tab() !== 'home') {
        this.tab.set('home');
        return true;
      }
      return false;
    });
    inject(DestroyRef).onDestroy(removeBack);
  }

  protected tabTitle(): string {
    const current = this.tab();
    if (current === 'activity') return 'Activity';
    if (current === 'profile') return 'Profile';
    return 'Home';
  }

  protected selectTab(next: MobileTab): void {
    this.tab.set(next);
    this.mobile.haptic('light');
  }

  protected openSheet(): void {
    this.sheetOpen.set(true);
    this.mobile.haptic('light');
  }
}
