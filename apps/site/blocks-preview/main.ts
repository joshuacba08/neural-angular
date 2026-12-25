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
  provideNeuralIcons,
  provideNeuralTheme,
  NMessage,
} from '@neuralangular/angular-ui';
import { bootstrapApplication } from '@angular/platform-browser';
import { SalesOverview } from '../../../templates/blocks/analytics';
import { TeamPicker, type Member } from '../../../templates/blocks/directory';
import { ActivityInbox } from '../../../templates/blocks/inbox';
import { AssetLibrary } from '../../../templates/blocks/library';
import { WorkspacePageHeader } from '../../../templates/blocks/page-header';
import {
  PricingTiers,
  type PlanSelection,
} from '../../../templates/blocks/pricing';
import { CartSummary, type CartSnapshot } from '../../../templates/blocks/cart';
import { WorkspaceShell } from '../../../templates/blocks/app-shell';
import { ConfirmDeleteModal } from '../../../templates/blocks/confirm-modal';
import { SettingsPanel } from '../../../templates/blocks/settings';
import { HeroSection } from '../../../templates/blocks/hero';
import { FeatureBento } from '../../../templates/blocks/features';
import { ProductGrid } from '../../../templates/blocks/product-grid';
import { BillingPage } from '../../../templates/blocks/billing-page';
import { LaunchLanding } from '../../../templates/blocks/launch-landing';
import { ExpressCheckout } from '../../../templates/blocks/checkout';
import { OrderHistory } from '../../../templates/blocks/order-history';
import { StorefrontHero } from '../../../templates/blocks/storefront';
import { CommandPalette } from '../../../templates/blocks/command-palette';
import { ServiceTable } from '../../../templates/blocks/data-table';
import { OnboardingChecklist } from '../../../templates/blocks/onboarding-checklist';
import { TestimonialsGrid } from '../../../templates/blocks/testimonials';
import { ProductDetail } from '../../../templates/blocks/product-detail';
import { AiChatWorkspace } from '../../../templates/blocks/ai-chat';
import { AgentRunTrace } from '../../../templates/blocks/agent-trace';
import { PromptPlayground } from '../../../templates/blocks/prompt-playground';
import { KnowledgeRagSources } from '../../../templates/blocks/rag-sources';
import { ModelEvalScorecard } from '../../../templates/blocks/eval-scorecard';
import { KanbanBoard } from '../../../templates/blocks/kanban-board';
import { ApiKeysManager } from '../../../templates/blocks/api-keys';
import { McpToolRegistry } from '../../../templates/blocks/mcp-tools';
import { VoiceComposer } from '../../../templates/blocks/voice-composer';
import { ComparisonMatrix } from '../../../templates/blocks/comparison-table';
import { SubscriptionBuilder } from '../../../templates/blocks/subscription-builder';
import {
  albums,
  sales,
  members,
  notices,
  pageHeaderMeta,
  pageHeaderTabs,
  pricingPlans,
  cartItems,
  shellNavItems,
  workspaceSettingsSample,
  heroHighlights,
  featureItems,
  productItems,
  billingAccountSample,
  landingFaqs,
  customerOrdersSample,
  storefrontCollections,
  commandEntriesSample,
  serviceRowsSample,
  onboardingStepsSample,
  testimonialsSample,
  productSpecSample,
  agentTraceStepsSample,
  ragSourcesSample,
  evalCasesSample,
  kanbanTasksSample,
  apiKeysSample,
  mcpServersSample,
  comparisonRowsSample,
  subscriptionAddonsSample,
} from './samples';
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
    WorkspacePageHeader,
    PricingTiers,
    CartSummary,
    WorkspaceShell,
    ConfirmDeleteModal,
    SettingsPanel,
    HeroSection,
    FeatureBento,
    ProductGrid,
    BillingPage,
    LaunchLanding,
    ExpressCheckout,
    OrderHistory,
    StorefrontHero,
    CommandPalette,
    ServiceTable,
    OnboardingChecklist,
    TestimonialsGrid,
    ProductDetail,
    AiChatWorkspace,
    AgentRunTrace,
    PromptPlayground,
    KnowledgeRagSources,
    ModelEvalScorecard,
    KanbanBoard,
    ApiKeysManager,
    McpToolRegistry,
    VoiceComposer,
    ComparisonMatrix,
    SubscriptionBuilder,
    NMessage,
  ],
  template: `
    @switch (slug) {
      @case ('app-shell') {
        <n-workspace-shell
          workspaceName="Neural Cloud"
          [items]="shellNavItems"
          (navigated)="result.set('Navigated to · ' + $event.label)"
        />
      }
      @case ('page-header') {
        <n-workspace-page-header
          title="Neural Cloud v2.4"
          subtitle="Production deployment pipeline, telemetry and environment controls."
          status="Healthy"
          [meta]="pageHeaderMeta"
          [tabs]="pageHeaderTabs"
          (tabChanged)="result.set('Switched tab · ' + $event.label)"
          (actionTriggered)="result.set('Triggered action · ' + $event)"
        />
      }
      @case ('confirm-modal') {
        <n-confirm-delete-modal
          resourceName="neural-prod"
          (confirmed)="result.set('Confirmed deletion · ' + $event)"
        />
      }
      @case ('settings') {
        <n-settings-panel
          [settings]="workspaceSettingsSample"
          (saved)="result.set('Saved settings · ' + $event.workspaceName)"
        />
      }
      @case ('hero') {
        <n-hero-section
          [highlights]="heroHighlights"
          (primaryAction)="result.set('Primary CTA · Start building')"
          (secondaryAction)="result.set('Secondary CTA · Explore live demos')"
        />
      }
      @case ('features') {
        <n-feature-bento
          [features]="featureItems"
          (selected)="result.set('Selected capability · ' + $event.title)"
        />
      }
      @case ('pricing') {
        <n-pricing-tiers
          [plans]="pricingPlans"
          (selected)="onPlanSelected($event)"
        />
      }
      @case ('product-grid') {
        <n-product-grid
          [products]="productItems"
          (added)="result.set('Added to bag · ' + $event.name)"
        />
      }
      @case ('cart') {
        <n-cart-summary
          [items]="cartItems"
          (checkout)="onCheckout($event)"
        />
      }
      @case ('billing-page') {
        <n-billing-page
          [account]="billingAccountSample"
          (planChanged)="result.set('Switched plan · ' + $event)"
          (invoiceDownloaded)="result.set('Downloaded invoice · ' + $event.id)"
        />
      }
      @case ('launch-landing') {
        <n-launch-landing
          [faqs]="landingFaqs"
          (joined)="result.set('Waitlist joined · ' + $event)"
        />
      }
      @case ('checkout') {
        <n-express-checkout
          [subtotal]="205"
          (completed)="result.set('Order placed · $' + $event.total)"
        />
      }
      @case ('order-history') {
        <n-order-history
          [orders]="customerOrdersSample"
          (reordered)="result.set('Reordered · ' + $event.id)"
        />
      }
      @case ('storefront') {
        <n-storefront-hero
          [collections]="storefrontCollections"
          (quickAdded)="result.set('Quick added · ' + $event.item + ' (' + $event.finish + ')')"
        />
      }
      @case ('command-palette') {
        <n-command-palette
          [commands]="commandEntriesSample"
          (executed)="result.set('Executed · ' + $event.label)"
        />
      }
      @case ('data-table') {
        <n-service-table
          [rows]="serviceRowsSample"
          (bulkAction)="result.set('Bulk ' + $event.action + ' · ' + $event.rows.length + ' services')"
        />
      }
      @case ('onboarding-checklist') {
        <n-onboarding-checklist
          [steps]="onboardingStepsSample"
          (stepTriggered)="result.set(($event.done ? 'Completed · ' : 'Reopened · ') + $event.title)"
        />
      }
      @case ('testimonials') {
        <n-testimonials-grid [items]="testimonialsSample" />
      }
      @case ('product-detail') {
        <n-product-detail
          [product]="productSpecSample"
          (addedToCart)="result.set('Added ' + $event.quantity + '× ' + $event.variant.finish + ' (' + $event.variant.capacity + ')')"
        />
      }
      @case ('ai-chat') {
        <n-ai-chat
          (promptSent)="result.set('Sent to ' + $event.model + ' · ' + $event.prompt)"
        />
      }
      @case ('agent-trace') {
        <n-agent-trace
          [steps]="agentTraceStepsSample"
          (stepInspected)="result.set('Inspecting span · ' + $event.name)"
        />
      }
      @case ('prompt-playground') {
        <n-prompt-playground
          (completed)="result.set('Completed run on ' + $event.model)"
        />
      }
      @case ('rag-sources') {
        <n-rag-sources
          [sources]="ragSourcesSample"
          (reindexed)="result.set('Re-indexing · ' + $event.name)"
        />
      }
      @case ('eval-scorecard') {
        <n-eval-scorecard
          [cases]="evalCasesSample"
          (approved)="result.set('Promoted model · ' + $event)"
        />
      }
      @case ('kanban-board') {
        <n-kanban-board
          [tasks]="kanbanTasksSample"
          (moved)="result.set('Moved · ' + $event.title + ' → ' + $event.column)"
        />
      }
      @case ('api-keys') {
        <n-api-keys
          [keys]="apiKeysSample"
          (created)="result.set('Created token · ' + $event.name)"
          (revoked)="result.set('Revoked token · ' + $event.name)"
        />
      }
      @case ('mcp-tools') {
        <n-mcp-tools
          [servers]="mcpServersSample"
          (policyChanged)="result.set('Updated policy · ' + $event.id + ' → ' + $event.permission)"
        />
      }
      @case ('voice-composer') {
        <n-voice-composer
          (submitted)="result.set('Dispatched (' + $event.mode + ') · ' + $event.prompt)"
        />
      }
      @case ('comparison-table') {
        <n-comparison-matrix
          [rows]="comparisonRowsSample"
          (ctaClicked)="result.set('Migration guide opened')"
        />
      }
      @case ('subscription-builder') {
        <n-subscription-builder
          [addons]="subscriptionAddonsSample"
          (configured)="result.set('Plan ready · ' + $event.seats + ' seats (' + $event.billing + ') · $' + $event.monthlyTotal + '/mo')"
        />
      }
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
  readonly pageHeaderMeta = pageHeaderMeta;
  readonly pageHeaderTabs = pageHeaderTabs;
  readonly pricingPlans = pricingPlans;
  readonly cartItems = cartItems;
  readonly shellNavItems = shellNavItems;
  readonly workspaceSettingsSample = workspaceSettingsSample;
  readonly heroHighlights = heroHighlights;
  readonly featureItems = featureItems;
  readonly productItems = productItems;
  readonly billingAccountSample = billingAccountSample;
  readonly landingFaqs = landingFaqs;
  readonly customerOrdersSample = customerOrdersSample;
  readonly storefrontCollections = storefrontCollections;
  readonly commandEntriesSample = commandEntriesSample;
  readonly serviceRowsSample = serviceRowsSample;
  readonly onboardingStepsSample = onboardingStepsSample;
  readonly testimonialsSample = testimonialsSample;
  readonly productSpecSample = productSpecSample;
  readonly agentTraceStepsSample = agentTraceStepsSample;
  readonly ragSourcesSample = ragSourcesSample;
  readonly evalCasesSample = evalCasesSample;
  readonly kanbanTasksSample = kanbanTasksSample;
  readonly apiKeysSample = apiKeysSample;
  readonly mcpServersSample = mcpServersSample;
  readonly comparisonRowsSample = comparisonRowsSample;
  readonly subscriptionAddonsSample = subscriptionAddonsSample;
  readonly notices = signal(notices);
  readonly result = signal('');

  saveTeam(team: Member[]) {
    this.result.set(
      'Confirmed team · ' + team.map((member) => member.name).join(', '),
    );
  }

  onPlanSelected(selection: PlanSelection) {
    this.result.set(
      `Selected ${selection.plan.name} (${selection.billing}) · $${selection.unitPrice}/mo`,
    );
  }

  onCheckout(snapshot: CartSnapshot) {
    this.result.set(
      `Checkout ready · ${snapshot.items.length} line items · $${snapshot.total.toFixed(2)}`,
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
    provideNeuralIcons(),
  ],
}).catch(console.error);
