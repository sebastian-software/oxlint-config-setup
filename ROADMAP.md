# Implementation roadmap

**Status on November 30, 2026.** Milestone 3 adds two opt-in review warnings to the factory. The packed comparison covers diagnostics, repairs, and counterexamples. Milestone 4 qualifies migrations and prepares a release.

## 0. Establish the baseline · complete

- Reviewed both [predecessors](docs/research/predecessors.md) at recorded revisions.
- Verified syntax-only and Rust-backed typed lint, a candidate overlay, compiler diagnostics, and override precedence in [two isolated consumers](docs/research/2026-11-30-oxlint.md).
- Recorded [architecture decisions](docs/decisions/README.md) and a [protocol for measuring agent outcomes](docs/research/2026-11-30-agent-policy.md).

## 1. Deliver a factory-to-consumer slice · complete

**Depends on** the factory and execution decisions. Implement in this repository as a single TypeScript package. Use a private package identity for packed-consumer tests until the release name is settled.

1. Define a typed catalog with two initial entries, `eslint/no-debugger` and `typescript/no-floating-promises`. Specify domain and engine, pin Oxlint and `tsrs`, and declare the available plugin and category settings explicitly.
2. Implement synchronous `createConfig()` and generate the first `recommended` and `syntax` JSON files by invoking it. Produce ESM and declarations. Install a tarball into a separate consumer.
3. Exercise an actual `oxlint.config.mts` import and a `.oxlintrc.json` relative path under `node_modules`. Run against a clean example and a failing one. Use the same rule IDs, options, severity, and file scope for shared cases.
4. Prototype one caller-defined test scope, an option patch, a root edit, and a file-specific exception. Compare the helper with raw Oxlint overrides under overlapping globs. Accept or supersede [ADR 0003](docs/decisions/0003-customization.md) before freezing the surface.

**Exit evidence.** A clean install can load each entry point. Recommended reports the dropped promise, syntax runs without a backend, and the repaired file passes. A scoped exception changes exactly one intended path. A second factory call returns independent values. Rebuilding the same preset yields identical JSON bytes.

**Verified on macOS arm64 with Node 24.22.3.** Fresh npm and pnpm consumers installed the tarball. The recommended preset caught a dropped promise with the pinned Rust backend, tsrs 7.1.0-beta.tsrs6. The development lock uses Oxlint 1.95.0, which meets pnpm 11’s default release-age policy on the test date. The same packed API also ran with Oxlint 1.96.0. The syntax preset ran with Oxlint alone. A file-specific exception removed one debugger diagnostic and preserved the promise finding in the same file. The factory and JSON entry points produced the same effective config. [Executable checks](test/packed.mjs), [accepted customization contract](docs/decisions/0003-customization.md).

## 2. Qualify presets, scopes, and TypeScript execution · complete

**Depends on** the packed slice. Expand the catalog into essential, recommended, and strict. Curate by defect class. Start with promise handling, unsafe async callbacks, suppression comments, duplicate declarations or keys, and focused tests. Incrementally qualify React/JSX accessibility, Node, Vitest, and Jest on explicit file scopes. Give every entry a valid and invalid fixture and an upstream rule link. Use the same behavior tests for the static presets and their equivalent factory inputs.

| Consumer or lane | Required evidence |
| --- | --- |
| JavaScript and TS syntax only | No backend or tsconfig installed. Native checks work, and typed IDs are absent from the shipped syntax config. |
| Type-aware TypeScript | Qualify pinned Oxlint and `tsrs` on the Node floor and current supported line. Cover ESM/CJS, TSX, references with built declarations, and missing outputs. Verify rule IDs, severity, locations, and fixes. Record the TypeScript target reported by `tsrs --version`. |
| Mixed workspace | Run via root discovery and via an explicit config. Exercise a nested config, ignored files, files outside the TS project, and overlapping React/test scopes. Verify editor results on one opened TS file. |
| Packed npm and pnpm consumers | Resolve every advertised entry from outside the source tree. Run real lint and declaration checks. A missing backend yields an actionable setup diagnostic. |
| Performance | Record host, versions, file count, threads, and warm-ups. Measure cold CLI startup, a repeat lint run, end-to-end typed lint, and peak RSS. Compare the pinned and candidate Rust toolchains and the two config entry points on identical inputs. |

**Exit evidence.** Publish a compatibility table with test dates and exact versions, the generated preset catalogs, clean-consumer results, and fixture results for the pinned Rust toolchain. Document any discrepancy with a reproducer and the affected versions. [Execution decision](docs/decisions/0006-rust-type-aware-execution.md), [rule ownership](docs/decisions/0005-rule-ownership-and-upgrades.md).

**Verified on November 30, 2026.** The packed factory and JSON presets produce 5 essential, 11 recommended, 15 strict, and 5 syntax findings in the reference fixture. Shared settings stay identical across typed tiers. The reference build and lint tests distinguish missing outputs, stale declarations, and a real type change at an unchanged call site. The matrix includes per-file locations, clean repairs, the CommonJS fix, editor diagnostics, and scoped ownership. [Compatibility and measurements](docs/research/2026-11-30-project-references.md), [core rule decisions](docs/decisions/0007-core-rule-tiers.md), [framework decisions](docs/decisions/0008-domain-scopes.md).

## 3. Evaluate the AI overlay · complete

**Depends on** a working default and scoped overrides. Corpus collection can start during Milestone 2. Add the warning-only narrowing-assertion trial and a documented suppression candidate. Inspect false positives around validated input boundaries and type tests. Compare against narrow syntax checks. Record the cost of an extra plugin only if native checks leave a meaningful gap.

**Exit evidence.** Publish the rule-by-rule comparison on paired tasks, including extra diagnoses, correct repairs, remaining defects, suppression workarounds, false positives, and reviewer decisions. Replay with AI off to verify baseline behavior. Show that syntax mode, file scopes, and user exceptions are honored. Publish an example agent command and its expected exit behavior. [Evaluation protocol](docs/research/2026-11-30-agent-policy.md), [overlay decision](docs/decisions/0004-agent-overlay.md).

**Verified on November 30, 2026.** On eight TypeScript files, recommended reported two errors. The overlay retained both and added five warnings. Runtime checks exposed three defective narrowing assertions and two lint-clean workarounds. The typed rule also flagged a sound adapter. Native scope exceptions, the syntax-only subset, agent output, and warning exit codes passed in packed consumers. Agent repair performance remains an open research question. [Results, alternatives, and reproduction](docs/decisions/0009-ai-overlay-trial.md).

## 4. Qualify migration and prepare a release

**Depends on** qualified presets and a recorded disposition for the overlay trial. Run the TypeScript library, frontend/test, and reference-workspace migration cases from the predecessor review. Map v1 loader calls, JSON paths, levels, scopes, AI options, and helper mutations to the new API. Record intentional diagnostic differences and plugin gaps. Evaluate Playwright, Storybook, Testing Library, and SonarJS individually against the plugin admission decision.

Resolve package identity, supported engines, peer ranges, and license before distribution. Document installation, normal local/CI/editor commands, missing-backend remediation, and the compatibility matrix in US English. Build the tarball from a clean checkout, check its contents, and run both package-manager smoke tests against those exact bytes. Set up a pinned release gate and a separate upstream comparison job.

**Exit evidence.** A maintainer can reproduce a release candidate and follow each migration guide on its fixture. The review identifies exactly which findings come from core, a selected domain, or the AI overlay. A release decision links passing jobs, measured regressions, and the changelog. Publication is a separate action.

## Decisions still to make

| Question | Evidence needed | Decision point |
| --- | --- | --- |
| Which platforms and tool versions will the first public release support? | Repeat the [qualified macOS tuples](docs/research/2026-11-30-project-references.md) on each additional platform claimed | Before release |
| Do overlay findings improve actual agent repairs enough to promote a rule? | Repeated paired agent runs, independently reviewed repairs, and real-project counterexamples | Before any promotion |
| Which v1 integrations justify their cost, and what name will ship? | Migration diffs, specialist plugin evidence, and maintainer choice of package identity | Before release |
