# 0012 — Build the typed presets from ESLint and typescript-eslint

- **Status** Accepted on December 1, 2026
- **Owner** Project maintainer
- **Supersedes** The rule selection for recommended and strict in [ADR 0010](0010-upstream-preset-parity.md)
- **Revisit when** An upstream preset changes, Oxlint adds either missing core rule, or a consumer reports a difference in diagnostics or plugin cost.

## Decision

A team adopting the default preset should get the JavaScript checks maintained by ESLint as well as type-aware TypeScript checks. Apply these layers in order when building the package.

1. Start with `js.configs.recommended` from `@eslint/js@10.0.1`. Its 64 rules flag problems such as leftover breakpoints and duplicate object keys.
2. Apply the flat `recommended-type-checked` or `strict-type-checked` preset from `@typescript-eslint/eslint-plugin@8.74.0`. Preserve file patterns, explicit disables, and options. For example, both tiers report a duplicate object key in JavaScript. On TypeScript files the upstream preset delegates this check to the compiler. Projects continue to run their regular type check separately.
3. Apply `eslint-config-prettier/flat@10.1.9`. Oxfmt recommends this list for ESLint compatibility. Translate both numeric zero and `"off"` into explicit disables for the available native rule IDs. This gives five settings on the supported versions. The ESLint base enables `no-unexpected-multiline`, so this last layer changes its effective severity. The other four are `eslint/curly`, `unicorn/empty-brace-spaces`, `unicorn/no-nested-ternary`, and `unicorn/number-literal-case`. Consumers can re-enable individual rules through the editing API.

ESLint, its TypeScript plugin, and the formatter config are pinned development dependencies. The factory and JSON files ship the translated settings. Formatting the source remains a separate command such as `oxfmt --check`. The five-rule syntax and essential policies retain their existing purpose. [typescript-eslint setup](https://typescript-eslint.io/getting-started/typed-linting/) · [Oxfmt guidance](https://oxc.rs/docs/guide/usage/formatter/migrate-from-prettier.html#update-lint-rules) · [Preset generator](../../scripts/sync-upstream.mjs)

| Preset | Enabled settings on JavaScript | Enabled settings on TypeScript |
| --- | ---: | ---: |
| recommended | 104 | 91 |
| strict | 132 | 119 |

The counts include the bundled numeric-literal rule and reflect the final formatter settings. They count configured rules. A parser can also reject invalid syntax before any rule runs.

## Two core rules have different owners in Oxlint

**Legacy octal literals.** In an ES module the parser already rejects `010`. In a CommonJS file or a TypeScript script, the same source passed Oxlint’s native checks on both supported versions. The package supplies `setup/no-octal` through Oxlint’s JS plugin interface. It checks the raw spelling of numeric literals, including leading-zero decimal forms such as `08` that the ESLint rule also covers. Explicit octal (`0o10`), decimal fractions, strings, regular expressions, and comments pass. There is no automatic fix because the intended value may be decimal or octal. A file rejected by the parser produces a single parser diagnostic. The adapter runs from the installed package with either entry point. [ESLint rule](https://eslint.org/docs/latest/rules/no-octal) · [Bundled implementation](../../compat.js)

The adapter has a startup cost. In a local, single-threaded three-file typed probe on Oxlint 1.96.0, seven alternating measured runs had median wall times of 121 ms for native rules alone and 159 ms with the adapter. These figures describe a small cold CLI invocation. Replace the adapter when a native rule covers the same inputs.

**Duplicate parameter names.** Oxlint has no independent `no-dupe-args` rule. In the tested ES module its parser reports the duplicate. In the CommonJS fixture, the ESLint base enables the native `no-redeclare` rule, which reports the duplicate once. On TypeScript files, typescript-eslint explicitly disables the upstream parameter rule. We rely on these existing checks. Disabling `no-redeclare` in a CommonJS file can also remove its duplicate-parameter finding. The two upstream rule IDs cannot be controlled independently in that case. [ESLint rule](https://eslint.org/docs/latest/rules/no-dupe-args)

## Verification and upgrades

The release gate installs the tarball in fresh projects with Oxlint 1.95.0 and 1.96.0. It compares the effective rules and diagnostics to the composed ESLint reference and checks the gap examples separately. A multi-line function call passes the default policy and reports a lint error after a consumer explicitly re-enables the rule. The Project References fixture exercises file scope and package boundaries. [Differential tests](../../test/parity.mjs) · [Project References tests](../../test/references.mjs)

Run `pnpm run check:presets` after a dependency update. To review a change, run `pnpm run sync:presets` and inspect the ESLint base, formatter disables, generated catalog, factory settings, and development columns in the matrix. The generator also checks whether either gap now has a native owner. The 0.4.0 columns remain a historical comparison. [Base snapshot](../../test/snapshots/eslint-base.json) · [Factory snapshot](../../test/snapshots/factory.json) · [Rule matrix](../research/2026-12-01-preset-comparison/matrix.html)
