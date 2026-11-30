# Packed presets in a TypeScript reference workspace

On November 30, 2026, we installed the private `oxlint-config-setup-v2@0.0.1` tarball in a fresh two-package workspace for each test run. The root solution references `contracts` and `app`. The app imports the real workspace package by name and declares a project reference to it. Its package export directs a type consumer to `dist/index.d.ts`. Strict, composite, NodeNext projects include ESM, CommonJS, and TSX source files. The baseline explicitly disables source redirects to exercise emitted declarations. [Workspace fixture](../../test/references), [TypeScript project references](https://www.typescriptlang.org/docs/handbook/project-references.html).

The tested tarball is `artifacts/oxlint-config-setup-v2-0.0.1.tgz`. Its SHA-256 is `c66535dcfee9a3a03052fc5fab58f84dde2bee7de48f4d9a624f6bc87fb3d212`.

## Tested versions

Host for all runs was macOS 27.0 arm64. The Rust backend was `tsrs@7.1.0-beta.tsrs6`. Its version command reported TypeScript 7.1.0-beta at Microsoft revision `3e9236361fa9`. pnpm 11.25.0 built the package. The cells name the package manager used to install the tarball and tools in the consumer. These results cover the listed versions and platform. Release engine ranges and additional platforms remain open.

| Node.js | Oxlint 1.95.0 | Oxlint 1.96.0 |
| --- | --- | --- |
| 24.11.0 | npm 11.19.1 passed | npm 11.19.1 passed |
| 24.22.3 | pnpm 11.25.0 passed | npm 11.19.1 passed |
| 26.13.1 | npm 11.19.1 passed | npm 11.19.1 passed |

## What the tests distinguish

| Preset | Syntax rules | Typed rules | Findings in rejected workspace sources | Findings in repaired sources |
| --- | ---: | ---: | ---: | ---: |
| `essential` | 3 | 2 | 5 | 0 |
| `recommended` | 5 | 6 | 11 | 0 |
| `strict` | 6 | 9 | 15 | 0 |
| `syntax` | 5 | 0 | 5 | 0 |

Each preset runs twice on the same sources, first through the ESM factory and then through JSON `extends`. The harness checks every rule ID, file, source line, and severity. It compares effective configs, including options, and checks each packed JSON against a second build. The counts apply to the test cases with one deliberate defect per rule. [Rule choices](../decisions/0007-core-rule-tiers.md), [expectations](../../test/references.mjs).

**Project references.** With source redirects disabled and declaration outputs missing, a consumer-only `tsrs -p packages/app --noEmit` fails. On the unchanged `orders.mts`, Oxlint catches the breakpoint and duplicate enum value, but misses the two findings that need the imported types. Enabling the default source redirect restores both typed findings even before a build. With redirects disabled again, `tsrs -b` emits the producer declarations, and the same four findings appear. [Compiler option](https://www.typescriptlang.org/tsconfig/disableSourceOfProjectReferenceRedirect.html), [fixture](../../test/references/packages/app/src/orders.mts).

**Stale declarations.** The fixture changes the producer’s `notify` export from a function returning `Promise<void>` to one returning `number`. With redirects disabled, the old declaration still produces `no-floating-promises` on the unchanged caller. After an incremental `tsrs -b`, the declaration names the new function and exactly that diagnostic disappears. Projects using emitted declarations should build their solution before interpreting a clean lint result.

**Other entry points.** Root discovery honors nested configs and an ignored file. Explicit `-c` selects the root config for the nested file. A loose TS file outside the two projects still reports its breakpoint and its dropped `Promise.resolve()`. The Oxlint language server publishes both native and typed findings when an LSP client opens `orders.mts`. A separate consumer installs Oxlint without `tsrs` or a tsconfig. Syntax lint succeeds there. Selecting recommended in that consumer exits 1 with a backend setup diagnostic. Install the pinned `tsrs` dependency in the consumer to run typed presets. [Packed harness](../../test/packed.mjs), [editor smoke test](../../test/editor.mjs).

**Framework scopes.** The four bare presets keep framework rules off. Explicit React plus Vitest scopes report list keys, image alt text, and a focused test on the same JSX file. Reversing overlapping Jest and Vitest scope order changes the runner named on the single focused-test finding. The CommonJS check rewrites `exports =` to `module.exports =` with `--fix`. Repaired files pass in the same run. [Scope ownership](../decisions/0008-domain-scopes.md).

## Local timing sample

Node 24.22.3, the same Rust backend, and six source files across the two packages. Each measurement starts a fresh CLI process. After the solution build and editor smoke, we timed the first process for each entry, then five more launches and took their median. Lint uses `--threads 1` for Oxlint and the backend defaults. Peak memory is the median of the five maximum resident set sizes reported by macOS `/usr/bin/time -l`. File-system caches remain warm. These numbers characterize this fixture and host.

| Oxlint | Command or entry | First process, ms | Repeat median, ms | Median peak RSS, MiB |
| --- | --- | ---: | ---: | ---: |
| 1.95.0 | `--version` | 53 | 50 | 48 |
| 1.95.0 | Recommended factory | 159 | 160 | 80 |
| 1.95.0 | Recommended JSON | 133 | 137 | 56 |
| 1.96.0 | `--version` | 51 | 49 | 47 |
| 1.96.0 | Recommended factory | 148 | 155 | 79 |
| 1.96.0 | Recommended JSON | 122 | 123 | 56 |

## Reproduce

From the repository root, use a listed Node version and run the following. Replace the consumer package manager or the Oxlint version to reproduce another cell. On macOS, prefix a test command with `MEASURE_REFERENCES=1` to capture a new timing sample. The harness asserts the diagnostic count on each measured lint run. [Measurement script](../../test/benchmark.mjs).

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm test npm 1.96.0
```
