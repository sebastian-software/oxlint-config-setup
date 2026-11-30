# 0001 — Generate named presets with the public factory

- **Status** Accepted
- **Owner** Project maintainer
- **2026-11-30 amendment** ADR 0010 replaces the cumulative tier and filtered syntax definitions. The factory still produces all four JSON presets. [Preset parity](0010-upstream-preset-parity.md).
- **Last reviewed** 2026-11-30
- **Revisit when** A packed consumer cannot load both representations, or measured startup cost makes runtime composition impractical.

## Context

The predecessors made installation easy by publishing generated configurations. v1's three flags and three policy levels produced 24 combinations before test integrations. Its loaders also attached policy absent from the JSON artifacts. Each new switch made it harder to know exactly what a preset meant. [Predecessor review](../research/predecessors.md).

## Decision

Use one deterministic, synchronous TypeScript factory that returns a fresh Oxlint config. A version-controlled catalog supplies explicit rules, severity, options, engine requirements, and scope. The build calls that factory and serializes common presets as self-contained JSON. Generate `essential`, `recommended`, `strict`, and `syntax` first. The first three use typed analysis. The syntax preset means recommended policy filtered to syntax-capable rules. Level inclusion is cumulative for a fixed analysis mode. Shared rules keep their settings across levels.

Define each preset by its factory inputs. Keep AI opt-in and file scopes as independent inputs. The factory applies rules from the catalog without inspecting installed frameworks, environment variables, or consumer files. Declare upstream categories explicitly so a dependency upgrade cannot enroll a new category member by accident. Keep built-in plugin selection explicit as well.

Expose named JSON files at documented package locations and an ESM entry point with type declarations. An `oxlint.config.mts` can call the factory, while a JSON consumer can extend the installed file by relative path. A `.oxlintrc.json` bare package subpath failed in the [packing simulation](../research/2026-11-30-oxlint.md). The package name and final file paths remain release decisions.

## Alternatives and costs

Prebuilding every permutation minimizes runtime work but increases the artifact and compatibility matrix with each boolean. Shipping only a dynamic factory simplifies packaging but removes a convenient standalone JSON path. Generating the four common cases retains inspectable defaults and incurs a small composition cost for custom combinations. Measure it on a cold process before optimizing.

## Verification and history

Milestones 1 and 2 compare per-file diagnostics and effective configurations from both entry points in fresh npm and pnpm consumers. They also check that two factory calls produce independent nested values and that clean builds produce identical JSON bytes. [Roadmap](../../ROADMAP.md).

- 2026-11-30 — Accepted the single-factory design after reviewing v1 and exercising Oxlint's two config entry points.
- 2026-11-30 — The packed-consumer trial showed that a JSON root extending a preset also enables Oxlint's default plugins. The factory lists those plugins explicitly and turns off every category. Both entry points then produce the same effective config. [Implementation](../../src/index.ts), [packed-consumer check](../../test/packed.mjs).
