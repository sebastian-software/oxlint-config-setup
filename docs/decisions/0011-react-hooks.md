# 0011 — Use Meta’s recommended Hooks rules in the React scope

- **Status** Accepted
- **Owner** Project maintainer
- **Last reviewed** 2026-12-01
- **Revisit when** Meta changes its recommended preset, Oxlint changes an option or adds a missing rule, or a program produces different findings in the two linters.

## What changes for a React project

A hook is a function such as `useState` or `useEffect` that lets a component use React features. Calling a hook conditionally can cause React to associate a later hook with the wrong state. Forgetting a value in an effect's dependency list can leave the user looking at old data. Consumers opt in by selecting `use: "react"` for their React files. All four base presets can use this scope. The scope also keeps its list-key and image-description checks. Version 0.4.0 shipped those two checks. [Setup and repair example](../../site/app/routes/guide/setup.mdx#check-react-components-and-hooks)

## How we choose the rules

We read the published `configs.flat.recommended.rules` object from Meta’s `eslint-plugin-react-hooks@7.1.1`. Its 16 entries specify severity alone. Fourteen have a native implementation on both supported Oxlint versions, 1.95.0 and 1.96.0. We keep Meta's individual severities. Choosing Oxlint's entire correctness category would omit the conditional-hook rule and would give every rule in the category the same severity. [Meta’s published package](https://github.com/facebook/react/releases/tag/eslint-plugin-react-hooks%407.1.1) · [Oxc’s mapping](https://oxc.rs/blog/2026-08-18-react-compiler-support)

| Setting in the React scope | Native rules |
| --- | --- |
| Error | `rules-of-hooks`, `error-boundaries`, `globals`, `immutability`, `preserve-manual-memoization`, `purity`, `refs`, `set-state-in-effect`, `set-state-in-render`, `static-components`, `use-memo` |
| Warning | `exhaustive-deps`, `incompatible-library`, `unsupported-syntax` |
| No native rule | `config` checks the compiler configuration. Oxlint uses fixed compiler settings. `gating` checks how a project enables the compiler selectively. Oxlint does not expose that setting. |

The native rule IDs start with `react/`. The standalone Meta plugin uses `react-hooks/`. Meta is an exact development dependency in this repository. We check its rules into the generated catalog at update time. Building and installing the published config uses that catalog. App developers do not need to install or run ESLint for these checks.

## Which options work

A rule setting has two parts. The severity controls whether the linter reports a warning or an error. An optional parameter changes what the rule checks. Matching rule names and severities tell us which checks are enabled. Two implementations can still accept different parameters or interpret the same pattern differently.

| Rule | What Meta 7.1.1 accepts | What Oxlint 1.95.0 and 1.96.0 accept |
| --- | --- | --- |
| `exhaustive-deps` | `additionalHooks` (pattern string), `enableDangerousAutofixThisMayCauseInfiniteLoops` (boolean), `experimental_autoDependenciesHooks` (list of strings), `requireExplicitEffectDeps` (boolean) | `additionalHooks` (pattern string). Both linters check built-in effects by default. A named custom effect needs explicit configuration. |
| `rules-of-hooks` | The published rule schema declares `additionalHooks`. The implementation reads the shared `settings["react-hooks"].additionalEffectHooks` when recognizing additional effect hooks. | The native rule takes no options. The config has no matching shared Hooks setting. |
| The other 12 supported rules | The rule schemas accept an object that can carry React Compiler options. For example, `compilationMode: "annotation"` limited Meta's `immutability` check to annotated code in our probe. | Each native rule takes a severity only. Oxlint rejects a compiler-options object. |

For a custom effect wrapper, set `additionalHooks` on `react/exhaustive-deps`. Both engines matched `^(useProjectEffect|useTeamEffect)$`, warned when either wrapper missed a dependency, and accepted the repaired dependency list. A JavaScript lookahead such as `^use(?=ProjectEffect)` worked in ESLint and failed to parse in Oxlint. Oxlint ignored the ESLint-only shared setting in the same fixture. Copying that setting across would silently leave the custom effect unchecked. [Meta’s effect options](https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps) · [Native effect options](https://oxc.rs/docs/guide/usage/linter/rules/react/exhaustive-deps)

Meta defaults the two boolean switches above to false and its experimental hook list to empty. With default settings both engines accepted a `useEffect` call without a dependency array. Turning on `requireExplicitEffectDeps` made ESLint warn and made Oxlint reject the config. The preset therefore forwards the reviewed severities only. If Meta starts supplying an option in its recommended preset, generation stops until we compare its behavior. [Versioned Meta implementation](https://github.com/facebook/react/blob/eslint-plugin-react-hooks%407.1.1/packages/eslint-plugin-react-hooks/src/rules/ExhaustiveDeps.ts)

## Reviewing an update

A snapshot is a saved copy of the expected settings. It lets a reviewer see that an update changed, for example, one rule from a warning to an error. Renovate uses the organization's shared configuration to propose dependency updates. CI regenerates the catalog and snapshots with the PR’s locked dependencies and shows a diff. A changed snapshot fails the check until its diff is reviewed and included in the PR.

1. Run `pnpm install --frozen-lockfile` on the dependency PR and then `pnpm run sync:presets`.
2. Run `git diff -- src/upstream.generated.ts test/snapshots`. The generated catalog shows the settings we ship. The factory snapshot covers base presets, AI changes and example file scopes. The Hooks snapshot lists Meta's settings and option schemas alongside Oxlint's native options, including the two missing rules.
3. For an option change, try a failing example and its repair in both linters. A schema describes accepted inputs. Actual findings show how the linter treats them. Run `pnpm run release:check` to exercise the packed package in fresh consumers on both supported Oxlint versions. Commit the reviewed snapshot changes with the dependency update.

The packed test compares rule IDs, source lines and severities on a conditional hook, a stale effect and a direct state mutation. It also checks a valid component, a file outside the selected scope, custom effect names, and rejected options. These examples catch changes in behavior even when the option schemas stay the same. They cover the examples listed here. [Option snapshots](../../test/snapshots/react-hooks.json) · [Factory snapshots](../../test/snapshots/factory.json) · [Packed comparison](../../test/react.mjs)
