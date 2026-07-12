# SSR Versioning Policy

`@neuralangular/angular-ssr` follows semver after the published `0.0.1` baseline.

## Patch

Use a patch release for compatible fixes:

- Security hardening that rejects unsafe configuration.
- Bug fixes in normalization, serialization or request isolation.
- Documentation corrections.
- Test and packaging improvements with no new public API.

## Minor

Use a minor release for compatible additions:

- New helpers such as `provideNeuralServerRuntime()`.
- New types, testing utilities or cache helpers.
- New warnings or deprecations with working alternatives.

## Major

Use a major release for breaking changes:

- Removing deprecated APIs.
- Changing required peer dependency ranges outside the documented support window.
- Making currently accepted public configuration invalid without a compatibility period.

## Deprecations

Every deprecation must include:

- TSDoc `@deprecated`.
- A documented replacement.
- A migration guide entry.
- At least one minor release before removal.

`provideNeuralServerRendering()` is deprecated in favor of Angular's visible `provideServerRendering(withRoutes(serverRoutes))` plus `provideNeuralServerRuntime()`.
