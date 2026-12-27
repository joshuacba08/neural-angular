# Angular UI: plan for 0.5.0

Version 0.5.0 of `@neuralangular/angular-ui` is ready to publish. This page says what it adds and what is left to do after npm has it.

0.5.0 is about **working for everyone**: any Angular form, any contrast setting, and any reading direction. It does not try to add many components.

## Progress

| Batch                   | Contents                                                                            | State |
| ----------------------- | ----------------------------------------------------------------------------------- | ----- |
| 1. Expressive           | Button groups, floating toolbar, wavy progress, morph loader, shapes, spring motion | Done  |
| 2. Blocks and clean API | 36 reviewed blocks. Deprecated inputs of `NAvatar` removed                          | Done  |
| 3. Signal Forms         | Errors, focus, limits and `readonly` in every field                                 | Done  |
| 4. High contrast        | Every state stays visible with Windows contrast themes (`forced-colors`)            | Done  |
| 5. Right to left        | Layout, icons and arrow keys follow `dir="rtl"`                                     | Done  |
| 6. Release              | Version, changelog, starter, npm                                                    | Ready |

## 3. Signal Forms

- 24 fields work with `[formField]`: 22 of them show the first error of the form, and `NToggleButton` and `NPromptInput` have no place for it.
- `focusBoundControl()` reaches the control inside each field.
- `readonly` keeps the value of every field.
- `maxlength` is now `maxLength`. This is a breaking change.
- Tests: `fixtures/external-angular-ui-consumer/signal-forms.spec.ts`.

## 4. High contrast

Contrast themes remove shadows, gradients and most backgrounds, so a state that only a background showed disappeared. Before, `NSwitch`, `NSlider` and the bar of `NProgress` were invisible, and nobody could tell the selected day, chip or option.

- `styles/neural-high-contrast.css` has the rules for focus, selection, errors and filled buttons.
- 42 components have rules for their own graphics. Before, only 3 had them.
- Today has a line around it in `NDatePicker`, also without a contrast theme.
- Tests: `fixtures/external-angular-ui-consumer/high-contrast.spec.ts` compares the pictures of 29 components in two states, and of 25 with and without the focus.

## 5. Right to left

Before, 45 folders had styles with `left` or `right`, and the arrow keys and the overlays did not look at the direction.

- The styles use `inline-start` and `inline-end`, and `--n-dir` where CSS has no logical property, such as in transforms.
- `overlay/direction.ts` has the shared functions for the arrow keys, the positions and the direction of the panels.
- `NIcon` turns the arrows and chevrons to the left or right, and `flipRtl` changes it.
- What floats over the page has `start` and `end` next to `left` and `right`. What orders content inside a component only has `start` and `end`. This is a breaking change.
- `NImageCompare`, `NKnob`, `NTerminal` and the position of `NDock` do not change with the direction, on purpose.
- Storybook has a direction switch in its toolbar.
- Tests: `fixtures/external-angular-ui-consumer/right-to-left.spec.ts` checks the keyboard, the pointer, the panels, the icons and the order of the numbers, and that nothing goes out of its container.

## 6. Release

The version, the changelog, the inventory, the mobile starter and the site are ready, and the checks pass. To publish it:

1. Run `gh workflow run full-checks.yml` on `develop`, and move `main` to that commit when it passes. `README.md` has the steps, in **Branches and releases**.
2. Run `publish.yml` by hand with `dry_run`.
3. When CI passes on `main`, push the tag `v0.5.0`. The workflow publishes it.

The mobile starter already asks for `^0.5.0`, because `test-starter` checks it, so publish soon after you move `main`. The blocks can use what 0.5.0 adds after it is on npm, not before.

## Not in 0.5.0

- **Table:** column resizing, pinned columns and inline editing. They need their own design, and are the first candidate for 0.6.0.
- **New components:** calendar with events, inspector panel, waveform and neural canvas.
- **Automatic errors in Reactive Forms.** The app passes `error`, as before.
- **Brand colors.** White text on `#4285f4` stays as it is.
