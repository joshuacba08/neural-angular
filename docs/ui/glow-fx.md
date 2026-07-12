# Glow And FX

Glow and FX primitives add gradient surfaces and animated accent rings for expressive product UI.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped MVP primitives            |
| Source           | `packages/ui/src/glow-fx`         |

## Import

```ts
import { NGlowCard, NGradientRing } from '@neuralangular/angular-ui';
```

## NGlowCard

| Input     | Type                           | Default  |
| --------- | ------------------------------ | -------- |
| `variant` | `'blue' \| 'pink' \| 'gemini'` | `'blue'` |

```html
<n-glow-card variant="gemini">
  <h3>Gemini Card</h3>
  <p>Atmospheric background glow with premium border treatment.</p>
</n-glow-card>
```

## NGradientRing

| Input       | Type                                             | Default     |
| ----------- | ------------------------------------------------ | ----------- |
| `variant`   | `'gemini' \| 'primary' \| 'secondary' \| 'cyan'` | `'gemini'`  |
| `size`      | `string`                                         | `'80px'`    |
| `innerSize` | `string \| undefined`                            | `undefined` |
| `duration`  | `string`                                         | `'3s'`      |

```html
<n-gradient-ring variant="gemini" size="80px" duration="3s">
  <span>Node 1</span>
</n-gradient-ring>
```

## Usage Notes

- Use these primitives sparingly for visual emphasis.
- Avoid using glow effects as the only indicator of state.
- Motion should remain decorative and nonessential.
