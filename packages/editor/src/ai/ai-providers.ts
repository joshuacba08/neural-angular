import type { NEditorAiProvider, NEditorAiRequest } from '../types.js';

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Aborted'));
      return;
    }
    const timer = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      globalThis.clearTimeout(timer);
      reject(new Error('Aborted'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Connects Neural Editor's `/ai` and Bubble Menu actions to any server endpoint
 * returning plain streamed text or Server-Sent Events (`data: {"text":"..."}`).
 * Compatible with `@neuralangular/angular-ssr` `defineNeuralApiRoute()`, Gemini, and OpenAI.
 */
export function createFetchSseAiProvider(
  endpoint: string,
  options?: { headers?: Record<string, string> },
): NEditorAiProvider {
  return async function* fetchSseStream(req: NEditorAiRequest): AsyncIterable<string> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      body: JSON.stringify({
        action: req.action,
        prompt: req.prompt,
        selectionText: req.selectionText,
        documentContext: req.documentContext,
      }),
      signal: req.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`AI provider returned HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          if (line.startsWith('data:')) {
            const payload = line.slice(5).trim();
            if (payload === '[DONE]') return;
            try {
              const parsed = JSON.parse(payload) as { text?: string; delta?: string; content?: string };
              const chunk = parsed.text ?? parsed.delta ?? parsed.content ?? '';
              if (chunk) yield chunk;
            } catch {
              yield payload;
            }
          } else {
            yield `${rawLine}\n`;
          }
        }
      }
      if (buffer.trim()) {
        yield buffer;
      }
    } finally {
      reader.releaseLock();
    }
  };
}

/**
 * Zero-key local streaming simulator for interactive demos, Storybook, and offline tests.
 * Generates context-aware Markdown tokens with realistic streaming cadence and AbortSignal support.
 */
export function createDemoNeuralAiProvider(tokenDelayMs = 22): NEditorAiProvider {
  return async function* demoStream(req: NEditorAiRequest): AsyncIterable<string> {
    const focus = (req.selectionText || req.prompt || 'Neural Angular architecture').trim();
    const shortFocus = focus.length > 110 ? `${focus.slice(0, 107)}…` : focus;

    let response = '';
    switch (req.action) {
      case 'improve':
        response = `**Refined:** ${shortFocus.replace(/\s+/g, ' ')} — engineered with zero-overhead Angular 22 Signals, deterministic SSR hydration, and composable ProseMirror transactions.`;
        break;
      case 'summarize':
        response = `### Executive Summary\n\n- **Core takeaway:** ${shortFocus}\n- **Architecture:** Modular Tiptap v3 + Angular 22 Signals with lazy KaTeX, Mermaid, Chart, and Flow blocks.\n- **SSR posture:** Static semantic HTML on the server with zero browser-global leaks.`;
        break;
      case 'translate':
        response = `**Traducción (ES):** ${shortFocus} — impulsado por Angular 22 Signals, bloques modulares estilo Notion, fluidez Markdown estilo Typora y streaming de IA agnóstico al proveedor.`;
        break;
      case 'explain':
        response = `:::info\n**Technical Breakdown:** \`${shortFocus}\` runs as an isolated ProseMirror transaction—keeping undo/redo history intact while updating Angular Signals reactively via \`txTick\`.\n:::`;
        break;
      case 'continue':
        response = `To scale this workflow in production, pair \`<n-editor>\` with \`provideNeuralEditor({ aiProvider })\` and stream responses directly from your hardened \`defineNeuralApiRoute()\` endpoint—keeping API keys strictly server-side with canary verification.`;
        break;
      default:
        response = `**Neural AI Draft** for *"${shortFocus}"*:\n\n- Connect **Gemini**, **OpenAI**, or any local LLM through \`NEditorAiProvider\` (\`AsyncIterable<string>\`).\n- Stream tokens inline with \`AbortSignal\` cancellation before committing to the ProseMirror document.`;
        break;
    }

    const tokens = response.match(/\S+\s*/g) ?? [response];
    for (const token of tokens) {
      await delay(tokenDelayMs, req.signal);
      yield token;
    }
  };
}
