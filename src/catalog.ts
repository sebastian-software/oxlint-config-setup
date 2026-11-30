import type { DummyRuleMap } from "oxlint";
import { compatibilityRules, recommendedRules, strictChanges, typedRules } from "./upstream.generated.js";

export type Preset = "essential" | "recommended" | "strict" | "syntax";
export type Domain = "react" | "node" | "vitest" | "jest";

const syntaxRules = {
  "eslint/no-debugger": "error",
  "eslint/no-dupe-keys": "error",
  "typescript/no-duplicate-enum-values": "error",
  "typescript/ban-ts-comment": "error",
  "typescript/no-explicit-any": "error",
} as const;

const essentialRules = {
  "eslint/no-debugger": "error",
  "eslint/no-dupe-keys": "error",
  "typescript/no-duplicate-enum-values": "error",
  "typescript/await-thenable": "error",
  "typescript/no-floating-promises": ["error", { ignoreVoid: true }],
} satisfies LocalRules;

const domains = {
  "react/jsx-key": "react",
  "jsx-a11y/alt-text": "react",
  "node/no-exports-assign": "node",
  "vitest/no-focused-tests": "vitest",
  "jest/no-focused-tests": "jest",
} as const satisfies Record<string, Domain>;

const aiCatalog = {
  "typescript/no-unsafe-type-assertion": "warn",
  "unicorn/no-abusive-eslint-disable": "warn",
} as const;

export const catalog = { ...recommendedRules, ...strictChanges, ...syntaxRules, ...compatibilityRules, ...domains, ...aiCatalog };
export type RuleId = keyof typeof catalog;
type RuleSetting<Id extends string> = NonNullable<DummyRuleMap[Id extends `eslint/${infer Name}` ? Name : Id]>;
export type RuleValues = { [Id in RuleId]: RuleSetting<Id> };
export type LocalRules = Partial<RuleValues>;

export function domainFor(id: RuleId): Domain | undefined {
  return Object.hasOwn(domains, id) ? domains[id as keyof typeof domains] : undefined;
}

export function needsTypes(id: RuleId) {
  return typedRules.has(id) || id === "typescript/no-unsafe-type-assertion";
}

export function rulesFor(preset: Preset, domain?: Domain): LocalRules {
  if (domain) return Object.fromEntries(Object.entries(domains).filter(([, owner]) => domain === owner).map(([id]) => [id, "error"]));
  const presets = { essential: essentialRules, syntax: syntaxRules, recommended: recommendedRules, strict: { ...recommendedRules, ...strictChanges } };
  return structuredClone(presets[preset]);
}

export function aiRulesFor(preset: Preset, enabled: boolean): LocalRules {
  return Object.fromEntries(Object.entries(aiCatalog)
    .filter(([id]) => preset !== "syntax" || !needsTypes(id as RuleId))
    .map(([id, value]) => [id, enabled ? value : "off"]));
}
