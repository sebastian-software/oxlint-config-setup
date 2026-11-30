# 0002 — Run type-aware lint by default for TypeScript

- **Status** Superseded by [0006](0006-rust-type-aware-execution.md)
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Revisit when** A backend changes its compiler target, project-reference results diverge, or measurements justify switching the recommended install.

## Context

A configured promise rule stayed silent in the syntax-only run. Both typed backends found the dropped promise, while combined lint and type checking missed a compiler error in a lint-ignored file. The Rust backend targets a different compiler revision from the stable Go line. [Field notes and commands](../research/2026-11-30-oxlint.md), [Oxc type checker](https://oxc.rs/docs/guide/usage/typechecker.html).

## Decision

Default the factory to `analysis: "typed"` and `level: "recommended"`. Put `options.typeAware: true` in the root output. Keep compiler diagnostics in the lint run off by default. Document `tsc --noEmit` for a single project and the project's compiler build/check command for referenced workspaces. The syntax path selects only syntax-capable rules and needs neither a backend nor a TS project graph.

Qualify `oxlint-tsgolint` first as the reference for the TS 7.0 line. Evaluate `tsrs` in its own install as a preview lane for the 7.1 beta target. Oxlint selects the installed backend. Keep the public factory option about analysis mode and give each backend a separate install recipe. Do not select an engine in config or automatically recover from a missing backend by running fewer rules.

The initial pins are candidates for the prototype. Supporting a range requires passing the endpoints and publishing the tuple of Node, Oxlint, backend, and compiler used for comparison. Document how to migrate removed TS options and how to build referenced declarations. Validate root config discovery through the editor as well as the CLI. [Oxlint typed linting](https://oxc.rs/docs/guide/usage/linter/type-aware.html), [editor settings](https://oxc.rs/docs/guide/usage/linter/lsp-config-reference).

## Alternatives and costs

A syntax-first default gives an easier first command, but leaves promise and unsafe-value defects outside the normal TS workflow. Making Rust the first supported backend could reduce runtime. The published benchmarks use particular projects and versions, and our fixtures establish behavior on a tiny sample. Keep the stable-compiler comparison and measure the project's own corpus before changing the recommendation. [Upstream benchmark methodology and results](https://oxc.rs/blog/2026-11-17-faster-type-aware-linting-with-tsrs.html).

## Verification and history

Milestone 2 runs a reference-workspace fixture with and without built declarations, a file outside the TS project, and a missing backend. Compare each lane's lint IDs and compiler diagnostics separately. A failure to resolve the project or engine must be visible to the user. [Roadmap](../../ROADMAP.md).

- 2026-11-30 — Accepted the typed default, syntax escape hatch, and independent backend qualification. No supported peer range has been declared.
- 2026-11-30 — [ADR 0006](0006-rust-type-aware-execution.md) adopted a single Rust backend and replaced this qualification plan.
