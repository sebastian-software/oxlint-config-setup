# Oxlint Config Setup v2

Build an Oxlint config with a TypeScript factory or extend a generated JSON preset. This private prototype uses Oxlint’s native rules and the Rust `tsrs` backend. The three typed presets are cumulative. Moving up a level adds rules and preserves existing settings.

[Explore the presets and read the setup guide](https://sebastian-software.github.io/oxlint-config-setup/). The previous implementation, tags, and issues are in the [v1 repository](https://github.com/sebastian-software/oxlint-config-setup-v1).

| Preset | Root rules | Choose it for |
| --- | ---: | --- |
| `essential` | 5 | Breakpoints, duplicate keys and enum values, awaiting a non-thenable, and dropped promises. |
| `recommended` (default) | 11 | Everyday TypeScript. Adds checks for suppressions, explicit and propagated `any`, discarded async callbacks, array deletion, and thrown values. |
| `strict` | 15 | Teams ready to address non-null assertions, deprecated APIs, object spread on unsuitable types, and untyped rejection handlers. |
| `syntax` | 5 | The syntax-capable part of recommended, usable with Oxlint alone. |

The TypeScript rule choices follow selected rules from typescript-eslint 8.74.0. Each row in the decision record explains its tier and links the corresponding native rule. [Rule selection](docs/decisions/0007-core-rule-tiers.md).

## Install the prototype

With pnpm 11 and a tested Node version, run the following in this repository. The test creates `artifacts/oxlint-config-setup-v2-0.0.2.tgz` and installs it into fresh consumer projects.

```sh
pnpm install --frozen-lockfile
pnpm test
```

Install the tarball in a consumer project. Use `-w` as well when adding development dependencies at a pnpm workspace root. The syntax preset can omit `tsrs`.

```sh
pnpm add -D /path/to/oxlint-config-setup-v2-0.0.2.tgz oxlint@1.95.0 tsrs@7.1.0-beta.tsrs6
```

## Configure Oxlint

Create `oxlint.config.mts`. This example applies strict throughout the workspace, adds Vitest rules in test files, and allows a debugger only there. An unhandled promise still produces an error in the same file.

```ts
import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  preset: "strict",
  scopes: [{ id: "unit", use: "vitest", files: ["**/*.test.ts"] }],
  overrides: [
    { files: ["**/*.test.ts"], rules: { "eslint/no-debugger": "off" } },
  ],
});
```

Use `createConfig()` for recommended. For a JSON consumer, create `.oxlintrc.json` with a path relative to the config file. Substitute any of the four preset names for `recommended`.

```json
{
  "extends": ["./node_modules/oxlint-config-setup-v2/dist/recommended.json"]
}
```

Run `pnpm exec oxlint` from the consumer root. In a monorepo whose packages resolve each other through emitted declarations, build the root solution to validate every reference and refresh the public declarations. Then lint the sources. With source redirects disabled, missing or stale declarations can hide a type-aware finding.

```sh
pnpm exec tsrs -b
pnpm exec oxlint
```

## Edit an existing rule

Use the synchronous callback to edit root options or target a named scope. This example reports intentionally discarded promises as warnings and allows breakpoints only in test files.

```ts
import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  scopes: [{ id: "unit", files: ["**/*.test.ts"] }],
  customize({ root, scope }) {
    root.patchOptions("typescript/no-floating-promises", { ignoreVoid: false });
    root.severity("typescript/no-floating-promises", "warn");
    scope("unit").set("eslint/no-debugger", "off");
  },
});
```

Named scopes apply in declaration order. The factory appends raw overrides last. The optional domains are `react`, `node`, `vitest`, and `jest`. [Customization contract](docs/decisions/0003-customization.md), [framework rules and overlaps](docs/decisions/0008-domain-scopes.md).

## Enable the optional AI overlay

Use `createConfig({ ai: true })` to add two review warnings to recommended. One flags an assertion that narrows a type without compiler-visible evidence. The other flags a lint-disable comment that omits rule names. The syntax preset can run the directive check on its own. All four baseline presets leave the overlay off.

To try it only at an input boundary, select the files in a named scope.

```ts
import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  scopes: [{ id: "inputs", files: ["src/inputs/**/*.ts"], ai: true }],
});
```

Run `pnpm exec oxlint -f agent` for line-level repair guidance. A warning-only run exits 0. Add `--deny-warnings` to make it exit 1. In the eight-file comparison the overlay added five warnings, including one on a sound adapter whose validator returned `void`. The shipped `dist/ai-policy.md` lists the eligible rules per preset. [Results and counterexamples](docs/decisions/0009-ai-overlay-trial.md).

## Verification and design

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
