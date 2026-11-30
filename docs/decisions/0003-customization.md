# 0003 — Make the target of each rule edit explicit

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Revisit when** A new catalog rule needs multiple option positions or nested object patches, or a framework domain introduces a default file scope.

## Context

A root exception can be shadowed by a file-specific rule. A consumer needs to choose the target deliberately. Native overrides express one-off file exceptions well. Editing one option in a configured rule with a native tuple replacement requires restating its severity and the other options. [Observed precedence](../research/2026-11-30-oxlint.md).

## Decision

Accept native `overrides` for file-specific exceptions. For edits to existing rules, expose a synchronous `customize({ root, scope })` callback. A named scope has a unique ID and one or more file patterns. Start each scope with an empty local rule map. An explicit `set` can override an inherited rule in that scope. Emit named scopes in declaration order followed by raw overrides, which can resolve an overlap.

| Operation | Behavior |
| --- | --- |
| `set(id, value)` | Add or fully replace a catalog rule on the selected target. A value is an Oxlint severity or the rule's typed tuple. |
| `severity(id, value)` | Edit an existing local rule and retain its options. |
| `patchOptions(id, changes)` | Update supplied properties of the current rule's options. Retain its severity and other properties. For the promise rule, arrays replace the previous array as a whole. |
| `scope(id)` | Select a declared scope. Unknown or duplicate names fail during construction. |

The only configurable rule in the initial catalog accepts one options object. Its Oxlint declaration supplies the input type for `patchOptions`. Adding another option shape calls for a new example and type check. The original proposal for a recursive positional merge remains in Git history. Named framework domains and AI policy belong to later milestones.

## Evidence

The [scoped config](../../test/consumer/scoped.mts) and the [native equivalent](../../test/consumer/raw.mts) produced the same diagnostics from the tarball on production TS, test TS, and an overlapping test TSX file. The editor keeps preset options when changing severity. Native overrides remain the shortest path for a single exception. [Packed-consumer checks](../../test/packed.mjs).

- 2026-11-30 — Proposed scope-local editing and a generic positional patch.
- 2026-11-30 — Accepted named file scopes, raw overrides, and a typed options-object patch after the packed-consumer trial.
