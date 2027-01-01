# 0008 — Assign framework rules to named file scopes

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-12-01
- **Revisit when** Another domain shares a diagnostic with an existing one or Oxlint changes plugin resolution inside overrides.

## Decision and evidence

A named scope can select one domain with `use`. Consumers supply their own globs. The original rules below run on syntax and report errors. The expanded React scope also includes Meta’s recommended Hooks checks with their individual warning or error levels. [React rules and options](0011-react-hooks.md) File extensions and installed dependencies alone do not identify which test runner owns a file. Explicit selection also keeps accessibility and CommonJS checks off unrelated files.

| Domain | Native rule | Reason |
| --- | --- | --- |
| `react` | [`react/jsx-key`](https://oxc.rs/docs/guide/usage/linter/rules/react/jsx-key.html) | Missing list keys can cause React to associate state with the wrong item when a list changes. |
| `react` | [`jsx-a11y/alt-text`](https://oxc.rs/docs/guide/usage/linter/rules/jsx_a11y/alt-text.html) | An informative image needs a text alternative. The fixture repairs its image label independently of the React list key. |
| `node` | [`node/no-exports-assign`](https://oxc.rs/docs/guide/usage/linter/rules/node/no-exports-assign.html) | Reassigning the CommonJS `exports` variable leaves the exported object unchanged. Oxlint’s safe fix rewrites the assignment to `module.exports`. |
| `vitest` | [`vitest/no-focused-tests`](https://oxc.rs/docs/guide/usage/linter/rules/vitest/no-focused-tests.html) | A committed `it.only` skips the other Vitest cases. |
| `jest` | [`jest/no-focused-tests`](https://oxc.rs/docs/guide/usage/linter/rules/jest/no-focused-tests.html) | A committed `test.only` skips the other Jest cases. The Jest namespace identifies the runner responsible for the finding. |

Emit named scopes in caller order. React and a test runner can both contribute independent diagnostics to a JSX file. If Jest and Vitest match the same file, the later runner owns the focused-test diagnostic. Each runner override enables both native runner plugins locally and turns off its counterpart’s rule. Enabling only the selected plugin in each override produced duplicate reports on overlapping globs. Both declaration orders now have executable regression cases. A final raw override can still express a consumer-specific exception. [Factory](../../src/index.ts), [scope fixtures](../../test/references/scopes), [packed checks](../../test/references.mjs).

## Alternatives and consequences

A global test plugin or an ordering error could silently apply a runner’s policy to another package. Requiring all globs to be disjoint adds maintenance work to monorepos with shared test naming conventions. Prefer distinct patterns when they describe the workspace and define how intersections behave. The four generated JSON presets remain framework-neutral. The native built-ins cover the original five rules without an extra plugin dependency.

## History

- 2026-11-30 — Accepted after checking JSX plus Vitest diagnostics, both overlapping runner orders, clean repairs, and the CommonJS autofix in the packed reference workspace. [Test results](../research/2026-11-30-project-references.md).
