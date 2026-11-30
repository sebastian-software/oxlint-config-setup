# 0006 — Use tsrs for type-aware lint

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Supersedes** [0002](0002-type-aware-execution.md)
- **Revisit when** The TypeScript target of `tsrs` changes or a required rule, platform, or project layout fails on the pinned version.

## Decision

Use `tsrs` as the sole backend for v2's type-aware presets, installation instructions, and release tests. The default factory output selects recommended policy and sets `options.typeAware: true` at the root. Oxlint discovers the installed backend. The syntax preset runs with Oxlint alone. A missing backend in typed mode is a setup error.

Keep compiler diagnostics opt-in during lint. For a project-wide check, use `tsrs --noEmit` on a single project or the workspace's reference-aware build command. Oxlint limits compiler diagnostics to linted files. The [probe](../research/2026-11-30-oxlint.md) exercises an ignored file that still contains a type error.

## Rationale and verification

On November 17, Oxc announced a Rust backend compatible with the existing CLI and config. Vite+ 1.7.0 already uses it for typed lint and type checking. Standalone Oxlint continues to document Go as an alternative. For a greenfield preset, choosing one backend gives users one installation path and maintainers one set of diagnostics and fixes to qualify. [Oxc announcement](https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs.html), [Vite+ release](https://github.com/voidzero-dev/vite-plus/releases/tag/v1.7.0), [Oxlint backend guide](https://oxc.rs/docs/guide/usage/linter/type-aware.html).

The current pin targets TypeScript 7.1 beta. Check each update against project references, scoped diagnostics, fixes, and project-wide type errors before widening the supported versions. The single-package probe establishes the prototype baseline. The [packed reference-workspace results](../research/2026-11-30-project-references.md) extend coverage to two Node lines on macOS arm64. [Oxc compatibility notes](https://oxc.rs/docs/guide/usage/typechecker.html).

## History

- 2026-11-30 — Adopted the Rust backend for v2 and retired the Go qualification lane.
- 2026-11-30 — Verified missing, current, and stale reference outputs. The consumer-only compiler check required emitted declarations. With source redirects disabled, Oxlint followed the emitted declaration, including a stale one. With the default redirect it resolved the producer before its first build. Keep the workspace build as a separate check. [Regression case](../../test/references.mjs).
