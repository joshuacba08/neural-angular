# NVoiceOrb

`NVoiceOrb` renders a CSS-driven voice or agent state orb. It can be display-only or interactive.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Source           | `packages/ui/src/voice-orb/voice-orb.component.ts` |

## Import

```ts
import { NVoiceOrb } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                                                                      | Default     |
| ------------- | ------------------------------------------------------------------------- | ----------- |
| `state`       | `'idle' \| 'listening' \| 'thinking' \| 'speaking' \| 'error' \| 'muted'` | `'idle'`    |
| `size`        | `'sm' \| 'md' \| 'lg'`                                                    | `'md'`      |
| `label`       | `string \| undefined`                                                     | `undefined` |
| `interactive` | `boolean`                                                                 | `false`     |
| `disabled`    | `boolean`                                                                 | `false`     |

| Output     | Type   |
| ---------- | ------ |
| `orbClick` | `void` |

## Example

```html
<n-voice-orb
  [state]="voiceState"
  size="lg"
  [interactive]="true"
  label="Voice assistant"
  (orbClick)="toggleVoice()"
/>
```

## Limitations

`NVoiceOrb` does not capture audio, run speech-to-text, play text-to-speech, or use Web Audio. It is a visual state primitive.
