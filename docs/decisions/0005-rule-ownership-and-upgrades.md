# 0005 — Own the policy across upstream upgrades

- **Status** Accepted
- **Owner** Project maintainer
- **2026-11-30 amendment** ADR 0010 admits native nursery rules when the reference preset enables them. Its generated catalog and differential tests govern both upstream-aligned presets. The admission policy here still applies to project-defined rules and overlays. [Preset parity](0010-upstream-preset-parity.md).
- **Last reviewed** 2026-12-01
- **Revisit when** The first full inventory diff arrives, a domain requires a JS-only rule, or Oxc changes its stability guarantees.

## Context

The pinned CLI advertises 886 entries, including multiple plugin namespaces for some test rules. Membership, severity, options, engine availability, and file scope all affect what a consumer sees. Oxc explicitly allows some behavioral changes within a release line and treats typed lint, nursery rules, and JS plugins as stability exceptions. [CLI inventory and method](../research/2026-11-30-oxlint.md), [upstream versioning policy](https://oxc.rs/docs/guide/usage/linter/versioning).

## Decision

Give every selected diagnostic a catalog entry with its qualified rule ID, defect class, upstream source, engine, scope, minimum level or overlay, severity and options, fixture pair, and reason for selection. Record deliberately deferred duplicates next to their owner. Exclude nursery checks from the first stable presets. Choose built-in rules and the typed backend first. Add a JavaScript plugin only for a documented gap whose clean consumer, overlap, load time, and false-positive tests pass. Keep specialist integrations explicit.

For example, an unobserved Promise belongs to the typed baseline on TypeScript files. A focused Vitest test belongs to the Vitest file scope. A matching Jest rule on the same test would duplicate the finding. Use distinct runner patterns where possible. If two runner patterns match, the later named scope owns the finding. Exercise both orders to catch double reporting.

Track exact tool versions in the validation lockfile. On every proposed upstream bump, compare the pinned and candidate catalogs, per-file effective config, actual diagnostics and fixes, and cold/warm measurements on the same runner. Document changed behavior and the supported peer tuple before widening any range. The project's own policy is a versioned contract. Once stable, intentionally adding a default error, tightening a default option that rejects previously accepted code, or dropping a supported runtime requires a major release. An additional opt-in domain can ship in a minor release. Record behavior changes from upstream fixes in the compatibility notes.

## Alternatives and costs

Enabling whole upstream categories is concise and automatically collects new rules, but consumers cannot tell which additions have been reviewed. Carrying the entire ESLint plugin stack would improve nominal rule counts at the cost of duplicate ownership and extra loading. Curating rules adds review work proportional to the selected set. Cap the first milestone at a small auditable vertical slice.

## Verification and history

Milestones 2 and 4 compare one expected diagnostic per owned defect, assert the valid case stays clean, and exercise consumers installed from the tarball. The probe's correctness-category disable is an experiment control. The production catalog must verify all effective categories and plugin defaults. [Roadmap](../../ROADMAP.md).

- 2026-11-30 — Accepted explicit membership, fixture-backed ownership, and a policy upgrade contract.
- 2026-11-30 — Recorded [core membership and deferrals](0007-core-rule-tiers.md) and qualified [framework ownership](0008-domain-scopes.md). The shared focused-test fixture reports exactly once.

- 2026-12-01 — Dependency PRs regenerate and diff the factory settings and React Hooks option schemas. [How to review an update](0011-react-hooks.md#reviewing-an-update)
