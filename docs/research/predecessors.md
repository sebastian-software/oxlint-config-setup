# What the previous packages teach us

Reviewed November 30, 2026. The v1 shorthand refers to the previous Oxlint design. Its README identifies the package as pre-1.0. This review used the two repository revisions linked below. Historical measurements belong to their original versions and machines.

The [December 1 preset comparison](./2026-12-01-preset-comparison/README.md) expands the inventory with file-specific rule settings, Cloudflare and Ultracite presets, and a React diagnostic probe.

| Consumer behavior | Evidence in the previous design | Direction for v2 |
| --- | --- | --- |
| Start from a complete config | The ESLint package hid generated filenames behind a loader. The Oxlint package generated 24 configurable artifacts from three levels and three boolean flags. | Keep one convenient call and named presets. Generate a few common configurations from the public factory. Compose other selections on demand. |
| Change one rule | Oxlint v1 severity edits retain options. Its option helper recursively merges objects by tuple position and replaces arrays. Untargeted edits visit explicit occurrences at the root and across overrides. | Preserve precise edits. Make the target visible so a test-only exception can be reviewed where it applies. |
| Lint TS-heavy repositories | Every standard Oxlint v1 level enables type-aware linting. A separate syntax configuration handles source without a project graph. v1 recorded a reference-project test and clean package tests. | Keep syntax-only lint and qualify `tsrs` for typed lint. Reuse scenarios as specifications. |
| Use JSON or TypeScript | v1 exports public JSON subpaths. Its TS loaders also attach SonarJS, Storybook, Playwright, or Testing Library depending on the entry point. Copying an export name across paths can yield different diagnostics. | Give each advertised preset one behavioral contract across the two entry points. Optional integrations have a separate admission decision. |
| Apply code-generation guardrails | The ESLint package distributes AI changes across plugins, including test relaxations. Oxlint v1 narrows the overlay to extra guardrails and stronger options for active rules. | Keep an opt-in delta. Evaluate representative repairs and legitimate exceptions before promoting any candidate. |
| Compose mixed repositories | v1 offers separate root and composed loaders with named scopes and user overrides. Jest and Vitest can match the same files. | Give one factory an ordered scope list. Require a deliberate selection of the test runner for each test scope. |

The initial migration exercise should pair three consumers with their current commands: a TypeScript package, a frontend with tests, and a mixed workspace with a package reference. Record a before/after diagnostic set by rule ID and file. Include a scoped helper edit, an AI opt-in, and a loader-only plugin. A removed diagnostic needs an explanation even when it came from a transitive plugin.

Source revisions and evidence:

- Oxlint `ea579baad14b2ee73bd358f6824384f4969ea13e`. [Loader and integrations](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/ea579baad14b2ee73bd358f6824384f4969ea13e/src/index.ts), [permutation generator](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/ea579baad14b2ee73bd358f6824384f4969ea13e/src/options.ts), [option merge decision](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/ea579baad14b2ee73bd358f6824384f4969ea13e/docs/rfcs/0005-merge-rule-option-updates.md), [compatibility evidence](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/ea579baad14b2ee73bd358f6824384f4969ea13e/docs/compatibility.md).
- ESLint `28349c84fa9e8ea944f4d6f2ea1a304336d5ec58`. [Public loader decision](https://github.com/sebastian-software/eslint-config-setup/blob/28349c84fa9e8ea944f4d6f2ea1a304336d5ec58/docs/app/routes/adr/0021-public-loader-api.md), [AI configuration](https://github.com/sebastian-software/eslint-config-setup/blob/28349c84fa9e8ea944f4d6f2ea1a304336d5ec58/packages/eslint-config/src/configs/ai.ts).
