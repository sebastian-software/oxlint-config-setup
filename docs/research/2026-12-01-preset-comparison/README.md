# Lint presets and React coverage

December 1, 2026. The interactive matrix compares 54 preset configurations for nine example files. Search by rule name or description, choose presets, and turn on “Differences only” to find settings worth investigating. Expand a severity to inspect its options. The HTML file works offline, and the CSV export includes all rows matching the current filters. [Open the rule matrix](./matrix.html) · [Download all component settings as CSV](./component.csv)

The table starts in alphabetical order by rule name. Choose “Plugin, then rule” to browse one plugin at a time. An ESLint rule and its TypeScript extension share a row. For example, search for `no-throw-literal` or `@typescript-eslint/only-throw-error`. The **TS** badge next to `error` means that the preset runs the TypeScript implementation. Expand the cell to see the ESLint base set to `off` and the extension set to `error`. In XO, switching the sample from the TSX component to the JavaScript module shows the base rule taking over.

The two **next** columns follow the current factory. Compare them with the standalone ESLint recommended column on a JavaScript module and then on a TypeScript file. For example, `eslint/no-dupe-keys` changes to `off` only on TypeScript. The formatter policy turns off `eslint/no-unexpected-multiline` in both. The `setup/no-octal` row represents the bundled implementation of ESLint’s `no-octal`. The release gate checks these columns and the component CSV. Refresh them with `pnpm run sync:presets`. [Composed preset decision](../../decisions/0012-composed-typed-presets.md)

The React scope in `oxlint-config-setup@0.4.0` checks list keys and image alt text. Conditional Hooks, stale effect dependencies, and mutations of React state all pass that scope. Both predecessors caught the first two. Cloudflare and both Ultracite backends caught all three. This research supports extending the optional React scope while preserving the typescript-eslint contract for the two typed presets. [Current rule catalog](../../../src/catalog.ts) · [Preset parity decision](../../decisions/0010-upstream-preset-parity.md)

## What the two predecessors included

The matrix records the published 0.4.0 behavior. The subsequent [React Hooks decision](../../decisions/0011-react-hooks.md) explains the expanded scope and the tested option differences.

| Area | eslint-config-setup 0.6.1 | oxlint-config-setup v1 | oxlint-config-setup 0.4.0 |
| --- | --- | --- | --- |
| Starting policy | Prebuilt ESLint flat configs. Type-aware TypeScript, JS correctness, imports and resolution, unused imports, browser compatibility, complexity, RegExp, security, SonarJS, Unicorn, de Morgan, JSDoc, and Perfectionist. | Three type-aware levels. Essential enabled correctness, recommended added suspicious and performance, strict also enabled pedantic, style, and restriction. The package materialized these rules into JSON. A separate export covered syntax only. | Five rules each in syntax and essential. Recommended and strict follow typescript-eslint 8.74.0 with 47 and 75 enabled settings respectively on the component. |
| React | Optional modern React, DOM, Web API cleanup and React 19 rules, Meta Hooks and Compiler, JSX accessibility, Fast Refresh, and unnecessary-effect checks. AI also added four React Perf rules. | Native React and JSX accessibility behind a flag. The published package had a separate experimental Compiler export with the historical single-rule implementation. | A file scope adds `react/jsx-key` and `jsx-a11y/alt-text`. |
| Node and tests | Node flag, browser compatibility when Node was off, and file-specific policies for Vitest, Testing Library, Playwright, Storybook, declarations, scripts and config files. | Optional Node. Named Vitest and Jest scopes, plus scripts, config files and declarations. The JS loader attached Playwright to specs, Storybook to stories and Testing Library to tests. The React flag selected Testing Library's React preset in place of its DOM preset. | A Node scope checks reassignment of exports. Jest and Vitest scopes catch focused tests. Consumers supply the globs. |
| Docs, package files and formatting | JSON/JSONC, package metadata, Markdown/MDX code blocks, CSpell for identifiers and comments, and conflict suppression for Prettier. | The repository's companion template supplied Biome, markdownlint-cli2, CSpell, Ajv, publint and sort-package-json. These ran as separate commands. | The package supplies Oxlint configs for source code. |
| AI and customization | AI adjusted rules, options, complexity limits and exceptions. The loader exposed rule-editing helpers, spellcheck settings, and a switch to send overlapping rules to a companion Oxlint config. | The three levels and the React, Node and AI flags produced 24 combinations. Separate root and scoped loaders, file exceptions, rule-severity and option helpers, static JSON exports. | A factory, ordered file scopes, rule editors, static JSON presets and an optional AI overlay. The overlay warns about abusive disable comments and, in typed presets, unsafe assertions. |

The old Oxlint columns use the **published 0.2.0 loader** with Oxlint 1.77.0. The final repository revision went further. It moved to Oxlint 1.78.0 and added a SonarJS integration with 13 syntax-only rules and six AI additions. That distinction matters when reconstructing what a consumer actually received. [ESLint configuration assembly](https://github.com/sebastian-software/eslint-config-setup/blob/af681d09a908bf1861cc5609abf1df23994516b4/packages/eslint-config/src/build/compose.ts) · [Published Oxlint loader](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/f935b9a22d39a0224fa8d275663ef169a760513d/src/index.ts) · [Final SonarJS integration](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/ea579baad14b2ee73bd358f6824384f4969ea13e/src/sonarjs.ts) · [Companion template](https://github.com/sebastian-software/oxlint-config-setup-v1/tree/ea579baad14b2ee73bd358f6824384f4969ea13e/templates/companion-quality)

## React on ESLint and Oxlint

The ESLint predecessor recorded the switch in ADR-0019. Its replacement for `eslint-plugin-react` was **ESLint React** (`@eslint-react/eslint-plugin`, with `eslint-plugin-react-x` as its core package), a ground-up rewrite. The original plugin's latest published version was 7.37.5 from April 3, 2025, and its ESLint peer range ended at 9. The replacement last published 5.30.7 on November 28, 2026. The predecessor mapped selected replacement rules back to legacy `react/*` names so a hybrid ESLint/Oxlint setup could deduplicate them. That adapter explains why a `react/*` diagnostic alone does not identify its implementation. [Original plugin release](https://github.com/jsx-eslint/eslint-plugin-react/releases/tag/v7.37.5) · [ESLint React packages](https://github.com/Rel1cx/eslint-react#public-packages) · [Migration ADR](https://github.com/sebastian-software/eslint-config-setup/blob/af681d09a908bf1861cc5609abf1df23994516b4/docs/app/routes/adr/0019-eslint-react-migration.md) · [Adapter ADR](https://github.com/sebastian-software/eslint-config-setup/blob/af681d09a908bf1861cc5609abf1df23994516b4/docs/app/routes/adr/0020-react-compat-plugin.md)

Meta's `eslint-plugin-react-hooks` 7.1.1 owns Rules of Hooks, dependency arrays, and Compiler diagnostics on ESLint. The diagnostics work even in an application that does not enable the compiler transform. On August 18, 2026, Oxc announced 22 Compiler-powered lint rules using its integration of the Rust port. Oxlint also supplies classic React, core Hooks and Refresh checks in its native React plugin. Accessibility and React Perf are separate plugins. The Oxc mapping explicitly leaves out Meta's `config` and `gating` checks. [React's plugin reference](https://react.dev/reference/eslint-plugin-react-hooks) · [Oxc Compiler announcement and rule mapping](https://oxc.rs/blog/2026-08-18-react-compiler-support) · [Native plugin inventory](https://oxc.rs/docs/guide/usage/linter/plugins.html)

## Cloudflare and Ultracite

| Preset | Policy and dependencies | Distinction that shows up in the matrix |
| --- | --- | --- |
| @nkzw/oxlint-config 4.1.0 | Cloudflare imports this package’s default export. It supplies the shared React, JSX accessibility, and quality rules. | On the sample component, the base already checks floating promises. It leaves unsafe assignments unconfigured. |
| Cloudflare 0.2.0 | One typed config built on `@nkzw/oxlint-config@4.1.0`. It inherits React, JSX accessibility and JS plugins. Cloudflare adds type-only imports, safer assertions, promise checks and exhaustive switches. | `no-unsafe-assignment` is an error in application TSX and off in TS tests and plain JS. `no-unsafe-call` stays an error in TS tests. Its switch rule lets a default clause cover the remaining members of a union. |
| Ultracite 8.3.2 on Oxlint | Core and React are native. React adds React Compiler and JSX accessibility rules and turns off all four React Perf rules about inline props. The optional `js-plugins` layer adds React Doctor, SonarJS and GitHub rules. The separate `anti-slop` export supplies a bundled JS plugin. | Native React enables both `react/hooks` and `react/rules-of-hooks`. Plain React has no React Doctor settings. Core configures type-aware rule severities, whose execution requires typed linting. |
| Ultracite 8.3.2 on ESLint | Core, type-aware and React are separate exports. React uses the classic `eslint-plugin-react`, Meta Hooks, JSX accessibility, and React Doctor. The preset explicitly disables several classic rules that use removed ESLint 10 APIs. | React Doctor is active as soon as the React preset is selected. Adding `type-aware` also turns on TypeScript, SonarJS and Unicorn checks that require a project graph. |

For a direct comparison, select only **@nkzw/oxlint-config 4.1.0** and **Cloudflare 0.2.0**, then turn on **Differences only**. On `src/widget.tsx`, 22 rule settings differ. For example, Cloudflare sets `typescript/no-unsafe-assignment` to `error` on the component and explicitly turns it `off` on `src/widget.test.tsx`. The base leaves this rule unconfigured on both files. [Cloudflare’s dependency pin](https://github.com/cloudflare/oxlint-config/blob/4dd1bb82e63eac925f31917f22d09a8650b26bd5/package.json) · [Published base preset](https://www.npmjs.com/package/@nkzw/oxlint-config/v/4.1.0)

Two identically named Ultracite add-ons illustrate the backend difference. On the sample story, the ESLint Storybook preset enables 16 Storybook rules. The Oxlint Storybook export is empty. On the sample spec, the ESLint Playwright preset enables 64 Playwright rules. Its Oxlint counterpart only relaxes the core empty-pattern check for fixture parameters. The old Oxlint JS loader actually ran both plugins. [Oxlint Storybook export](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/oxlint/storybook/index.mjs) · [Oxlint Playwright export](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/oxlint/playwright/index.mjs)

The comparison uses the following published configurations. [Cloudflare config with its inherited policy](https://github.com/cloudflare/oxlint-config/blob/4dd1bb82e63eac925f31917f22d09a8650b26bd5/index.js) · [Ultracite native React](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/oxlint/react/index.mjs) · [Ultracite JS plugins](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/oxlint/js-plugins/index.mjs) · [Ultracite ESLint React](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/eslint/react/eslint.config.mjs) · [Ultracite type-aware ESLint](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/eslint/type-aware/eslint.config.mjs)

## XO

The XO column shows the defaults a user gets from XO 5.0.1 in a fresh TypeScript project. We resolved each file through the same API as the CLI’s `--print-config` command, with eslint-config-xo 3.0.2 and ESLint 10.16.0. For example, XO configures `eslint/complexity` as a warning with a threshold of 20 on the component. It also checks package manifests and Markdown files. The matrix gives XO’s manifest rules the prefix `eslint-package-json/` because the predecessor uses a different plugin with some of the same rule names. [XO 5.0.1](https://github.com/xojs/xo/tree/v5.0.1) · [XO’s ESLint configuration](https://github.com/xojs/eslint-config-xo/tree/v3.0.2)

To verify the XO column, install the reference packages in a temporary directory, then run the comparison from this repository. The script creates an isolated project, resolves all nine files, and checks every setting against the HTML snapshot.

```sh
reference_dir=$(mktemp -d)
npm install --prefix "$reference_dir" --ignore-scripts xo@5.0.1 eslint-config-xo@3.0.2 eslint@10.16.0
node docs/research/2026-12-01-preset-comparison/verify-xo.mjs "$reference_dir"
```

## Selected settings on a production TSX component

A dash means no setting for this file. `off` means an explicit disable. These columns include the React opt-in for each configurable project. Ultracite ESLint also includes the type-aware layer. The full matrix preserves available rule options.

| Rule | Current recommended + React | Old Oxlint recommended + React | Old ESLint + React | Cloudflare | Ultracite Oxlint | Ultracite ESLint |
| --- | --- | --- | --- | --- | --- | --- |
| `react/jsx-key` | error | error | error | error | error | error |
| `jsx-a11y/alt-text` | error | error | error | error | error | error |
| `react/rules-of-hooks` | — | error | error | error | error | error |
| `react/exhaustive-deps` | — | error | warn | error | error | error |
| `react/immutability` | — | — | error | error | error | error |
| `react/refs` | — | — | error | error | error | error |
| `react/hooks` | — | — | — | — | error | error |
| `react/no-leaked-event-listener` | — | — | warn | — | — | — |
| `react/only-export-components` | — | — | warn | — | off | — |
| `react-doctor/no-derived-state-effect` | — | — | — | — | — | error |
| `typescript/no-unsafe-type-assertion` | — | error | error | error | error | error |

## Diagnostic probe

Each linter ran against the same TSX file in an isolated Node 24.22.3 project. The table records the three targeted defects. Each configuration could also report unrelated style, accessibility or TypeScript issues.

```tsx
import { useEffect, useState } from "react";

export function Widget({ active, value }: { active: boolean; value: string }) {
  if (active) useState(0);
  useEffect(() => { document.title = value; }, []);
  return <img alt={value} />;
}

export function Counter() {
  const [state] = useState({ count: 0 });
  state.count += 1;
  return <span>{state.count}</span>;
}
```

| Defect | Current recommended + React | Old Oxlint + React | Old ESLint + React | Cloudflare | Ultracite Oxlint + React | Ultracite ESLint + React |
| --- | --- | --- | --- | --- | --- | --- |
| Conditional `useState` | — | error | error | error | error, two Hooks rules | error, two Hooks rules |
| Missing `value` in the dependency array | — | error | warn | error | error | error |
| Mutating the object returned by `useState` | — | — | error | error | error | error |

Both Ultracite configs diagnosed the same conditional call with `rules-of-hooks` and the Compiler's `hooks` check. Oxlint reported these as `react-hooks(rules-of-hooks)` and `react(hooks)`. This provides a concrete reason to select one owner. A first expansion of the current React scope could enable `react/rules-of-hooks` as an error, `react/exhaustive-deps` as a warning consistent with Meta's preset, and evaluate `react/immutability` against valid and invalid examples. Apply the scope to plain `.ts` and `.js` hook modules as well as JSX. This is a proposal for a subsequent decision. [Oxlint Hooks rule](https://oxc.rs/docs/guide/usage/linter/rules/react/hooks) · [React Hooks preset](https://react.dev/reference/eslint-plugin-react-hooks)

## Reading and reproducing the matrix

- **Scope.** The 54 columns cover the two development presets, their ESLint base, XO defaults, the published 0.4.0 presets and domain examples, published predecessors, both upstream typescript-eslint reference presets, four standalone React plugin presets, Cloudflare and its upstream base, and Ultracite's core, React, typed, Vitest, Jest, Playwright, Storybook and selected AI or JS layers. Ultracite also exports Angular, Astro, Cypress, Drizzle, GDP, NestJS, Next.js, Qwik, React Native, Remix, Solid, Svelte, TanStack and Vue configurations for both engines. Its Oxlint package additionally exports Landmines and shadcn. Frameworks outside the TypeScript/React comparison are inventoried here. [Ultracite config directory](https://github.com/haydenbleasel/ultracite/tree/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config)
- **Files.** The component CSV contains 2,591 identifiers with a setting on `src/widget.tsx`. Across all nine paths the survey captured 2,976 distinct configured IDs, of which 2,540 are enabled in at least one sampled configuration and file. Pairing 25 TypeScript extensions with their base rules gives 2,951 comparison rows before filtering. The paths include a React unit test, Playwright spec, story, plain TS hook module, JS module, declaration file, package manifest, and Markdown document. The document view describes the host file. A processor can lint embedded code as a separate virtual file.
- **ESLint resolution.** For each path, call `ESLint.calculateConfigForFile()` with the package's flat config, file-based config discovery disabled and ESLint 10.15.0. Use the published `getEslintConfig()` from 0.6.1 with the labeled flags. Ultracite `React` layers `react` on `core`. Its `typed+React` column also loads `type-aware` before `react`. Vitest adds its file rules, including the typed Vitest export in the typed column. For the standalone classic React, Meta Hooks, and modern ESLint React presets, scope the flat config to JS, JSX, TS and TSX files. The modern plugin exposes its own rule IDs, such as `@eslint-react/no-missing-key`. The TypeScript reference is `@typescript-eslint/eslint-plugin@8.74.0`. The snapshot uses installed plugin metadata, including `eslint-plugin-react-doctor@0.9.23`.
- **Oxlint resolution.** Start with the published root or factory output, including inherited rules, then apply matching overrides in order. When a preset relies on default categories, obtain their rules with `oxlint --print-config` for the selected plugins. The modern comparison uses Oxlint 1.96.0. The 0.2.0 presets already materialize their categories, and the historical diagnostic probe used their pinned Oxlint 1.77.0 and oxlint-tsgolint 7.0.2001. For 0.4.0 the example React scope matches `**/*.{js,jsx,ts,tsx}`, the Node scope matches `**/*.{js,ts,tsx}`, and the test scopes match `**/*.test.{ts,tsx}`. The old composed loader uses its own default globs.
- **Rule identity and options.** The matrix groups bare ESLint core IDs under `eslint/`, TypeScript under `typescript/`, Import X under `import/`, Node under `node/`, and matching Meta Hooks/Compiler IDs and Fast Refresh's export check under `react/`. The interactive view pairs rules using the pinned typescript-eslint plugin’s `meta.docs.extendsBaseRule` declaration. It shows each enabled implementation and its severity. In our typed presets, four extensions can run under a shared Oxlint core ID, including `eslint/no-unused-vars`. The cell details show the ID Oxlint runs. The filtered CSV identifies the active implementation for paired rules. The component CSV keeps the individual source IDs for auditing. [Extension rules](https://typescript-eslint.io/rules/#extension-rules) · [Upstream translation](../../../scripts/sync-upstream.mjs) · [Behavioral parity test](../../../test/parity.mjs)
- **Runtime.** The matrix records configured severity. In particular, Ultracite's Oxlint core sets type-aware rule levels while its core export leaves the backend switch to the consumer. Use `--type-aware` and the matching backend to execute those rules. The three-defect probe above provides independent runtime evidence for the React rows it exercises. [Ultracite Oxlint core](https://github.com/haydenbleasel/ultracite/blob/c90eb9794b55e03ed3c37b17748bbf5abb203fdf/packages/cli/config/oxlint/core/index.mjs)

Descriptions use the rule documentation from the surveyed ESLint plugins and Oxlint 1.96.0, with short explanations for selected examples and historical rules. “Differences only” compares the active implementation, severity, and reported options for the selected file. ESLint sometimes expands defaults that Oxlint leaves implicit. When neither implementation runs, the view distinguishes an explicit disable from an absent setting. [Oxlint rule sources](https://github.com/oxc-project/oxc/tree/oxlint_v1.96.0/crates/oxc_linter/src/rules)
