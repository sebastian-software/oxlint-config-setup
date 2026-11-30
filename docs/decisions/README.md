# Architecture decision records

An accepted record guides implementation. A proposed record has a named question that the next experiment must settle. Implementation and release status live in the [roadmap](../../ROADMAP.md).

| ID | Status | Decision | Next review |
| --- | --- | --- | --- |
| [0001](0001-factory-and-presets.md) | Accepted | Build named presets with the public factory | First packed consumer |
| [0002](0002-type-aware-execution.md) | Superseded by [0006](0006-rust-type-aware-execution.md) | Qualify two typed backends | Historical |
| [0003](0003-customization.md) | Accepted | Edit a catalog rule at the root or in a named file scope | New option shapes or framework scopes |
| [0004](0004-agent-overlay.md) | Accepted | Offer an opt-in, evaluated agent overlay | First paired evaluation or any promotion into the overlay |
| [0005](0005-rule-ownership-and-upgrades.md) | Accepted | Assign one owner per diagnostic and version the policy | First catalog import or a change to upstream stability |
| [0006](0006-rust-type-aware-execution.md) | Accepted | Use `tsrs` as the sole backend for type-aware lint | Compiler target change or a reproducible compatibility gap |

## Maintaining a record

Start a proposal from the [template](template.md). Link a dated measurement, upstream source, or consumer example. Name the alternative, its cost, the decision owner, and an event that should reopen the question. Record open work in a roadmap milestone with an observable exit condition.

At a review trigger, append a dated entry describing what changed and link the evidence. Clarifications and fresh measurements can update the existing record. A reversal gets a new ID. Mark the predecessor **Superseded by NNNN**, link the records both ways, and update this table in the same change. A declined proposal retains its rationale under **Rejected**. The project maintainer owns acceptance, supersession, and keeping this index current.
