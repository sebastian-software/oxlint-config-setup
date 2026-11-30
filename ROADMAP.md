# Implementation roadmap

**Status on November 30, 2026.** Discovery is complete for the initial design. Production implementation begins with Milestone 1. The first useful deliverable is a packed preset that catches one real TypeScript defect, accepts its repair, and lets a consumer change policy for one file group.

## 0. Establish the baseline · complete

- Reviewed both [predecessors](docs/research/predecessors.md) at recorded revisions.
- Compared syntax, Go-backed and Rust-backed typed lint, a candidate overlay, compiler diagnostics, and override precedence in [three isolated consumers](docs/research/2026-11-30-oxlint.md).
- Recorded [architecture decisions](docs/decisions/README.md) and a [protocol for measuring agent outcomes](docs/research/2026-11-30-agent-policy.md).

## 1. Deliver a factory-to-consumer slice · next

**Depends on** the factory and execution decisions. Implement in this repository as a single TypeScript package. Use a private package identity for packed-consumer tests until the release name is settled.

1. Define a typed catalog with two initial entries, `eslint/no-debugger` and `typescript/no-floating-promises`. Specify domain and engine, pin tool versions, and declare the available plugin and category settings explicitly.
2. Implement synchronous `createConfig()` and generate the first `recommended` and `syntax` JSON files by invoking it. Produce ESM and declarations. Install a tarball into a separate consumer.
3. Exercise an actual `oxlint.config.mts` import and a `.oxlintrc.json` relative path under `node_modules`. Run against a clean example and a failing one. Use the same rule IDs, options, severity, and file scope for shared cases.
4. Prototype one caller-defined test scope, an option patch, a root edit, and a file-specific exception. Compare the helper with raw Oxlint overrides under overlapping globs. Accept or supersede [ADR 0003](docs/decisions/0003-customization.md) before freezing the surface.

**Exit evidence.** A clean install can load each entry point. Recommended reports the dropped promise, syntax runs without a backend, and the repaired file passes. A scoped exception changes exactly one intended path. A second factory call returns independent values. Rebuilding the same preset yields identical JSON bytes.

## 2. Qualify presets, scopes, and TypeScript execution

**Depends on** the packed slice. Expand the catalog into essential, recommended, and strict. Curate by defect class. Start with promise handling, unsafe async callbacks, suppression comments, duplicate declarations or keys, and focused tests. Incrementally qualify React/JSX accessibility, Node, Vitest, and Jest on explicit file scopes. Give every entry a valid and invalid fixture and an upstream rule link. Use the same behavior tests for the static presets and their equivalent factory inputs.

| Consumer or lane | Required evidence |
| --- | --- |
| JavaScript and TS syntax only | No backend or tsconfig installed. Native checks work, and typed IDs are absent from the shipped syntax config. |
| TS 7.0 reference | Node floor and current supported line, exact Oxlint and Go backend. Cover ESM/CJS, TSX, project references with built declarations, and the documented failure or remediation with missing outputs. |
| TS 7.1 beta trial | Only `tsrs` installed as the backend. Compare typed rule IDs, severity, locations, and fixes on the same corpus. Use the matching upstream compiler revision when assessing compiler parity. |
| Mixed workspace | Run via root discovery and via an explicit config. Exercise a nested config, ignored files, files outside the TS project, and overlapping React/test scopes. Verify editor results on one opened TS file. |
| Packed npm and pnpm consumers | Resolve every advertised entry from outside the source tree. Run real lint and declaration checks. A missing backend yields an actionable setup diagnostic. |
| Performance | Record host, versions, file count, threads, and warm-ups. Measure cold CLI startup, a repeat lint run, end-to-end typed lint, and peak RSS. Compare backends and entry points on identical inputs. |

**Exit evidence.** Publish a compatibility table with test dates and exact versions, the generated preset catalogs, clean-consumer results, and a diff of backend findings. Mark any mismatch with its reproducer and support boundary. Promote the Rust lane only after a recorded decision. [Execution decision](docs/decisions/0002-type-aware-execution.md), [rule ownership](docs/decisions/0005-rule-ownership-and-upgrades.md).

## 3. Evaluate the AI overlay

**Depends on** a working default and scoped overrides. Corpus collection can start during Milestone 2. Add the warning-only narrowing-assertion trial and a documented suppression candidate. Inspect false positives around validated input boundaries and type tests. Compare against narrow syntax checks. Record the cost of an extra plugin only if native checks leave a meaningful gap.

**Exit evidence.** Publish the rule-by-rule comparison on paired tasks, including extra diagnoses, correct repairs, remaining defects, suppression workarounds, false positives, and reviewer decisions. Replay with AI off to verify baseline behavior. Show that syntax mode, file scopes, and user exceptions are honored. Publish an example agent command and its expected exit behavior. [Evaluation protocol](docs/research/2026-11-30-agent-policy.md), [overlay decision](docs/decisions/0004-agent-overlay.md).

## 4. Qualify migration and prepare a release

**Depends on** qualified presets and a recorded disposition for the overlay trial. Run the TypeScript library, frontend/test, and reference-workspace migration cases from the predecessor review. Map v1 loader calls, JSON paths, levels, scopes, AI options, and helper mutations to the new API. Record intentional diagnostic differences and plugin gaps. Evaluate Playwright, Storybook, Testing Library, and SonarJS individually against the plugin admission decision.

Resolve package identity, supported engines, peer ranges, and license before distribution. Document installation, normal local/CI/editor commands, missing-backend remediation, and the compatibility matrix in US English. Build the tarball from a clean checkout, check its contents, and run both package-manager smoke tests against those exact bytes. Set up a pinned release gate and a separate upstream comparison job.

**Exit evidence.** A maintainer can reproduce a release candidate and follow each migration guide on its fixture. The review identifies exactly which findings come from core, a selected domain, or the AI overlay. A release decision links passing jobs, measured regressions, and the changelog. Publication is a separate action.

## Decisions still to make

| Question | Evidence needed | Decision point |
| --- | --- | --- |
| Which helper operations and option types belong in the public API? | Typed consumer examples and real overlapping-scope behavior | End of Milestone 1 |
| Which Node versions, backend tuples, and peer ranges will be supported? | Packed consumer, project-reference, editor, and platform matrix on each claimed tuple | End of Milestone 2 |
| Which AI rules earn a place, and at which severity? | Measured repairs, counterexamples, and adoption cost by rule | End of Milestone 3 |
| Which v1 integrations justify their cost, and what name will ship? | Migration diffs, specialist plugin evidence, and maintainer choice of package identity | Before release |
