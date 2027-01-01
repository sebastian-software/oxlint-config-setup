# Architecture decision records

An accepted record guides implementation. A proposed record has a named question that the next experiment must settle. Implementation and release status live in the [roadmap](../../ROADMAP.md).

| ID | Status | Decision | Next review |
| --- | --- | --- | --- |
| [0001](0001-factory-and-presets.md) | Accepted | Build named presets with the public factory | Config resolution or entry-point performance regression |
| [0002](0002-type-aware-execution.md) | Superseded by [0006](0006-rust-type-aware-execution.md) | Qualify two typed backends | Historical |
| [0003](0003-customization.md) | Accepted | Edit a finished config with rule helpers, globally or for specific files | New rule target or option shape |
| [0004](0004-agent-overlay.md) | Accepted | Offer an opt-in, evaluated agent overlay | A candidate earns promotion or a measured counterexample changes the policy |
| [0005](0005-rule-ownership-and-upgrades.md) | Accepted | Assign one owner per diagnostic and version the policy | Catalog, stability, or duplicate-ownership change |
| [0006](0006-rust-type-aware-execution.md) | Accepted | Use `tsrs` as the sole backend for type-aware lint | Compiler target change or a reproducible compatibility gap |
| [0007](0007-core-rule-tiers.md) | Superseded by [0010](0010-upstream-preset-parity.md) | Select cumulative core rules using typescript-eslint 8.74.0 as a reference | Upstream membership, stability, or consumer behavior changes |
| [0008](0008-domain-scopes.md) | Accepted | Assign framework rules and overlapping test files to explicit scopes | A new shared diagnostic or an Oxlint override change |
| [0009](0009-ai-overlay-trial.md) | Accepted for trial | Warn on narrowing assertions and blanket lint suppressions | New repair evidence, counterexamples, or changed backend behavior |
| [0010](0010-upstream-preset-parity.md) | Superseded by [0012](0012-composed-typed-presets.md) | Mirror the upstream type-checked presets | A reference or native toolchain update |
| [0011](0011-react-hooks.md) | Accepted | Use native equivalents of Meta’s recommended Hooks rules and review option differences | A reference preset, native option schema or diagnostic changes |
| [0012](0012-composed-typed-presets.md) | Accepted | Compose the ESLint base, TypeScript preset, and formatter policy | Upstream settings, adapter behavior, or Oxlint coverage changes |

## Maintaining a record

Start a proposal from the [template](template.md). Link a dated measurement, upstream source, or consumer example. Name the alternative, its cost, the decision owner, and an event that should reopen the question. Record open work in a roadmap milestone with an observable exit condition.

At a review trigger, append a dated entry describing what changed and link the evidence. Clarifications and fresh measurements can update the existing record. A reversal gets a new ID. Mark the predecessor **Superseded by NNNN**, link the records both ways, and update this table in the same change. A declined proposal retains its rationale under **Rejected**. The project maintainer owns acceptance, supersession, and keeping this index current.
