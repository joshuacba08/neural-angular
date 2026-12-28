# Component Inventory

This inventory tracks the public UI surface of `@neuralangular/angular-ui` in version 0.5.0.

The package currently exposes a single TypeScript entry point:

```ts
import { NButton, NCard, provideNeuralTheme } from '@neuralangular/angular-ui';
```

Per-component package subpath imports are not part of the export map.

## Status Labels

| Status           | Meaning                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------- |
| Shipped          | Exported from `packages/ui/src/index.ts` and available through the root package entry.  |
| MVP              | Shipped, but intentionally modest compared with a full enterprise-grade implementation. |
| Internal helper  | Exported to support shipped components or common UI workflows.                          |
| Not shipped      | Mentioned by earlier design references, but not part of the current public package.     |
| Product-specific | Belongs in an app or product package, not the base UI library.                          |

## Foundation

| Area     | Public symbols                                                                                   | Status  | Notes                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------- |
| Theme    | `provideNeuralTheme`, `NeuralThemeService`, `NEURAL_THEME_CONFIG`, `NEURAL_DEFAULT_THEME_CONFIG` | Shipped | Browser-scoped theme application using `data-n-theme`.                                                      |
| Tokens   | token names and token group metadata                                                             | Shipped | Public CSS API is the `--n-*` token layer. Legacy `--nn-*` names are compatibility aliases.                 |
| Icons    | `NIcon`, `provideNeuralIcons`, curated Lucide registry                                           | Shipped | Uses Angular providers and `@lucide/angular`; no global icon script required.                               |
| Overlays | `provideNeuralOverlay`, overlay positioning helpers and types                                    | Shipped | Shared CDK overlay foundation for dialog, drawer, toast, tooltip, popover, command palette, and speed dial. |

## Core Actions And Surfaces

| Component     | Public symbols                                                                                                                                                                                                           | Status  | Notes                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | --------------------------------------------------------------------------------- |
| Button        | `NButton`                                                                                                                                                                                                                | Shipped | Variants, sizes, loading, icon-only, full-width, and native button type support.  |
| Login button  | `NLoginButton`                                                                                                                                                                                                           | Shipped | Sign-in buttons with the logo of Google, GitHub, Apple and others.                |
| Split button  | `NSplitButton`                                                                                                                                                                                                           | MVP     | Combined primary action plus secondary menu-style action surface.                 |
| Toggle button | `NToggleButton`                                                                                                                                                                                                          | MVP     | Button-style binary state.                                                        |
| Select button | `NSelectButton`                                                                                                                                                                                                          | MVP     | Segmented choice control.                                                         |
| Speed dial    | `NSpeedDial`, `NSpeedDialItem`                                                                                                                                                                                           | MVP     | Floating action cluster built for compact action sets.                            |
| Card          | `NCard`, `NCardHeader`, `NCardTitle`, `NCardDescription`, `NCardContent`, `NCardFooter`, `NCardIcon`, `NCardMeta`, `NCardRow`, `NCardRowAvatar`, `NCardRowBody`, `NCardRowTitle`, `NCardRowSubtitle`, `NCardRowTrailing` | Shipped | General surface and rich card composition primitives.                             |
| Alert         | `NAlert`                                                                                                                                                                                                                 | Shipped | Semantic inline feedback surface.                                                 |
| Glow effects  | `NGlowCard`, `NGradientRing`                                                                                                                                                                                             | MVP     | Visual accent primitives with reduced-motion considerations still worth auditing. |
| Expressive    | `NButtonGroup`, `NFabMenu`, `NFloatingToolbar`, `NExpressiveMorphDirective`, `NMotionScopeDirective`, `NWavyProgress`, `NMorphLoader`, `NShape`                                                                          | MVP     | Round shapes and springs, with keyboard, reduced motion and high contrast.        |

## Badges And Identity

| Component  | Public symbols              | Status  | Notes                                                                       |
| ---------- | --------------------------- | ------- | --------------------------------------------------------------------------- |
| Badge      | `NBadge`, `NBadgeDirective` | Shipped | Semantic badges, notification badges, and directive-based badge attachment. |
| Chip       | `NChip`                     | Shipped | Filter and tag-style chips with removable behavior.                         |
| Avatar     | `NAvatar`, `NAvatarGroup`   | Shipped | Initials, image, status, and stacked avatar group support.                  |
| Status dot | `NStatusDot`                | Shipped | Inline status and pulse indicators.                                         |

## Forms

| Component         | Public symbols                                                                                      | Status          | Notes                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------- |
| Text input        | `NInput`                                                                                            | Shipped         | Label, hint, error, sizes, variants, disabled, readonly, and required states.           |
| Textarea          | `NTextarea`                                                                                         | Shipped         | Multi-line field with resize control.                                                   |
| Password          | `NPassword`                                                                                         | Shipped         | Password field with strength metadata support.                                          |
| Number input      | `NInputNumber`                                                                                      | Shipped         | Numeric field with min/max/step-style behavior.                                         |
| OTP input         | `NInputOtp`                                                                                         | MVP             | One-time-code input surface.                                                            |
| Select            | `NSelect`                                                                                           | Shipped         | Single selection with search, groups, and a clear button.                               |
| Autocomplete      | `NAutoComplete`                                                                                     | MVP             | Suggestion-driven text input.                                                           |
| Multi-select      | `NMultiSelect`                                                                                      | Shipped         | Multiple selection with search, groups, and a clear button.                             |
| Listbox           | `NListbox`                                                                                          | MVP             | Option list primitive.                                                                  |
| Date picker       | `NDatePicker`                                                                                       | Shipped         | Inline or popup calendar for dates and ranges, with limits and disabled days.           |
| Color picker      | `NColorPicker`                                                                                      | MVP             | Color input primitive.                                                                  |
| Knob              | `NKnob`                                                                                             | MVP             | Circular numeric input.                                                                 |
| Slider            | `NSlider`                                                                                           | MVP             | Range input primitive.                                                                  |
| Switch            | `NSwitch`                                                                                           | MVP             | Binary control.                                                                         |
| Rating            | `NRating`                                                                                           | Shipped         | Star-style rating input.                                                                |
| Input composition | `NInputGroup`, `NInputGroupAddon`, `NIconField`, `NInputIcon`, `NFloatLabel`, `NInputMaskDirective` | Internal helper | Field composition helpers exported from the root entry.                                 |
| Checkbox          | `NCheckbox`                                                                                         | Shipped         | Native binary checkbox with Signal Forms and Reactive Forms support.                    |
| Radio group       | `NRadioGroup`, `NRadioOption`, `NRadioValue`                                                        | Shipped         | Native single selection with typed options and Signal Forms and Reactive Forms support. |
| Cascade select    | `NCascadeSelect`                                                                                    | Shipped         | Selection through nested levels.                                                        |
| Tree select       | `NTreeSelect`                                                                                       | Shipped         | Selection of tree nodes in a popup.                                                     |
| Tags input        | `NInputTags`                                                                                        | Shipped         | List of free text values.                                                               |
| Inplace           | `NInplace`                                                                                          | Shipped         | Text that becomes an editor.                                                            |
| Labels            | `NLabel`, `NIftaLabel`, `NFluid`, `NKeyFilterDirective`                                             | Internal helper | Field composition helpers.                                                              |

## Layout And Navigation

| Component         | Public symbols                                                              | Status      | Notes                                                                         |
| ----------------- | --------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------- |
| Shell             | `NShell`                                                                    | Shipped     | App frame primitive with sidebar/content layout support.                      |
| Sidebar           | `NSidebar`, `NSidebarSection`, `NSidebarItem`                               | Shipped     | Brand, sections, items, and footer-style composition without router coupling. |
| Toolbar           | `NToolbar`                                                                  | Shipped     | Top-level projected actions and title layout.                                 |
| Tabs              | `NTabs`, `NTabItem`                                                         | Shipped     | Local-state tabs with badge and active-state support.                         |
| Menus             | `NMenu`, `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu`, `NDock`    | Shipped     | Menus with links, badges, shortcuts, and keyboard support.                    |
| Containers        | `NPanel`, `NFieldset`, `NDivider`, `NScrollArea`, `NSplitter`, `NScrollTop` | Shipped     | Layout containers and separators.                                             |
| Page header       | `NPageHeader`                                                               | Shipped     | Eyebrow, title, description, icon, and actions.                               |
| Command bar       | `NCommandBar`                                                               | Shipped     | Horizontal quick action and filter strip.                                     |
| Breadcrumb        | `NBreadcrumb`                                                               | Shipped     | Path and hierarchy navigation helper.                                         |
| Split view        | `NSplitView`                                                                | MVP         | Horizontal and multi-pane layout primitive.                                   |
| Accordion         | `NAccordion`, `NAccordionTab`                                               | MVP         | Collapsible content sections.                                                 |
| Stepper           | `NStepper`, `NStep`                                                         | MVP         | Sequential workflow display.                                                  |
| App bar           | `NAppBar`                                                                   | MVP         | Top bar of a mobile screen.                                                   |
| Bottom navigation | `NBottomNav`, `NBottomNavItem`                                              | MVP         | Main navigation of a mobile app.                                              |
| Inspector panel   | none                                                                        | Not shipped | Candidate for creative-tool layouts.                                          |

## Feedback And Overlays

| Component       | Public symbols                                                   | Status  | Notes                                             |
| --------------- | ---------------------------------------------------------------- | ------- | ------------------------------------------------- |
| Progress        | `NProgress`, `NProgressRing`                                     | Shipped | Linear and circular progress primitives.          |
| Spinner         | `NSpinner`                                                       | Shipped | CSS loading indicator.                            |
| Skeleton        | `NSkeleton`                                                      | Shipped | Loading placeholders.                             |
| Empty state     | `NEmptyState`                                                    | Shipped | Icon, title, description, and projected actions.  |
| Toast           | `NToastService`, `NToastComponent`, `NToastRef`                  | Shipped | CDK overlay toast service with semantic variants. |
| Dialog          | `NDialogService`, `NDialogComponent`, `NDialogRef`               | Shipped | CDK overlay dialog with portal content support.   |
| Drawer          | `NDrawerService`, `NDrawerComponent`, `NDrawerRef`               | Shipped | CDK side sheet.                                   |
| Bottom sheet    | `NBottomSheetService`, `NBottomSheet`, `NBottomSheetRef`         | MVP     | Sheet for phone screens that people can drag.     |
| Tooltip         | `NTooltipDirective`, `NTooltipComponent`                         | Shipped | Positioned text tooltip for hover/focus.          |
| Popover         | `NPopoverDirective`, `NPopoverComponent`                         | Shipped | Positioned string/template popover.               |
| Confirmation    | `NConfirmDialog`, `NConfirmPopup`, `NConfirmationService`        | Shipped | Confirmation in a dialog or next to its trigger.  |
| Message         | `NMessage`, `NMessageService`                                    | Shipped | Inline messages.                                  |
| Block UI        | `NBlockUI`                                                       | Shipped | Blocks a region while it loads.                   |
| Meter group     | `NMeterGroup`                                                    | Shipped | Parts of a total.                                 |
| Command palette | `NCommandPalette`, `NCommandPaletteGroup`, `NCommandPaletteItem` | Shipped | Searchable command surface.                       |

## Data Display

| Component          | Public symbols                        | Status      | Notes                                                                                                                          |
| ------------------ | ------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Stat card          | `NStatCard`                           | Shipped     | KPI values and trend indicators.                                                                                               |
| Metric card        | `NMetricCard`                         | Shipped     | Dashboard metric pattern with optional progress.                                                                               |
| Data card          | `NDataCard`                           | Shipped     | Entity metadata card with label/value rows.                                                                                    |
| Table              | `NTable`                              | MVP         | Sorting, selection, paging, filtering, expandable rows, and virtual scrolling. No column resizing, pinning, or inline editing. |
| Data view          | `NDataView`, `NGridItem`, `NListItem` | MVP         | Grid/list display surface.                                                                                                     |
| Timeline           | `NTimeline`, `NTimelineItem`          | Shipped     | Activity feed and process history pattern.                                                                                     |
| Tree               | `NTree`, `NTreeNodeComponent`         | MVP         | Hierarchical data display.                                                                                                     |
| Organization chart | `NOrgChart`, `NOrgChartNodeComponent` | MVP         | Hierarchical people/team display.                                                                                              |
| Pick list          | `NPickList`                           | MVP         | Dual-list selection workflow.                                                                                                  |
| Order list         | `NOrderList`                          | Shipped     | List that people can reorder.                                                                                                  |
| Paginator          | `NPaginator`                          | Shipped     | Page navigation for any list.                                                                                                  |
| Tree table         | `NTreeTable`                          | Shipped     | Table with nested rows.                                                                                                        |
| Virtual scroller   | `NVirtualScroller`                    | Shipped     | Long lists with a fixed row height.                                                                                            |
| Job card           | `NJobCard`                            | MVP         | Job/process summary card.                                                                                                      |
| Calendar           | none                                  | Not shipped | Earlier design references mention this as a future data component.                                                             |

## Charts

| Component       | Public symbols | Status      | Notes                                                                                                |
| --------------- | -------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| Bar chart       | `NBarChart`    | MVP         | Lightweight chart primitive.                                                                         |
| Donut chart     | `NDonutChart`  | MVP         | Segment-based chart primitive.                                                                       |
| Sparkline       | `NSparkline`   | MVP         | Inline trend chart.                                                                                  |
| ECharts wrapper | `NECharts`     | MVP         | Uses the `echarts` peer dependency.                                                                  |
| Generic chart   | none           | Not shipped | `NChart` was an earlier candidate name, but the package currently exports concrete chart primitives. |

## Media And Upload

| Component     | Public symbols                                                                                        | Status          | Notes                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------- |
| Dropzone      | `NDropzone`                                                                                           | Shipped         | Native file input and drag/drop selection without upload backend.      |
| File card     | `NFileCard`                                                                                           | Shipped         | File metadata, status, progress, and emitted actions.                  |
| Media preview | `NMediaPreview`                                                                                       | Shipped         | URL-based image/video/audio/file preview fallback.                     |
| Image compare | `NImageCompare`                                                                                       | Shipped         | Native range-based before/after comparison.                            |
| Media helpers | `formatFileSize`, `getFileExtension`, `getMediaKindFromMime`, `getMediaKindFromFile`, `matchesAccept` | Internal helper | Shared media utility functions.                                        |
| Carousel      | `NCarousel`, `NCarouselItemTemplate`                                                                  | Shipped         | Slides with autoplay, swipe, and a number of slides per window width.  |
| Gallery       | `NGallery`                                                                                            | Shipped         | Image gallery with thumbnails and a lightbox.                          |
| File upload   | `NFileUpload`                                                                                         | Shipped         | File selection with validation and a queue. The app uploads the files. |

## AI UI

| Component      | Public symbols                              | Status      | Notes                                                       |
| -------------- | ------------------------------------------- | ----------- | ----------------------------------------------------------- |
| Prompt input   | `NPromptInput`                              | Shipped     | Submit, clear, counter, and keyboard shortcut support.      |
| Chat           | `NChat`, `NChatMessage`                     | Shipped     | Role-based message rendering.                               |
| Streaming text | `NStreamingText`                            | Shipped     | Consumer-driven streaming surface with cursor styling.      |
| Voice orb      | `NVoiceOrb`                                 | Shipped     | CSS-driven orb states without microphone or audio APIs.     |
| AI pipeline    | `NAIPipeline`, `NAIPipelineStep`            | Shipped     | Vertical/horizontal pipeline with status and progress.      |
| Terminal       | `NTerminal`, `NTerminalService`             | Shipped     | Command screen. The app runs the commands.                  |
| AI types       | `NAIMessage`, `NAIMessageRole`, `NAIStatus` | Shipped     | Shared message/status contracts.                            |
| Waveform       | none                                        | Not shipped | Audio stream and Canvas concerns remain out of scope.       |
| Neural canvas  | none                                        | Not shipped | Browser-only Canvas visualization remains out of scope.     |
| GPU widget     | none                                        | Not shipped | Product/dashboard adjacent, not a generic UI primitive yet. |

## Product-Specific References

The design source material includes Oroya Video patterns. These should stay outside the base UI package unless they are generalized into reusable primitives.

| Candidate              | Suggested location | Status           | Notes                                                   |
| ---------------------- | ------------------ | ---------------- | ------------------------------------------------------- |
| `OVSplitCompare`       | Oroya app/package  | Product-specific | Use `NImageCompare` for the generic primitive.          |
| `OVVideoPreview`       | Oroya app/package  | Product-specific | Use `NMediaPreview` for the generic primitive.          |
| `OVProcessingPipeline` | Oroya app/package  | Product-specific | Use `NAIPipeline` or `NTimeline` for generic workflows. |
| `OVGpuMonitor`         | Oroya app/package  | Product-specific | Product dashboard widget.                               |
| `OVModelCard`          | Oroya app/package  | Product-specific | Product model selector/card.                            |
| `OVJobProgress`        | Oroya app/package  | Product-specific | Product processing status.                              |

## Maintenance Notes

- Keep this file aligned with `packages/ui/src/index.ts`.
- Keep package consumer examples on root imports until the package export map adds stable per-component subpaths.
- Treat `packages/ui/src/**/*.docs.mdx` and Storybook stories as the source of component-level usage examples.
- Promote MVP components to stable only after reviewing accessibility, SSR behavior, public inputs/outputs, and package API shape.
