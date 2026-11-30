# What an agent-oriented lint policy should catch

November 30, 2026. The working hypothesis is that a short, actionable diagnostic can improve the edit that follows it. A useful evaluation must detect a real defect, allow a sound repair, and catch attempts to silence the symptom while leaving the defect in place.

## Evidence behind the design

Oxlint already has an agent reporter. In the [local comparison](2026-11-30-oxlint.md), it emitted the file, line, severity, rule ID, and a suggested way to narrow an unknown value. The same reporter works on ordinary presets. We can evaluate reporting independently of which checks we turn on. [Oxlint output formats](https://oxc.rs/docs/guide/usage/linter/output-formats.html), [Oxc coding-agent workflow](https://oxc.rs/docs/guide/usage/coding-agents).

The anti-slop project checks patterns such as chains of assertions using ESTree and lexical scope, and documents the boundaries of its same-file analysis. That makes it a useful source of challenging examples. A native type-aware check can also reject a *single* narrowing assertion. Its broader reach needs testing on legitimate adapter code. OpenAI's account of using repair guidance in custom lints motivates testing the next edit; it is one team's report and provides no controlled evidence for this preset. [Anti-slop source and rule descriptions](https://github.com/dmmulroy/anti-slop), [Oxlint assertion rule](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-unsafe-type-assertion.html), [OpenAI engineering report](https://openai.com/index/harness-engineering/).

## Candidate ledger

| Candidate | Defect or tradeoff | Discriminating case and disposition |
| --- | --- | --- |
| `typescript/no-floating-promises` | An async operation can reject after the caller reports success. This matters for any author. | Put in the typed baseline. Test an unobserved rejection, proper propagation, and deliberately detached work with an error handler. An added `void` alone can satisfy a rule without handling rejection. |
| `typescript/no-unsafe-type-assertion` | An assertion can manufacture a contract for unvalidated input. | Trial as a typed overlay warning. The implemented probe contrasts a cast with a checked field. Add an adapter with a real validation boundary and a double cast before promotion. |
| `typescript/ban-ts-comment` | A compiler suppression can hide a regression. Legitimate negative type tests use documented `@ts-expect-error`. | Evaluate requiring a description for expected errors. Compare a blanket ignore, a meaningful type test, and a meaningless description that meets the length threshold. |
| `vitest/no-focused-tests` | A committed focused test removes coverage from the suite. | Evaluate in the Vitest scope of the general policy. Use the same token outside a test to detect scope leakage. |
| `eslint/no-warning-comments` and complexity limits | Legitimate issue references, generated tables, and boundary parsers can create noisy warnings. | Keep out of the initial overlay trial. Reconsider a narrow marker or threshold only when a consumer can supply actionable examples. |

## Evaluation before calling a preset AI-optimized

1. Collect paired tasks from a library, a service with external input, and a frontend test suite. Include legitimate exceptions and examples from human-authored and assisted changes. Keep authorship out of the configuration.
2. Run the same tasks against the same commit, tool versions, model, instructions, command, and time/turn budget. First vary only the overlay. In a separate comparison, hold rules fixed and vary default vs. agent output. Repeat runs and record the actual counts.
3. For each additional finding, record the rule, file, whether the repair preserves intent and passes tests, whether a suppression or a cast replaced the defect, and reviewer reasoning. Also record false positives, missed defects, turns to a correct repair, and lint runtime. Report denominators and unresolved disagreements.
4. Promote a rule only after reviewers can explain a reproducible gain over baseline, a clean legitimate counterexample, and an actionable repair on representative code. Publish the evidence per rule. Keep noisy candidates in the ledger with the reason for deferral. No model evaluation has been run in this research pass.

The production policy and promotion decision are tracked in [ADR 0004](../decisions/0004-agent-overlay.md).

The [Milestone 3 trial](../decisions/0009-ai-overlay-trial.md) records the first packed comparison, the two selected warnings, and the disposition of the compiler-comment and assertion-chain candidates.
