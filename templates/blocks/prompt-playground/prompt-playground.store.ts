import { computed, linkedSignal, signal, type Signal } from '@angular/core';

export interface PromptPreset {
  readonly system: string;
  /** Text with variables, such as {{name}}. */
  readonly template: string;
  readonly variables: Readonly<Record<string, string>>;
}

export interface PromptRequest {
  readonly model: string;
  readonly temperature: number;
  readonly system: string;
  readonly prompt: string;
}

export interface PromptResult {
  readonly text: string;
  readonly tokens?: number;
}

export type PromptRunner = (request: PromptRequest) => Promise<PromptResult>;

const VARIABLE = /\{\{\s*(\w+)\s*\}\}/g;

export class PromptPlaygroundStore {
  private readonly modelState = linkedSignal(() => this.models()[0] ?? '');
  private readonly temperatureState = signal(0.3);
  private readonly systemState = linkedSignal(() => this.preset().system);
  private readonly templateState = linkedSignal(() => this.preset().template);
  private readonly variablesState = linkedSignal(() => this.preset().variables);
  private readonly runningState = signal(false);
  private readonly errorState = signal('');
  private readonly resultState = signal<
    (PromptResult & { readonly latencyMs: number }) | null
  >(null);

  readonly model = this.modelState.asReadonly();
  readonly temperature = this.temperatureState.asReadonly();
  readonly system = this.systemState.asReadonly();
  readonly template = this.templateState.asReadonly();
  readonly variables = this.variablesState.asReadonly();
  readonly running = this.runningState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly result = this.resultState.asReadonly();

  readonly detectedVars = computed(() => [
    ...new Set(Array.from(this.template().matchAll(VARIABLE), (m) => m[1])),
  ]);
  readonly missingVars = computed(() =>
    this.detectedVars().filter((key) => !this.variables()[key]?.trim()),
  );
  readonly prompt = computed(() =>
    this.template().replace(
      VARIABLE,
      (text, key: string) => this.variables()[key]?.trim() || text,
    ),
  );
  readonly canRun = computed(
    () =>
      !this.running() &&
      this.template().trim() !== '' &&
      !this.missingVars().length,
  );

  constructor(
    private readonly models: Signal<readonly string[]>,
    private readonly preset: Signal<PromptPreset>,
  ) {}

  selectModel(model: string) {
    this.modelState.set(model);
  }

  selectTemperature(temperature: number) {
    this.temperatureState.set(temperature);
  }

  editSystem(text: string) {
    this.systemState.set(text);
  }

  editTemplate(text: string) {
    this.templateState.set(text);
  }

  setVar(key: string, value: string) {
    this.variablesState.update((variables) => ({ ...variables, [key]: value }));
  }

  /** Returns the request and its result, or null if there is none. */
  async run(runner: PromptRunner) {
    if (!this.canRun()) return null;
    const request: PromptRequest = {
      model: this.model(),
      temperature: this.temperature(),
      system: this.system(),
      prompt: this.prompt(),
    };
    this.runningState.set(true);
    this.errorState.set('');
    const start = performance.now();
    try {
      const result = await runner(request);
      const latencyMs = Math.round(performance.now() - start);
      this.resultState.set({ ...result, latencyMs });
      return { request, result };
    } catch {
      this.errorState.set('The prompt did not run. Please try again.');
      return null;
    } finally {
      this.runningState.set(false);
    }
  }
}
