# 0003 — Make the target of each rule edit explicit

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-12-01
- **Revisit when** A new catalog rule needs multiple option positions or nested object patches, or a framework domain introduces a default file scope.

## Context

A root exception can be shadowed by a file-specific rule. A consumer needs to choose the target deliberately. Native overrides express one-off file exceptions well. Editing one option in a configured rule with a native tuple replacement requires restating its severity and the other options. [Observed precedence](../research/2026-11-30-oxlint.md).

## Decision

Use the config-first editing API from the ESLint setup. Consumers call `createConfig()`, pass that object to synchronous rule helpers, then export it directly. The result remains a native, JSON-serializable Oxlint config. This lets a project add or remove a single exception without reorganizing its factory call. [ESLint rule helpers](https://github.com/sebastian-software/eslint-config-setup/blob/28349c84fa9e8ea944f4d6f2ea1a304336d5ec58/packages/eslint-config/src/api/rule-helpers.ts), [packed consumer](../../test/consumer/helpers.mts).

`setRuleSeverity`, `configureRule`, and `disableRule` visit every explicit occurrence by default, including settings in TypeScript compatibility and native override blocks. With a target, they edit only that block. A scoped severity or option edit uses its local setting or falls back to the root. When neither exists, use `addRule` to supply a complete setting. `configureRule` replaces the option arguments and preserves severity. `addRule` writes to one block, defaulting to the root. `disableAllRulesBut` isolates a rule across the config for debugging.

The target can name a declared scope or specify an ordered list of file globs. For convenience the six ESLint file conventions are available by name. A caller-declared name wins. A new convention or glob target is appended on its first edit. Reusing the same target keeps its position, so later matching blocks take precedence. Scope names select files and never implicitly enable a test runner. The package keeps names outside the serialized config.

The callback and native overrides shipped in 0.3.0 remain supported. At construction, the factory emits named scopes in declaration order, followed by raw overrides. The callback provides the following operations.

| Operation | Behavior |
| --- | --- |
| `set(id, value)` | Add or fully replace a catalog rule on the selected target. A value is an Oxlint severity or the rule's typed tuple. |
| `severity(id, value)` | Edit an existing local rule and retain its options. |
| `patchOptions(id, changes)` | Update supplied properties of the current rule's options. Retain its severity and other properties. For the promise rule, arrays replace the previous array as a whole. |
| `scope(id)` | Select a declared scope. Unknown or duplicate names fail during construction. |

The `patchOptions` helper supports `typescript/no-floating-promises`, whose Oxlint declaration supplies the option type. Use `set` with a full Oxlint tuple for other option-bearing rules. A new patch shape needs a concrete use case and a type check. AI policy belongs to Milestone 3.

## Evidence

The [config-first helpers](../../test/consumer/helpers.mts), [callback](../../test/consumer/scoped.mts), and [native equivalent](../../test/consumer/raw.mts) produce the same diagnostics on production TS, test TS, and an overlapping test TSX file. The installed declaration tests check option types for specific rule IDs. [Packed-consumer checks](../../test/packed.mjs).

- 2026-11-30 — Proposed scope-local editing and a generic positional patch.
- 2026-11-30 — Accepted named file scopes, raw overrides, and a typed options-object patch after the packed-consumer trial.
- 2026-11-30 — Qualified typed replacements on the expanded catalog and edits inside an explicitly selected framework scope. [Domain scope decision](0008-domain-scopes.md), [consumer declaration checks](../../test/consumer/types.mts).
- 2026-12-01 — Adopted the ESLint package’s in-place rule helpers as the primary customization API.
