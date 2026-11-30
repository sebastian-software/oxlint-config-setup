# 0007 — Curate three cumulative TypeScript rule tiers

- **Status** Superseded by [0010](0010-upstream-preset-parity.md)
- **Owner** Project maintainer
- **2026-11-30 amendment** The five-rule essential and syntax policies remain available. ADR 0010 replaces the recommended and strict selections. [Preset parity](0010-upstream-preset-parity.md).
- **Last reviewed** 2026-11-30
- **Revisit when** A pinned rule changes category or behavior, typescript-eslint revises its corresponding preset, or a supported consumer supplies a false positive with a reproducible fixture.

## Decision

Use `essential` for five checks with concrete runtime consequences and a small repair surface. It is a project-defined adoption floor. Use `recommended` by default. Its six additional rules cover unsafe values, suppression comments, and async callback contracts. Reserve four more rules for `strict`, where the right repair often depends on a dependency, API contract, or domain assumption. Each step retains the severity and options of every inherited rule. All selected rules report errors. Optional framework scopes have their own membership. [Factory contract](0001-factory-and-presets.md), [scope ownership](0008-domain-scopes.md).

The comparison uses the generated flat configs from **typescript-eslint 8.74.0**. In the table, *Recommended* and *Strict* refer to the first upstream syntax preset containing the rule. *Recommended typed* and *Strict typed* refer to the first type-checked preset containing it. Local core rows are our JavaScript policy. The Oxlint IDs link to the native implementation’s documentation. The package executes these rules with Oxlint and uses `tsrs` for typed analysis. [Upstream preset guide](https://typescript-eslint.io/users/configs/), [recommended](https://github.com/typescript-eslint/typescript-eslint/blob/v8.74.0/packages/eslint-plugin/src/configs/flat/recommended.ts), [recommended-type-checked](https://github.com/typescript-eslint/typescript-eslint/blob/v8.74.0/packages/eslint-plugin/src/configs/flat/recommended-type-checked.ts), [strict](https://github.com/typescript-eslint/typescript-eslint/blob/v8.74.0/packages/eslint-plugin/src/configs/flat/strict.ts), [strict-type-checked](https://github.com/typescript-eslint/typescript-eslint/blob/v8.74.0/packages/eslint-plugin/src/configs/flat/strict-type-checked.ts).

| First tier | Oxlint rule | Upstream basis | Reason for inclusion at this tier |
| --- | --- | --- | --- |
| `essential` | [`eslint/no-debugger`](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-debugger.html) | Local core | A committed breakpoint can interrupt a running application. Remove it or allow it on an explicit file scope. |
| `essential` | [`eslint/no-dupe-keys`](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-dupe-keys.html) | Local core | A later property silently replaces an earlier one. This also covers JavaScript loaded outside the compiler project. |
| `essential` | [`typescript/no-duplicate-enum-values`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-duplicate-enum-values.html) | Recommended | Two enum members with the same literal value lose their distinction at runtime. Assign distinct values or document the intentional alias locally. |
| `essential` | [`typescript/await-thenable`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/await-thenable.html) | Recommended typed | An import can change from asynchronous to synchronous while its caller keeps awaiting the result. Inspect the producer contract before changing the call. |
| `essential` | [`typescript/no-floating-promises`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-floating-promises.html) | Recommended typed | A dropped promise can leave a rejection unobserved. Await it, handle the rejection, or mark intentional fire-and-forget with `void`. |
| `recommended` | [`typescript/ban-ts-comment`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/ban-ts-comment.html) | Recommended | A blanket suppression can conceal the next regression. The fixtures reject `@ts-ignore` and accept a described `@ts-expect-error` on a type test. |
| `recommended` | [`typescript/no-explicit-any`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-explicit-any.html) | Recommended | An explicit `any` removes checks at an API boundary. Use `unknown` until the caller has evidence of the value’s shape. |
| `recommended` | [`typescript/no-array-delete`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-array-delete.html) | Recommended typed | Deleting an array element leaves a hole and preserves the length. The fixture uses `splice` for actual removal. |
| `recommended` | [`typescript/no-misused-promises`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-misused-promises.html) | Recommended typed | Passing an async callback to `forEach` loses the caller’s ability to await completion. This covers a different call site from a standalone dropped promise. |
| `recommended` | [`typescript/no-unsafe-assignment`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-unsafe-assignment.html) | Recommended typed | An unannotated assignment from `JSON.parse` propagates `any` even when the source has no explicit `any`. Assign to `unknown` at the boundary. |
| `recommended` | [`typescript/only-throw-error`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/only-throw-error.html) | Recommended typed | Throwing a string drops the stack and ordinary error properties. Construct an `Error` in the fixture. |
| `strict` | [`typescript/no-non-null-assertion`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-non-null-assertion.html) | Strict | A postfix `!` allows a missing value through. Requiring a guard or a fallback can change an API’s handling of missing input. |
| `strict` | [`typescript/no-deprecated`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-deprecated.html) | Strict typed | Following an imported declaration’s `@deprecated` tag surfaces migration work. The upstream library controls when this starts affecting callers. |
| `strict` | [`typescript/no-misused-spread`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-misused-spread.html) | Strict typed | Object spread on a `Map` discards its entries. Choosing `Object.fromEntries` or another representation requires the caller to identify the intended shape. |
| `strict` | [`typescript/use-unknown-in-catch-callback-variable`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/use-unknown-in-catch-callback-variable.html) | Strict typed | A promise rejection may contain any value. Typing the callback parameter as `unknown` makes downstream code narrow it. Adoption touches existing error handlers. |

## Options and boundaries

The only explicit root option is `ignoreVoid: true` on `no-floating-promises`, carried forward from Milestone 1. Writing `void save()` marks the discard as intentional. It leaves rejection handling to the application. Other rows use the pinned Oxlint defaults. Upstream strict sets `ban-ts-comment.minimumDescriptionLength` to 10. Our strict tier retains the recommended setting so changing levels keeps the behavior of that shared rule. Consumers can set the stricter option through the factory.

`syntax` is the five syntax-capable rules from `recommended`. It includes the two local core rules, duplicate enum values, suppression comments, and explicit `any`. It works without a TypeScript project or backend. The three other presets request typed analysis. Compiler diagnostics stay in the workspace build.

## Alternatives and deferred rules

Importing every typescript-eslint recommendation would add rules whose native behavior and adoption cost we have yet to test. Importing an Oxlint category would allow an upstream membership change to introduce new default errors. Pin individual rule IDs and require an invalid example, a clean repair, and a tier decision for each addition. [Ownership and upgrade policy](0005-rule-ownership-and-upgrades.md).

Defer `typescript/no-unnecessary-condition` despite its place in upstream strict-type-checked. Oxlint classifies it as nursery on the baseline. Revisit after graduation and a reference-workspace counterexample. Keep `typescript/no-unsafe-type-assertion` in the proposed agent experiment. Its narrowing policy needs evidence from real boundaries. Formatting remains outside the core set. [Oxlint condition rule](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-unnecessary-condition.html), [agent overlay ADR](0004-agent-overlay.md).

## Verification and history

- 2026-11-30 — Accepted after running the packed factory and JSON entries on the same compiling workspace. Each tier produced exactly one finding per selected rule. The incremental rebuild changed a public return type and removed just the expected finding in its consumer. The harness asserts rule IDs, severity, paths, lines, clean repairs, and identical shared-rule settings. [Executable expectations](../../test/references.mjs), [test results](../research/2026-11-30-project-references.md).
