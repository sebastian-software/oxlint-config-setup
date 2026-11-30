# 0003 — Make the target of each rule edit explicit

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Revisit when** A new catalog rule needs multiple option positions or nested object patches, or a framework domain introduces a default file scope.

## Context

A root exception can be shadowed by a file-specific rule. A consumer needs to choose the target deliberately. Native overrides express one-off file exceptions well. Editing one option in a configured rule with a native tuple replacement requires restating its severity and the other options. [Observed precedence](../research/2026-11-30-oxlint.md).

## Decision

Accept native `overrides` for file-specific exceptions. For edits to existing rules, expose a synchronous `customize({ root, scope })` callback. A named scope has a unique ID and one or more file patterns. A caller-defined scope starts empty. Selecting a framework domain seeds it with the domain’s rules. An explicit `set` can override an inherited rule in that scope. Emit named scopes in declaration order followed by raw overrides, which can resolve an overlap.

| Operation | Behavior |
| --- | --- |
| `set(id, value)` | Add or fully replace a catalog rule on the selected target. A value is an Oxlint severity or the rule's typed tuple. |
| `severity(id, value)` | Edit an existing local rule and retain its options. |
| `patchOptions(id, changes)` | Update supplied properties of the current rule's options. Retain its severity and other properties. For the promise rule, arrays replace the previous array as a whole. |
| `scope(id)` | Select a declared scope. Unknown or duplicate names fail during construction. |

The `patchOptions` helper supports `typescript/no-floating-promises`, whose Oxlint declaration supplies the option type. Use `set` with a full Oxlint tuple for other option-bearing rules. A new patch shape needs a concrete use case and a type check. AI policy belongs to Milestone 3.

## Evidence

The [scoped config](../../test/consumer/scoped.mts) and the [native equivalent](../../test/consumer/raw.mts) produced the same diagnostics from the tarball on production TS, test TS, and an overlapping test TSX file. The editor keeps preset options when changing severity. Native overrides remain the shortest path for a single exception. [Packed-consumer checks](../../test/packed.mjs).

- 2026-11-30 — Proposed scope-local editing and a generic positional patch.
- 2026-11-30 — Accepted named file scopes, raw overrides, and a typed options-object patch after the packed-consumer trial.
- 2026-11-30 — Qualified typed replacements on the expanded catalog and edits inside an explicitly selected framework scope. [Domain scope decision](0008-domain-scopes.md), [consumer declaration checks](../../test/consumer/types.mts).
