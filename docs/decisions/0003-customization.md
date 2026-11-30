# 0003 — Make the target of each rule edit explicit

- **Status** Proposed
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Revisit when** A mixed-workspace prototype can demonstrate the API against overlapping scopes and a packed consumer.

## Context

v1 can edit every explicit occurrence of a rule through a single untargeted call. In our Oxlint probe a root `off` left a matching file-specific error active. Reviewers need to see whether a rule edit applies to production, tests, or an overlapping path. [Predecessor helper semantics](../research/predecessors.md), [observed precedence](../research/2026-11-30-oxlint.md).

## Proposed contract

Pass a synchronous `customize({ root, scope })` callback to the factory. Give every user-selected scope a unique ID, a domain, and file globs. Resolve IDs during factory construction so the emitted config contains only upstream fields. Return a fresh ordinary config on every call.

| Operation on a target | Proposed behavior |
| --- | --- |
| `set(id, value)` | Add or fully replace the local rule. Accept an Oxlint severity or a complete tuple. Setting `"off"` creates an explicit exception. |
| `severity(id, value)` | Change an existing local rule's severity and preserve its complete option tuple. |
| `patchOptions(id, positions)` | Preserve severity. Merge plain objects recursively at supplied tuple positions. Replace arrays and scalars. Keep trailing positions. |
| `scope("unit")` | Select exactly the declared scope. Unknown or duplicate scope IDs are configuration errors. |

For a severity or option patch with no explicit rule on the selected target, report the target and rule ID. Use `set` to create a scoped exception to an inherited rule. Validate factory keys and catalog rule IDs. Allow native Oxlint `overrides` as a final escape hatch for unmodeled plugin rules and raw file patterns. Treat external plugin IDs and options in that escape hatch as Oxlint input.

Build the catalog baseline, apply domain policies to their declared scopes in declaration order, then apply eligible AI deltas to each target. Run consumer edits on these maps. Append raw consumer overrides last. The callback changes the chosen map in place during construction. A later matching scope can still win over a root or earlier scope edit. An example in `packages/web/button.test.tsx` may match both a React scope and a later Vitest scope. A matching raw override at the end gets final say for rules it sets.

For example, patching `[{ allow: ["staging"], limit: { max: 8 } }]` with `[{ allow: [], limit: { min: 2 } }]` yields `[{ allow: [], limit: { max: 8, min: 2 } }]`. Call `set` with a full tuple to remove inherited option properties within that target.

## Alternative and decision test

Plain upstream `rules` and `overrides` already express full replacements. They avoid a new helper vocabulary but force users to restate preset options for a one-field change. Before accepting this proposal, implement the examples both ways, type-check the declarations, and compare the emitted policy for production, tests, and an overlapping TSX file. Keep only the operations that reduce a demonstrated consumer burden. Milestone 1 owns this decision. [Roadmap](../../ROADMAP.md).

- 2026-11-30 — Proposed scoped rule editing. Method names, the error contract, and option typing are subject to the consumer prototype.
