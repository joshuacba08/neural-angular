import {
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  InjectionToken,
  signal,
} from '@angular/core';
import {
  NeuralThemeService,
  provideNeuralTheme,
  NMessage,
} from '@neuralangular/angular-ui';
import { bootstrapApplication } from '@angular/platform-browser';
import { SalesOverview } from '../../../templates/blocks/analytics';
import { TeamPicker, type Member } from '../../../templates/blocks/directory';
import { ActivityInbox } from '../../../templates/blocks/inbox';
import { AssetLibrary } from '../../../templates/blocks/library';
import { albums, sales, members, notices } from './samples';
import {
  SignIn,
  ActivityPanel,
  provideSignIn,
  type AccessGateway,
} from '../../../templates/blocks/sign-in';
import {
  SignUp,
  StoriesPanel,
  provideSignUp,
  type RegistrationGateway,
} from '../../../templates/blocks/sign-up';

const DEMO = new InjectionToken<AccessGateway & RegistrationGateway>('Demo');

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 600));
const demo: AccessGateway & RegistrationGateway = {
  async signIn({ email, password }) {
    await delay();
    return email === 'demo@example.com' && password === 'NeuralDemo42!'
      ? 'authenticated'
      : 'rejected';
  },
  async requestReset() {
    await delay();
  },
  async register({ email }) {
    await delay();
    return email.toLowerCase() === 'demo@example.com'
      ? 'account-exists'
      : 'confirmation-required';
  },
};

@Component({
  selector: 'demo-block-preview',
  imports: [
    SignIn,
    SignUp,
    StoriesPanel,
    ActivityPanel,
    SalesOverview,
    TeamPicker,
    ActivityInbox,
    AssetLibrary,
    NMessage,
  ],
  template: `
    @switch (slug) {
      @case ('analytics') {
        <n-sales-overview [sales]="sales" />
      }
      @case ('inbox') {
        <n-activity-inbox
          [notices]="notices()"
          (changed)="notices.set($event)"
        />
      }
      @case ('directory') {
        <n-team-picker [members]="members" (confirmed)="saveTeam($event)" />
      }
      @case ('library') {
        <n-asset-library
          [albums]="albums"
          (picked)="result.set('Selected image · ' + $event.name)"
        />
      }
      @case ('sign-up') {
        <n-sign-up termsUrl="/blocks/application/forms/sign-up#demo-terms">
          <div actions>
            Already have an account?
            <a target="_top" href="/blocks/application/forms/sign-in"
              >Sign in</a
            >
          </div>
          <n-stories-panel feature />
        </n-sign-up>
      }
      @case ('sign-in') {
        <n-sign-in>
          <div actions>
            New here?
            <a target="_top" href="/blocks/application/forms/sign-up"
              >Create an account</a
            >
          </div>
          <n-activity-panel feature />
        </n-sign-in>
      }
    }
    @if (result()) {
      <n-message severity="success" [showIcon]="false" [text]="result()" />
    }
  `,
})
class BlockPreview {
  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(NeuralThemeService);
  readonly slug =
    new URL(this.document.URL).searchParams.get('block') ?? 'sign-in';
  readonly sales = sales;
  readonly members = members;
  readonly albums = albums;
  readonly notices = signal(notices);
  readonly result = signal('');

  saveTeam(team: Member[]) {
    this.result.set(
      'Confirmed team · ' + team.map((member) => member.name).join(', '),
    );
  }

  constructor() {
    const host =
      this.document.defaultView?.frameElement?.ownerDocument.documentElement;
    if (!host) return;

    const sync = () =>
      this.theme.setTheme(
        host.dataset['siteTheme'] === 'light' ? 'light' : 'dark',
      );
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(host, { attributeFilter: ['data-site-theme'] });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }
}

bootstrapApplication(BlockPreview, {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: window.self === window.top,
      storageKey: 'neural-site-theme',
    }),
    { provide: DEMO, useValue: demo },
    provideSignIn(DEMO),
    provideSignUp(DEMO),
  ],
}).catch(console.error);
