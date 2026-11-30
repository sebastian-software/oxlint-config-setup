# Changelog

## 2.0.0-rc.1 · release candidate

- `recommended` and `strict` follow typescript-eslint 8.74.0’s type-checked presets. They enable 47 and 75 rules respectively on TypeScript files. Strict also picks up the upstream option changes.
- The ESM factory and the four JSON presets ship together. Essential and syntax each enable five project-defined rules. The two AI warnings and the React, Node, Vitest, and Jest scopes are opt-in.
- The package uses the name `oxlint-config-setup` and the MIT license. Typed presets need Oxlint 1.95.0 or 1.96.0 and `tsrs@7.1.0-beta.tsrs6`. Syntax needs only Oxlint. The declared Node lines are 24 from 24.11 and 26.

### Qualify a candidate

From a clean checkout, run `pnpm install --frozen-lockfile` and `pnpm run release:check`. The command verifies the catalog against the pinned upstream package, inspects the archive, installs the same bytes with pnpm and npm, runs the fixture suites, and prints the SHA-256 of the tested tarball. Install that tarball locally to try the candidate. [Setup](README.md), [rule selection, observed findings, and limits](docs/decisions/0010-upstream-preset-parity.md).

The macOS arm64 candidate passed with Node 24.11.0 and 24.22.3 using pnpm and Oxlint 1.95.0. It also passed with Node 24.22.3 and 26.13.1 using npm and Oxlint 1.96.0. All four runs used the same archive with SHA-256 `c0c12b34c7c018d26a73e95b9a3c049ddb1679730ebe70e1030e463fe8499960`.

Publication is pending. [Release candidate runs](https://github.com/sebastian-software/oxlint-config-setup/actions/workflows/release-check.yml).
