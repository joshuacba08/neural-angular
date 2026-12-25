# NChat And NChatMessage

`NChat` renders a conversation log from `NAIMessage[]`. `NChatMessage` renders an individual message for custom layouts.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/chat`            |

## Import

```ts
import {
  NChat,
  NChatMessage,
  type NAIMessage,
} from '@neuralangular/angular-ui';
```

## API

### `NChat`

| Input              | Type                    | Default                               |
| ------------------ | ----------------------- | ------------------------------------- |
| `messages`         | `readonly NAIMessage[]` | `[]`                                  |
| `emptyTitle`       | `string`                | `'No messages yet'`                   |
| `emptyDescription` | `string`                | `'Start a conversation with Neural.'` |
| `showAvatars`      | `boolean`               | `true`                                |
| `showTimestamps`   | `boolean`               | `true`                                |
| `compact`          | `boolean`               | `false`                               |
| `loading`          | `boolean`               | `false`                               |
| `surface`          | `'card' \| 'inline'`    | `'card'`                              |
| `maxHeight`        | `string`                | `''`                                  |
| `ariaLabel`        | `string`                | `'Conversation'`                      |

### `NChatMessage`

| Input           | Type                                          | Default       |
| --------------- | --------------------------------------------- | ------------- |
| `message`       | `NAIMessage \| undefined`                     | `undefined`   |
| `role`          | `'user' \| 'assistant' \| 'system' \| 'tool'` | `'assistant'` |
| `content`       | `string`                                      | `''`          |
| `author`        | `string \| undefined`                         | `undefined`   |
| `avatar`        | `string \| undefined`                         | `undefined`   |
| `timestamp`     | `string \| Date \| undefined`                 | `undefined`   |
| `status`        | `NAIStatus \| undefined`                      | `undefined`   |
| `showAvatar`    | `boolean`                                     | `true`        |
| `showTimestamp` | `boolean`                                     | `true`        |
| `compact`       | `boolean`                                     | `false`       |

## Example

```html
<n-chat [messages]="messages" [loading]="isThinking" />

<n-chat-message role="assistant" content="I can help you enhance this video." />
```

## Limitations

With `maxHeight`, the log follows the new messages unless the user reads older ones.

The chat UI does not implement markdown rendering, syntax highlighting, tool calls, persistence, or network streaming.
