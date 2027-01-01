import type { DummyRuleMap } from "oxlint";
import { compatibilityRules, reactHooksRules, recommendedRules, strictChanges, typedRules } from "./upstream.generated.js";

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

const domainRules = {
  react: { ...reactHooksRules, "react/jsx-key": "error", "jsx-a11y/alt-text": "error" },
  node: { "node/no-exports-assign": "error" },
  vitest: { "vitest/no-focused-tests": "error" },
  jest: { "jest/no-focused-tests": "error" },
} as const satisfies Record<Domain, Partial<DummyRuleMap>>;

const aiCatalog = {
  "typescript/no-unsafe-type-assertion": "warn",
  "unicorn/no-abusive-eslint-disable": "warn",
} as const;

export const catalog = { ...recommendedRules, ...strictChanges, ...syntaxRules, ...compatibilityRules,
  ...domainRules.react, ...domainRules.node, ...domainRules.vitest, ...domainRules.jest, ...aiCatalog };
export type RuleId = keyof typeof catalog;
type RuleSetting<Id extends string> = NonNullable<DummyRuleMap[Id extends "setup/no-octal" ? "no-debugger" : Id extends `eslint/${infer Name}` ? Name : Id]>;
export type RuleValues = { [Id in RuleId]: RuleSetting<Id> };
export type LocalRules = Partial<RuleValues>;

export function domainFor(id: RuleId): Domain | undefined {
  return (Object.keys(domainRules) as Domain[]).find(domain => Object.hasOwn(domainRules[domain], id));
}

export function needsTypes(id: RuleId) {
  return typedRules.has(id) || id === "typescript/no-unsafe-type-assertion";
}

export function rulesFor(preset: Preset, domain?: Domain): LocalRules {
  if (domain) return structuredClone(domainRules[domain]);
  const presets = { essential: essentialRules, syntax: syntaxRules, recommended: recommendedRules, strict: { ...recommendedRules, ...strictChanges } };
  return structuredClone(presets[preset]);
}

export function aiRulesFor(preset: Preset, enabled: boolean): LocalRules {
  return Object.fromEntries(Object.entries(aiCatalog)
    .filter(([id]) => preset !== "syntax" || !needsTypes(id as RuleId))
    .map(([id, value]) => [id, enabled ? value : "off"]));
}
