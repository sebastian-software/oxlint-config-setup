# 0004 — Evaluate agent guardrails as an opt-in overlay

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Revisit when** Paired task results challenge a rule, a candidate moves into the general policy, or an external plugin fills a verified gap.

## Context

A type-aware narrowing rule caught an unsafe cast that the baseline accepted. A runtime type guard and a property check satisfied both configurations. This demonstrates one useful diagnostic. The same rule could also flag code whose input was validated outside the current function. [Candidate ledger and evaluation protocol](../research/2026-11-30-agent-policy.md), [paired fixtures](../research/probe/).

## Decision

Keep `ai` off by default and independent of level and analysis mode. Apply the same selected configuration to every author in the declared file scope, locally and in CI. An entry can add a justified guardrail or tighten an active rule. Require an engine and scope match first. In syntax mode a typed-only candidate is ineligible. List those exclusions in the generated policy reference.

Each delta needs a defect description, a correct repair, a legitimate counterexample, and a baseline comparison. Give an experimental candidate warning severity. A team decides whether to fail on warnings. Document the upstream agent output flag separately, so teams can get concise repair guidance on any preset. Use structured JSON for automated comparisons. [Oxlint output formats](https://oxc.rs/docs/guide/usage/linter/output-formats.html).

The first trial candidate is `typescript/no-unsafe-type-assertion`. Compare it against a narrower double-assertion rule before promoting it. If a candidate demonstrably benefits every TS consumer at acceptable cost, move it to the relevant general level and remove its overlay entry. User exceptions retain their normal precedence.

## Alternatives and costs

Toggling every strict rule collapses two decisions and makes the extra findings hard to attribute. Loading an entire opinionated plugin quickly expands coverage but adds runtime cost, duplicate checks, and policy about legitimate domain code. A narrow overlay costs more per rule to validate. It lets us document which specific repairs improved under the same tasks.

## Verification and history

Milestone 3 holds the reporter constant when comparing policies and holds policy constant when comparing reporters. Publish the added diagnostics, clean counterexamples, verified repairs, bypasses, and runtime. A successful fixture alone supports a trial, while a product claim about agent performance requires comparative results. [Roadmap](../../ROADMAP.md).

- 2026-11-30 — Accepted the opt-in policy and admission process. The initial candidate remains experimental.
- 2026-11-30 — The first packed trial admitted two warnings and retained the default compiler-comment options. The comparison includes working repairs, a sound adapter, two missed defects, and the narrower syntax alternative. [Selection and measured results](0009-ai-overlay-trial.md).
