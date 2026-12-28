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
  NStatCard,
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
  attachmentsSample,
  billingPlans,
  cartRates,
  comparisonColumns,
  deliveriesSample,
  heroStats,
  landingPillars,
  seatPricingSample,
  chatMessagesSample,
  promptPresetSample,
} from './samples';
import {
  answer,
  apiKeysDemo,
  dictate,
  findPromo,
  runPrompt,
  save,
  syncSource,
} from './services';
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

const demo: AccessGateway & RegistrationGateway = {
  async signIn({ email, password }) {
    await save();
    return email === 'demo@example.com' && password === 'NeuralDemo42!'
      ? 'authenticated'
      : 'rejected';
  },
  async requestReset() {
    await save();
  },
  async register({ email }) {
    await save();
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
    NStatCard,
  ],
  template: `
    @switch (slug) {
      @case ('app-shell') {
        <n-workspace-shell
          workspaceName="Neural Cloud"
          userName="Sofia Rocha"
          environment="Production"
          [items]="shellNavItems"
          #shell
          (navigated)="result.set('Navigated to · ' + $event.label)"
        >
          <p>{{ shell.shell.activeItem()?.summary }}</p>
          <div class="demo-stats">
            <n-stat-card label="Requests" value="1.2M" trend="up" trendValue="8%" />
            <n-stat-card label="p95 latency" value="84" unit="ms" trend="down" trendValue="6%" deltaTone="success" />
            <n-stat-card label="Uptime" value="99.98" unit="%" />
          </div>
        </n-workspace-shell>
      }
      @case ('page-header') {
        <n-workspace-page-header
          title="Neural Cloud v2.4"
          subtitle="Production deployment pipeline, telemetry and environment controls."
          status="Healthy"
          [breadcrumb]="pageHeaderBreadcrumb"
          [meta]="pageHeaderMeta"
          [tabs]="pageHeaderTabs"
          (tabChanged)="result.set('Switched tab · ' + $event.label)"
          (actionTriggered)="result.set('Triggered action · ' + $event)"
        />
      }
      @case ('confirm-modal') {
        <n-confirm-delete-modal
          resourceName="neural-prod"
          resourceType="production cluster"
          [consequences]="consequences"
          [remove]="save"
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
          eyebrow="Built for Angular 22"
          headline="Build Angular apps with parts you already trust"
          subtitle="Components, blocks and design tokens that work together, with SSR and accessibility from the start."
          primaryLabel="Start building"
          secondaryLabel="See the demos"
          [stats]="heroStats"
          [highlights]="heroHighlights"
          (primaryAction)="result.set('Start building')"
          (secondaryAction)="result.set('See the demos')"
        />
      }
      @case ('features') {
        <n-feature-bento
          title="Built for Angular teams"
          subtitle="What you get with every block."
          [features]="featureItems"
          (selected)="result.set('Selected capability · ' + $event.title)"
        />
      }
      @case ('pricing') {
        <n-pricing-tiers
          title="Simple pricing"
          subtitle="Start free. Pay when your team grows."
          [plans]="pricingPlans"
          (selected)="onPlanSelected($event)"
        />
      }
      @case ('product-grid') {
        <n-product-grid
          title="Desk hardware"
          [products]="productItems"
          (added)="result.set('Added to bag · ' + $event.name)"
        />
      }
      @case ('cart') {
        <n-cart-summary
          [items]="cartItems"
          [rates]="cartRates"
          [findPromo]="findPromo"
          (checkout)="onCheckout($event)"
        />
      }
      @case ('billing-page') {
        <n-billing-page
          [account]="billingAccountSample"
          [plans]="billingPlans"
          [changePlan]="save"
          (planChanged)="result.set('Plan · ' + $event.name)"
          (invoiceDownloaded)="result.set('Downloaded invoice · ' + $event.id)"
        />
      }
      @case ('launch-landing') {
        <n-launch-landing
          badge="Public beta"
          headline="The Angular library for teams in a hurry"
          subtitle="Leave your email and be the first to try the new blocks."
          actionLabel="Join the beta"
          heroImage="images/orbital-earth-network.jpg"
          [join]="save"
          [proofs]="['Works with SSR', 'Free to copy', 'MIT license']"
          [pillars]="landingPillars"
          [faqs]="landingFaqs"
          (joined)="result.set('Waitlist joined · ' + $event)"
        />
      }
      @case ('checkout') {
        <n-express-checkout
          [subtotal]="205"
          [deliveries]="deliveriesSample"
          payment="Visa •••• 4242"
          [place]="save"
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
          note="Free shipping on every order"
          (quickAdded)="result.set('Quick added · ' + $event.item + ' (' + $event.finish + ')')"
        />
      }
      @case ('command-palette') {
        <n-command-palette
          [commands]="commandEntriesSample"
          [pinned]="['c-deploy']"
          (executed)="result.set('Executed · ' + $event.label)"
        />
      }
      @case ('data-table') {
        <n-service-table
          title="Edge services"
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
        <n-testimonials-grid
          subtitle="Sample quotes. Replace them with yours."
          [items]="testimonialsSample"
        />
      }
      @case ('product-detail') {
        <n-product-detail
          [product]="productSpecSample"
          (addedToCart)="result.set('Added ' + $event.quantity + '× ' + $event.variant.finish + ' (' + $event.variant.capacity + ')')"
        />
      }
      @case ('ai-chat') {
        <n-ai-chat
          [models]="['Gemini 2.5 Pro', 'Gemini 2.5 Flash', 'Claude Sonnet 5.6']"
          [messages]="chatMessagesSample"
          [starters]="['Refactor inputs to signals', 'Is my component ready for SSR?']"
          [respond]="answer"
          (promptSent)="result.set('Sent to ' + $event.model + ' · ' + $event.prompt)"
        />
      }
      @case ('agent-trace') {
        <n-agent-trace
          runId="run_8f2a9c"
          [steps]="agentTraceStepsSample"
          (stepInspected)="result.set('Inspecting span · ' + $event.name)"
        />
      }
      @case ('prompt-playground') {
        <n-prompt-playground
          [models]="['Gemini 2.5 Pro', 'Gemini 2.5 Flash', 'Claude Sonnet 5.6']"
          [preset]="promptPresetSample"
          [run]="runPrompt"
          (completed)="result.set('Completed run on ' + $event.model)"
        />
      }
      @case ('rag-sources') {
        <n-rag-sources
          [sources]="ragSourcesSample"
          question="How do design tokens handle dark themes?"
          [sync]="syncSource"
          (reindexed)="result.set('Indexed again · ' + $event.name)"
        />
      }
      @case ('eval-scorecard') {
        <n-eval-scorecard
          candidateLabel="Gemini 2.5 Pro · v2.4"
          baselineLabel="v2.3"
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
          [gateway]="apiKeysDemo"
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
          [attachments]="attachmentsSample"
          [dictate]="dictate"
          (submitted)="result.set('Dispatched (' + $event.mode + ') · ' + $event.prompt)"
        />
      }
      @case ('comparison-table') {
        <n-comparison-matrix
          title="Compare your options"
          subtitle="Three ways to build the interface of an Angular app."
          [columns]="comparisonColumns"
          [rows]="comparisonRowsSample"
          (ctaClicked)="result.set('Migration guide opened')"
        />
      }
      @case ('subscription-builder') {
        <n-subscription-builder
          [pricing]="seatPricingSample"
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
  readonly pageHeaderBreadcrumb = [
    { label: 'Workspaces' },
    { label: 'Core' },
    { label: 'Neural Cloud' },
  ];
  readonly consequences = [
    'All the deployments and their routes stop at once.',
    'The variables and the logs are deleted.',
  ];
  readonly save = save;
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
  readonly attachmentsSample = attachmentsSample;
  readonly chatMessagesSample = chatMessagesSample;
  readonly promptPresetSample = promptPresetSample;
  readonly billingPlans = billingPlans;
  readonly cartRates = cartRates;
  readonly comparisonColumns = comparisonColumns;
  readonly deliveriesSample = deliveriesSample;
  readonly heroStats = heroStats;
  readonly landingPillars = landingPillars;
  readonly seatPricingSample = seatPricingSample;
  readonly findPromo = findPromo;
  readonly answer = answer;
  readonly apiKeysDemo = apiKeysDemo;
  readonly dictate = dictate;
  readonly runPrompt = runPrompt;
  readonly syncSource = syncSource;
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
