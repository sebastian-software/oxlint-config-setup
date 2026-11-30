# Oxlint Config Setup v2

A greenfield design for teams that want a ready-to-use TypeScript lint policy and a small API for project-specific exceptions. A team should be able to start with a preset, see why a diagnostic exists, and change one rule in one part of a repository.

**Project phase:** research and design as of November 30, 2026. The code in this repository is a runnable upstream compatibility probe. The factory and package exports described below are planned deliverables. The eventual npm name is open.

| Start here | What you will find |
| --- | --- |
| [Implementation roadmap](ROADMAP.md) | The first shippable slice, dependencies, and acceptance criteria |
| [Architecture decisions](docs/decisions/README.md) | Accepted design boundaries, proposals awaiting evidence, and review triggers |
| [Predecessor review](docs/research/predecessors.md) | Which behaviors users can rely on today and what a migration must address |
| [Oxlint and TypeScript field notes](docs/research/2026-11-30-oxlint.md) | Exact versions, observed diagnostics, config precedence, and a replay command |
| [Agent-oriented lint policy](docs/research/2026-11-30-agent-policy.md) | Rule candidates, counterexamples, and an evaluation protocol |

## Intended consumer experience

The default design uses the recommended type-aware preset with Oxlint and `tsrs`, the Rust port of the TypeScript compiler. [Backend decision](docs/decisions/0006-rust-type-aware-execution.md).

A named syntax-only preset serves projects without a TypeScript program. The build will use the same factory for the ready-made presets that a team can call from its own `oxlint.config.mts`. This sketch uses a placeholder package name.

```ts
import { createConfig } from "<v2-package>";

export default createConfig({
  level: "recommended",
  ai: true,
  scopes: [{ id: "unit", use: "vitest", files: ["**/*.test.ts"] }],
  customize({ root, scope }) {
    root.severity("typescript/no-floating-promises", "warn");
    scope("unit").set("vitest/no-focused-tests", "error");
  },
});
```

The root setting changes promise handling throughout the baseline. The test setting applies only where the `unit` scope matches. Both are explicit team decisions. The customization contract and its precedence examples are in [ADR 0003](docs/decisions/0003-customization.md).

## Replay the research

From the repository root, with Node.js 24 and pnpm 11 on your path, run the command below. It creates two temporary consumers and prints their location. One installs Oxlint alone. The other adds `tsrs` and exercises typed lint, project-wide type checking, and config overrides.

```sh
sh docs/research/probe/replay.sh
```

All project documentation, diagnostics written by this project, and public API examples use US English.
