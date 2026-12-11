import {
  createNeuralUpstashRateLimitStore,
  defineNeuralApiRoute,
  NeuralApiError,
} from '@neural/angular-ssr/server';
import { createHmac } from 'node:crypto';
import { serverEnv } from './server-env';

interface ChatBody {
  prompt: string;
}

const MAX_PROMPT_LENGTH = 500;

// Shared across instances when Upstash is configured; per instance otherwise.
const rateLimitStore =
  serverEnv.UPSTASH_REDIS_REST_URL && serverEnv.UPSTASH_REDIS_REST_TOKEN
    ? createNeuralUpstashRateLimitStore({
        url: serverEnv.UPSTASH_REDIS_REST_URL,
        token: serverEnv.UPSTASH_REDIS_REST_TOKEN,
      })
    : undefined;

/**
 * Stands in for a chat endpoint that calls a provider such as OpenAI:
 *
 *   const completion = await openai.chat.completions.create(
 *     { model, messages: [{ role: 'user', content: body.prompt }] },
 *     { signal },
 *   );
 *
 * The route refuses other origins, limits body size and request rate, and
 * hides unexpected errors from the client.
 */
export const chatRoute = defineNeuralApiRoute<ChatBody>({
  name: 'ai-chat',
  methods: ['POST'],
  body: {
    maxBytes: 4_000,
    parse(value) {
      const prompt = (value as Partial<ChatBody> | null)?.prompt;
      if (typeof prompt !== 'string' || prompt.trim().length === 0) {
        throw new NeuralApiError(
          400,
          'invalid_prompt',
          'Send a non-empty prompt.',
        );
      }
      if (prompt.length > MAX_PROMPT_LENGTH) {
        throw new NeuralApiError(
          400,
          'invalid_prompt',
          `Prompts are limited to ${MAX_PROMPT_LENGTH} characters.`,
        );
      }
      return { prompt: prompt.trim() };
    },
  },
  rateLimit: { limit: 10, windowMs: 60_000, store: rateLimitStore },
  timeoutMs: 15_000,
  handler: async ({ body, requestId, signal }) => {
    const secret = serverEnv.NEURAL_API_SECRET;
    if (!secret) {
      throw new NeuralApiError(
        503,
        'ai_not_configured',
        'The AI provider is not configured.',
      );
    }
    if (body.prompt === 'simulate provider error') {
      // A provider error that quotes the key: the client gets a generic 500
      // and the server log shows [redacted].
      throw new Error(`Incorrect API key provided: ${secret.reveal()}`);
    }
    signal.throwIfAborted();
    const signature = createHmac('sha256', secret.reveal())
      .update(`${requestId}:${body.prompt}`)
      .digest('hex')
      .slice(0, 16);
    return { answer: `Echo: ${body.prompt}`, requestId, signature };
  },
});
