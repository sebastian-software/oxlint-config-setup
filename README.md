# Oxlint Config Setup v2

Build an Oxlint config with a TypeScript factory or extend a ready-made JSON preset. This private prototype implements Milestone 1. Its local package name is `oxlint-config-setup-v2`.

| Preset | Checks |
| --- | --- |
| `recommended` (default) | `eslint/no-debugger` and `typescript/no-floating-promises`, both errors. Oxlint runs the typed rule with `tsrs`. An explicit `void` marks a promise as intentionally ignored. |
| `syntax` | `eslint/no-debugger` as an error. Runs without `tsrs` or a TypeScript project. |

## Build and install the prototype

With Node.js 24 and pnpm 11, run these commands from this repository. The test packs the module, declarations, and presets into `artifacts/oxlint-config-setup-v2-0.0.0.tgz` and installs that file into fresh consumer projects.

```sh
pnpm install --frozen-lockfile
pnpm test
```

In a consumer project, replace the tarball path with its location on your machine. Install `tsrs` for the recommended preset. A syntax-only consumer can omit that dependency.

```sh
pnpm add -D /path/to/oxlint-config-setup-v2-0.0.0.tgz oxlint@1.95.0 tsrs@7.1.0-beta.tsrs6
```

## Configure Oxlint

Create `oxlint.config.mts`. This example allows a debugger in `*.test.ts` files. Production files still report it, and the promise rule applies in both places.

```ts
import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  overrides: [
    { files: ["**/*.test.ts"], rules: { "eslint/no-debugger": "off" } },
  ],
});
```

Use `createConfig()` for the unmodified recommended preset or `createConfig({ preset: "syntax" })` for the syntax preset. Run `pnpm exec oxlint` from the consumer root.

For a JSON-only project, create `.oxlintrc.json` with the following content. Oxlint resolves `extends` relative to the config file. Use `syntax.json` in the same directory for the syntax preset.

```json
{
  "extends": ["./node_modules/oxlint-config-setup-v2/dist/recommended.json"]
}
```

## Edit an existing rule

For a single file exception, an Oxlint override is sufficient. To edit existing options or select a reusable scope by name, use the factory's synchronous callback. This example makes an ignored promise a warning, including a promise discarded with `void`.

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

Named scopes apply in declaration order. The factory appends raw `overrides` last. [Customization contract](docs/decisions/0003-customization.md).

## Verification and design

`pnpm test` exercises the packed package with pnpm. `pnpm test npm` repeats the same checks with npm consumer installs. Both cover actual diagnostics, per-file precedence, factory and JSON equivalence, declaration checking with `tsrs`, and syntax-only use. Use `pnpm test npm 1.96.0` for the other tested Oxlint version. The original upstream experiment can be replayed independently with `sh docs/research/probe/replay.sh`.

- [Roadmap](ROADMAP.md) and [architecture decisions](docs/decisions/README.md)
- [Pinned toolchain and upstream observations](docs/research/2026-11-30-oxlint.md)
- [Predecessor review](docs/research/predecessors.md) and [agent-oriented policy research](docs/research/2026-11-30-agent-policy.md)
