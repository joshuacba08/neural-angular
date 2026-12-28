import type { ChatReply, ChatResponder } from '../../../templates/blocks/ai-chat';
import type { ApiKeysGateway } from '../../../templates/blocks/api-keys';
import type { CartPromo } from '../../../templates/blocks/cart';
import type { PromptRunner } from '../../../templates/blocks/prompt-playground';
import type { KnowledgeSource } from '../../../templates/blocks/rag-sources';
import type { Dictation } from '../../../templates/blocks/voice-composer';

// Stand-ins for a backend, so that the demos work without one.

// Add `&fail` to the address of a demo to see the error of its first call.
let fail = new URL(location.href).searchParams.has('fail');

const wait = async (ms: number) => {
  await new Promise<void>((resolve) => setTimeout(resolve, ms));
  if (fail) {
    fail = false;
    throw new Error('Demo error');
  }
};

/** For the blocks that only need to know that something was saved. */
export const save = () => wait(600);

const replies: readonly (ChatReply & { about: string })[] = [
  {
    about: 'signal',
    thinking: 'The component has setters that copy inputs to fields.',
    toolUsed: 'Read 4 components',
    text: 'Change each @Input() to input(), and each value that depends on it to computed(). Then you can delete the setters.',
    citations: ['signals.md'],
    tokens: 164,
  },
  {
    about: 'ssr',
    thinking: 'Look for window, document and localStorage.',
    toolUsed: 'Read 12 files',
    text: 'Yes. When you need to measure an element, do it in afterNextRender(), and inject DOCUMENT instead of using the global one.',
    citations: ['ssr.md'],
    tokens: 152,
  },
  {
    about: '',
    text: 'This is a demo, so I only have a few answers. In your project, this text comes from your model.',
    tokens: 31,
  },
];

export const answer: ChatResponder = async ({ prompt }) => {
  await wait(900);
  const text = prompt.toLowerCase();
  const { about: _, ...reply } =
    replies.find(({ about }) => text.includes(about)) ?? replies[2];
  return reply;
};

export const runPrompt: PromptRunner = async ({ model, temperature, prompt }) => {
  await wait(500);
  return {
    text: `${model}, temperature ${temperature}\n\n${prompt}\n\n1. Keep the items in a private signal.\n2. Calculate the total with computed().\n3. Change them only through methods.`,
    tokens: 96 + Math.round(prompt.length / 4),
  };
};

export const syncSource = async (source: KnowledgeSource) => {
  await wait(700);
  return source.chunks + 4;
};

let created = 0;
export const apiKeysDemo: ApiKeysGateway = {
  async create(name, scope) {
    await wait(500);
    const id = `demo-${++created}`;
    return {
      secret: `nk_demo_${id}_this_is_not_a_real_key`,
      record: {
        id,
        name,
        scope,
        prefix: `nk_demo_${id}••••`,
        lastUsed: 'Never used',
      },
    };
  },
  async revoke() {
    await wait(500);
  },
};

export const dictate: Dictation = (stop) =>
  new Promise((resolve) => {
    stop.addEventListener('abort', async () => {
      await wait(500);
      resolve('Check our routes for hydration errors');
    });
  });

export const findPromo = async (code: string): Promise<CartPromo | null> => {
  await wait(400);
  return code.toUpperCase() === 'NEURAL20'
    ? { code: 'NEURAL20', rate: 0.2 }
    : null;
};
