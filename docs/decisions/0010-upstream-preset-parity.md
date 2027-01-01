# 0010 — Mirror the two type-checked typescript-eslint presets

- **Status** Superseded for the two typed presets by [ADR 0012](0012-composed-typed-presets.md). This record describes the 0.3.0 and 0.4.0 policy.
- **Owner** Project maintainer
- **Replaces** The curated recommended and strict tiers in [ADR 0007](0007-core-rule-tiers.md)
- **Revisit when** Either linter, its compiler, or the upstream reference changes, or a consumer reports a diagnostic mismatch.

## Decision

Use the published flat configs in `@typescript-eslint/eslint-plugin@8.74.0` as the source of truth. Our default `recommended` follows `recommended-type-checked`. Our `strict` follows `strict-type-checked`. In particular, strict inherits upstream changes to `ban-ts-comment`, `restrict-plus-operands`, and `restrict-template-expressions` and sets `return-await` to `error-handling-correctness-only`. Essential and syntax keep their existing five-rule policies. AI and framework rules require explicit opt-in. [Upstream preset guide](https://typescript-eslint.io/users/configs/), [pinned recommended](https://github.com/typescript-eslint/typescript-eslint/blob/v8.74.0/packages/eslint-plugin/src/configs/flat/recommended-type-checked.ts), [pinned strict](https://github.com/typescript-eslint/typescript-eslint/blob/v8.74.0/packages/eslint-plugin/src/configs/flat/strict-type-checked.ts).

| Local preset | Enabled in the final rule block | Additional rules on TS, TSX, MTS, and CTS | Total on TypeScript |
| --- | ---: | ---: | ---: |
| recommended | 43 | 4 | 47 |
| strict | 71 | 4 | 75 |

The four file-specific core rules are `no-var`, `prefer-const`, `prefer-rest-params`, and `prefer-spread`. Preserve the reference file globs and represent supported core disables explicitly. Three disabled core IDs have no native entry on the pin (`no-dupe-args`, `no-new-symbol`, and `no-return-await`). All Oxlint categories start disabled. Consumers can add their own root policy and later matching overrides. [Generator](../../scripts/sync-upstream.mjs), [generated settings](../../src/upstream.generated.ts).

## Native rule ownership

Three TypeScript extensions use an Oxlint core ID in recommended. Strict adds a fourth. Each has a behavioral probe in the parity fixture.

| Upstream extension | Oxlint owner | Probe |
| --- | --- | --- |
| no-array-constructor | eslint/no-array-constructor | Empty array construction |
| no-unused-expressions | eslint/no-unused-expressions | Standalone type assertion |
| no-unused-vars | eslint/no-unused-vars | Unused underscored parameter and value used only in a type query |
| no-useless-constructor | eslint/no-useless-constructor | Redundant forwarding constructor and a valid TS parameter property |

For unused variables, configure `args: "after-used"`, `caughtErrors: "all"`, `vars: "all"`, and `reportVarsOnlyUsedAsTypes: true`. Providing an options object also removes Oxlint’s implicit underscore exemptions. Keeping all native defaults would miss real upstream findings. Nursery status is an accepted cost for enabled upstream rules. Pinning the reference prevents an upstream release from silently changing the public policy. [Native unused-variable options](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-unused-vars.html), [reference rule](https://typescript-eslint.io/rules/no-unused-vars/).

## Evidence and limits

The release gate reads both upstream flat configs and inspects Oxlint’s resolved roots and override blocks. It compares all enabled IDs, severities, and options after translating the native owners. ESLint 10.15.0 uses the plugin’s supported TypeScript 6.0.3 compiler for the reference run. Oxlint uses the Rust TS7 backend. ESLint and its plugin are development dependencies. [Differential test](../../test/parity.mjs).

On eight files the engines agreed on all 17 recommended and 23 strict findings by file, line, normalized rule ID, and severity. The fixtures cover all four TS extensions, a JavaScript control, a clean repair, strict option changes, and all four inherited file-specific checks. The independent project-reference workspace produced 5 essential, 9 recommended, 14 strict, and 5 syntax findings through both package entries. The eight-file AI trial retained two baseline errors and added five opt-in warnings. [Parity fixtures](../../test/parity), [project-reference test](../../test/references.mjs), [AI trial](0009-ai-overlay-trial.md).

Parity covers preset configuration. The diagnostic comparison samples real programs. Compiler inference, messages, suggestions, source spans, and autofixes can differ between implementations. Add reported counterexamples to the fixture and record any remaining difference here.

## Follow-up

On December 1, 2026, we tested the ESLint recommended base in ES modules, CommonJS, and TypeScript. [ADR 0012](0012-composed-typed-presets.md) records the adopted configuration order, the formatter policy, and the two rule-ID gaps.

## Release decision

Continue the existing `oxlint-config-setup` npm package and MIT license. The predecessor repository released 0.2.0. The maintainer chose 0.3.0 for the new factory and presets. Keep the package at its published baseline until the first release PR. The old tags live in the predecessor repository. Seeding its 0.2.0 in the new manifest produced a comparison link to a missing local tag in a dry run. Start the new repository’s manifest empty and configure Release Please’s one-time `initial-version` as 0.3.0. After the first release, its manifest and Conventional Commits determine subsequent versions, with minor bumps for breaking changes before 1.0. Release Please owns the package version, changelog, component tag, and GitHub release. The publish job uses npm Trusted Publishing to upload the exact archive that passed the gate on the released commit. [Previous release](https://github.com/sebastian-software/oxlint-config-setup-v1/releases/tag/oxlint-config-setup-v0.2.0), [release configuration](../../release-please-config.json), [workflow](../../.github/workflows/publish.yml).

On November 30, 2026, the maintainer closed the predecessor’s release PR for 0.3.0. This repository owns the planned 0.3.0 release. [Predecessor release PR #87](https://github.com/sebastian-software/oxlint-config-setup-v1/pull/87).

The organization exposes `RELEASE_PLEASE_TOKEN` to the new repository. The fine-grained token needs write access to contents, issues, and pull requests in this repository. The npm trusted publisher must authorize this repository and the `publish.yml` workflow. Both credentials are exercised when their respective jobs run. [Previous maintainer guide](https://github.com/sebastian-software/oxlint-config-setup-v1/blob/main/docs/release-automation.md), [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

During the earlier 2.0.0-rc.1 packaging experiment, the pinned gate passed on Ubuntu x64 with Node 24.22.3 and on macOS arm64. Each runner installed the same archive with both package managers. The macOS archive has SHA-256 `c0c12b34c7c018d26a73e95b9a3c049ddb1679730ebe70e1030e463fe8499960`. Changing only its gzip OS byte from 19 (macOS) to 3 (Unix) reproduces the Linux archive’s SHA-256, `85e2e7d23bdacbb48101bb7f2429fcd9f878719dca3f49cb4f3f752cf5c03275`. The two builds therefore contain identical package contents. [Passing release gate](https://github.com/sebastian-software/oxlint-config-setup/actions/runs/46511780928).
