# Oxlint Config Setup

Run typescript-eslint’s type-checked presets with Oxlint and the Rust `tsrs` backend. Use the factory for file-specific exceptions or extend a generated JSON preset. [Setup guide](https://sebastian-software.github.io/oxlint-config-setup/).

| Preset | Active rules on TypeScript | Policy |
| --- | ---: | --- |
| `recommended` (default) | 47 | All 43 rules in typescript-eslint’s recommended-type-checked rule block plus its four TypeScript-file rules. |
| `strict` | 75 | All 71 rules in strict-type-checked plus the same four TypeScript-file rules. Includes upstream’s stricter options. |
| `essential` | 5 | A small project-defined policy for breakpoints, duplicate keys and enum values, and async mistakes. |
| `syntax` | 5 | A project-defined policy for breakpoints, duplicate keys and enum values, suppression comments, and explicit `any`. Runs with Oxlint alone. |

The reference is `@typescript-eslint/eslint-plugin@8.74.0`. The release gate checks rule membership, severity, options, file scope, and concrete findings against ESLint. [Preset parity and engine differences](docs/decisions/0010-upstream-preset-parity.md).

## Try the current checkout

From a clean checkout, build the package with pnpm 11. The gate installs the same tarball with npm and pnpm and prints its path and SHA-256.

```sh
pnpm install --frozen-lockfile
pnpm run release:check
```

Install the tarball in a consumer project using the path printed by the gate. Use `-w` as well when adding development dependencies at a pnpm workspace root. The syntax preset can omit `tsrs`.

```sh
pnpm add -D /path/to/tested-package.tgz oxlint@1.95.0 tsrs@7.1.0-beta.tsrs6
```

## Configure Oxlint

Create `oxlint.config.mts`. This example applies strict throughout the workspace, adds Vitest rules in test files, and allows explicit `any` in those tests. An unhandled promise still produces an error in the same file.

```ts
import { createConfig } from "oxlint-config-setup";

export default createConfig({
  preset: "strict",
  scopes: [{ id: "unit", use: "vitest", files: ["**/*.test.ts"] }],
  overrides: [
    { files: ["**/*.test.ts"], rules: { "typescript/no-explicit-any": "off" } },
  ],
});
```

Use `createConfig()` for recommended. For a JSON consumer, create `.oxlintrc.json` with a path relative to the config file. Substitute any of the four preset names for `recommended`.

```json
{
  "extends": ["./node_modules/oxlint-config-setup/dist/recommended.json"]
}
```

Run `pnpm exec oxlint` from the consumer root. If Oxlint reports “Failed to find type-aware linter,” install the pinned `tsrs` in the same project as Oxlint and rerun. Point your editor’s Oxc extension at that workspace. CI can run `pnpm exec oxlint --deny-warnings` to enforce overlay warnings. In a monorepo whose packages resolve each other through emitted declarations, build the root solution to validate every reference and refresh the public declarations. Then lint the sources. With source redirects disabled, missing or stale declarations can hide a type-aware finding.

```sh
pnpm exec tsrs -b
pnpm exec oxlint
```

## Edit an existing rule

Use the synchronous callback to edit root options or target a named scope. This example reports intentionally discarded promises as warnings and allows explicit `any` in test files.

```ts
import { createConfig } from "oxlint-config-setup";

export default createConfig({
  scopes: [{ id: "unit", files: ["**/*.test.ts"] }],
  customize({ root, scope }) {
    root.patchOptions("typescript/no-floating-promises", { ignoreVoid: false });
    root.severity("typescript/no-floating-promises", "warn");
    scope("unit").set("typescript/no-explicit-any", "off");
  },
});
```

Named scopes apply in declaration order. The factory appends raw overrides last. The optional domains are `react`, `node`, `vitest`, and `jest`. [Customization contract](docs/decisions/0003-customization.md), [framework rules and overlaps](docs/decisions/0008-domain-scopes.md).

## Enable the optional AI overlay

Use `createConfig({ ai: true })` to add two review warnings to recommended. One flags an assertion that narrows a type without compiler-visible evidence. The other flags a lint-disable comment that omits rule names. The syntax preset can run the directive check on its own. All four baseline presets leave the overlay off.

To try it only at an input boundary, select the files in a named scope.

```ts
import { createConfig } from "oxlint-config-setup";

export default createConfig({
  scopes: [{ id: "inputs", files: ["src/inputs/**/*.ts"], ai: true }],
});
```

Run `pnpm exec oxlint -f agent` for line-level repair guidance. A warning-only run exits 0. Add `--deny-warnings` to make it exit 1. In the eight-file comparison the overlay added five warnings, including one on a sound adapter whose validator returned `void`. The shipped `dist/ai-policy.md` lists the eligible rules per preset. [Results and counterexamples](docs/decisions/0009-ai-overlay-trial.md).

## Verification and design

Release Please uses Conventional Commits on `main` to open a PR with the next package version and generated changelog. Merging that PR creates the component tag and GitHub release. The publish job tests the released commit and publishes the verified tarball to npm using OIDC. This repository continues the package released as 0.2.0. Its first Release Please PR targets 0.3.0. [Release workflow](.github/workflows/publish.yml), [earlier releases](https://github.com/sebastian-software/oxlint-config-setup-v1/releases).

Regenerate the upstream catalog with `pnpm run sync:presets` after reviewing a dependency update. Run `pnpm run check:presets` to detect drift.

`pnpm test` exercises fresh pnpm consumers against the pinned Oxlint. Use `pnpm test npm 1.96.0` for the candidate version with npm. Both run the four presets as installed packages, compare the factory and JSON results, rebuild referenced declarations, and check the language server on an opened TypeScript file. [Compatibility matrix and reproduction](docs/research/2026-11-30-project-references.md).

- [Roadmap](ROADMAP.md) and [architecture decisions](docs/decisions/README.md)
- [Pinned toolchain and upstream observations](docs/research/2026-11-30-oxlint.md)
- [Predecessor review](docs/research/predecessors.md) and [agent-oriented policy research](docs/research/2026-11-30-agent-policy.md)

## Homepage

The Ardo site lives in `site/` and uses the four JSON presets generated by the package build. From the repository root, install both lockfiles and run the development server.

```sh
pnpm install --frozen-lockfile
pnpm --dir site install --frozen-lockfile
pnpm run site:dev
```

Use `pnpm run site:build` and `pnpm run site:preview` for the static output. The Homepage workflow builds pull requests and deploys `main` to GitHub Pages at `/oxlint-config-setup/`. Choose **GitHub Actions** as the repository’s Pages source.
