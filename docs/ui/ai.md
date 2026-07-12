# AI UI Primitives

Neural Angular UI includes a small set of AI-oriented interface primitives. They provide UI surfaces only; model calls, streaming protocols, audio capture, persistence, and orchestration remain application concerns.

## Package Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped UI primitives             |

## Components

| Component         | Purpose                                                          |
| ----------------- | ---------------------------------------------------------------- |
| `NPromptInput`    | Prompt composer with submit, clear, loading, and counter states. |
| `NChat`           | Conversation log from `NAIMessage[]`.                            |
| `NChatMessage`    | Individual role-based message.                                   |
| `NStreamingText`  | Consumer-driven streaming text surface.                          |
| `NVoiceOrb`       | Visual voice or agent state orb.                                 |
| `NAIPipeline`     | Workflow and processing-step visualization.                      |
| `NAIPipelineStep` | Individual pipeline step.                                        |

## Imports

```ts
import {
  NAIPipeline,
  NChat,
  NPromptInput,
  NStreamingText,
  NVoiceOrb,
  type NAIMessage,
} from '@neuralangular/angular-ui';
```

## Shared Types

```ts
type NAIMessageRole = 'user' | 'assistant' | 'system' | 'tool';

type NAIStatus =
  | 'idle'
  | 'thinking'
  | 'running'
  | 'streaming'
  | 'success'
  | 'warning'
  | 'error';
```

## Boundaries

The AI UI layer does not include:

- model clients
- WebSocket or EventSource clients
- markdown rendering
- syntax highlighting
- microphone capture
- speech-to-text or text-to-speech
- job orchestration
- persistence
