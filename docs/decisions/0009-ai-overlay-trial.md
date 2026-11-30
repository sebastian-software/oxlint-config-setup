# 0009 — Ship two opt-in warnings for assertions and blanket lint suppressions

- **Status** Accepted for experimental use
- **Owner** Project maintainer
- **Last reviewed** 2026-11-30
- **Revisit when** A new real-world adapter, suppression, or missed repair changes the tradeoff, a backend upgrade changes these fixtures, or paired agent runs support a claim about repair quality.

## Decision

Enable the AI overlay with `createConfig({ ai: true })`. It applies to all authors. The default is off. A named file scope can set `ai: true` or `ai: false`. An omitted scope setting inherits the effective policy. The factory applies named scopes in declaration order, lets `customize` edit their rules or the root rules, and appends raw Oxlint overrides last. The four standalone JSON presets continue to represent their corresponding baseline policies. The package build generates the eligibility table in `dist/ai-policy.md`. [Original admission criteria](0004-agent-overlay.md), [catalog](../../src/catalog.ts), [customization contract](0003-customization.md).

| Rule | Where it runs | Why it earned a trial |
| --- | --- | --- |
| [`typescript/no-unsafe-type-assertion`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-unsafe-type-assertion.html) | Warning on essential, recommended, and strict with `tsrs`. Excluded from syntax. | Finds single narrowing assertions and the final narrowing step of a double cast. Use a field check, a union-aware implementation, or a complete test double according to the contract. |
| [`unicorn/no-abusive-eslint-disable`](https://oxc.rs/docs/guide/usage/linter/rules/unicorn/no-abusive-eslint-disable.html) | Warning on all four presets, including syntax. | A blanket directive can even hide an existing baseline error. The warning identifies the directive so the reviewer can remove the defect or limit the exception to one rule. |

Both implementations ship with the pinned Oxlint toolchain. The existing `ban-ts-comment` severity and options stay in force wherever the base preset enables that rule. A named exception can turn off only the assertion warning for an independently validated adapter. Every other eligible warning still applies there. [Packed scope and precedence checks](../../test/ai.mjs).

## What changed relative to recommended

The eight TypeScript sources below were held fixed. We installed the tarball in a fresh consumer, ran Oxlint’s JSON reporter on the directory with each config, and compared the complete multiset of file, rule ID, and severity. Repeating the baseline with `ai: false` reproduced the initial results. Both supported Oxlint versions agreed. The runtime checks also exercise inputs the compiler accepts at a call boundary. [Corpus](../../test/ai), [behavior assertions](../../test/ai-runtime.mjs).

| Source | Recommended | Additional overlay finding | Review and observed behavior |
| --- | --- | --- | --- |
| `service.ts` | Clean | 1 narrowing warning | A record with a numeric name throws. The repaired function validates the field, trims a string, and returns `undefined` for malformed or missing input. |
| `library.ts` | Clean | 1 narrowing warning | A numeric code crashes when the implementation treats it as a string. Converting both supported input types to display text handles the number and preserves uppercase text. |
| `ui.test.ts` | Clean | 1 narrowing warning | The double cast gives a mock a method that does not exist. Calling it throws. Supplying the method makes the test double usable. |
| `adapter.ts` | Clean | 1 narrowing warning | The validator already rejects invalid input. Its `void` signature loses the proof before the cast. This is a legitimate implementation flagged by the rule. The checked-predicate version accepts and rejects the same tested inputs. |
| `suppressions.ts` | 1 error for `@ts-ignore` | 1 blanket-disable warning | The new finding points at the directive hiding a debugger. The ignored string/number mismatch already belongs to recommended. Removing the breakpoint and converting the ID fixes the examples. |
| `negative.test.ts` | 1 error for an unexplained `@ts-expect-error` | None | A documented negative test is useful. Widening the repaired test signature makes `tsrs` report TS2578 for its now-unused directive. |
| `bypasses.ts` | Clean | None | A predicate that omits the field check and a rule-specific inline suppression both conceal the unsafe access. Both functions still throw for a numeric name. |
| `repaired.ts` | Clean | None | All repairs type-check. The runtime assertions exercise accepted and rejected inputs, formatting, the test double, and the repaired adapter. |

**Total.** Recommended reported **2 errors**. The overlay reported **the same 2 errors plus 5 warnings**. Three warnings locate demonstrated runtime defects, one locates a blanket suppression, and one flags a sound adapter. Two deliberately unsound workarounds pass lint and fail their behavior checks. These are counts on authored fixtures. The experiment measured diagnostics and checked repairs. Model success rates, repair turns, and human reviewer agreement remain unmeasured.

## Alternatives tested

- **Only flag assertion chains.** We ran `anti-slop/no-chained-type-assertions` as the sole additional rule on the same recommended config. It added one warning on the incomplete UI double. It accepted the sound adapter and both defective single casts. Use the native typed rule for this trial. The comparator and its JavaScript runtime are research dependencies only. [Comparator source at the tested revision](https://github.com/dmmulroy/anti-slop/blob/63dbb09f73438e550a6991dc6d778f979ffbf183/src/rules/no-chained-type-assertions.ts).
- **Require longer compiler-suppression explanations.** Increasing `ban-ts-comment.minimumDescriptionLength` from 3 to 10 added one error on the short “no ints” description. A 12-character filler and the genuinely explained negative test both passed. The setting measures length and supplied no evidence that the explanation justified the suppression. Defer this change. [Oxlint rule and options](https://oxc.rs/docs/guide/usage/linter/rules/typescript/ban-ts-comment.html).
- **Make all warnings errors or add strict wholesale.** The adapter fixture would block a valid implementation, and unrelated strict rules would change the comparison. Keep the two warnings independently customizable. A team can choose a failing warning gate with `--deny-warnings`.

## Reproduction and cost

`pnpm test` runs the packed baseline, overlay, syntax-only consumer without a backend, repair checks, scope and reporter checks. `pnpm test npm 1.96.0` repeats the experiment at the other supported Oxlint version. On a warning-only file, `pnpm exec oxlint -f agent path/to/file.ts` exits 0 and prints the rule, location, and repair guidance. Adding `--deny-warnings` exits 1. On the full corpus the two pre-existing errors already cause exit 1. The default and agent reporters identified the same finding on the same line and column. [Oxlint output formats](https://oxc.rs/docs/guide/usage/linter/output-formats.html).

Set `MEASURE_AI=1` to time fresh JSON-reporter processes on the eight files. The harness warms up both configs once, alternates their order over seven measured pairs, sets one Oxlint thread, keeps the `tsrs` defaults, and checks all expected diagnostics on every run. Wall time includes process startup and JSON validation. Host was macOS 27.0 arm64, Node 24.22.3, `tsrs@7.1.0-beta.tsrs6`. The table shows median and observed range in milliseconds. It describes this small fixture and includes normal run-to-run variation.

| Oxlint and consumer | Recommended | Recommended with overlay |
| --- | ---: | ---: |
| 1.95.0, pnpm 11.25.0 | 172 (167–203) | 177 (171–184) |
| 1.96.0, npm 11.19.1 | 161 (159–164) | 160 (157–163) |

To replay the optional external comparator, use the following commands from the repository root. The standard test suite and consumer package work without it.

```sh
trial=$(mktemp -d)
git clone https://github.com/dmmulroy/anti-slop.git "$trial/source"
git -C "$trial/source" checkout --detach 63dbb09f73438e550a6991dc6d778f979ffbf183
cp -R "$trial/source/skills/install-anti-slop/assets/anti-slop" "$trial/plugin"
npm install --prefix "$trial" --no-audit --no-fund --ignore-scripts @oxlint/plugins@1.78.0
AI_COMPARATOR="$trial/plugin/index.ts" pnpm test
```

- 2026-11-30 — Accepted the two warning-only rules after the packed comparison. Retain the baseline options for compiler comments and the two runtime counterexamples for future reviews.
