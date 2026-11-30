import type { DummyRule, DummyRuleMap } from "oxlint";

const levels = { essential: 0, recommended: 1, strict: 2 } as const;
export type Preset = keyof typeof levels | "syntax";
export type Domain = "react" | "node" | "vitest" | "jest";

interface Entry {
  minimum: keyof typeof levels;
  engine: "syntax" | "typed";
  domain?: Domain;
  value: DummyRule;
}

const presetCatalog = {
  "eslint/no-debugger": { minimum: "essential", engine: "syntax", value: "error" },
  "eslint/no-dupe-keys": { minimum: "essential", engine: "syntax", value: "error" },
  "typescript/no-duplicate-enum-values": { minimum: "essential", engine: "syntax", value: "error" },
  "typescript/await-thenable": { minimum: "essential", engine: "typed", value: "error" },
  "typescript/no-floating-promises": {
    minimum: "essential", engine: "typed",
    value: ["error", { ignoreVoid: true }] satisfies RuleSetting<"typescript/no-floating-promises">,
  },

  "typescript/ban-ts-comment": { minimum: "recommended", engine: "syntax", value: "error" },
  "typescript/no-explicit-any": { minimum: "recommended", engine: "syntax", value: "error" },
  "typescript/no-array-delete": { minimum: "recommended", engine: "typed", value: "error" },
  "typescript/no-misused-promises": { minimum: "recommended", engine: "typed", value: "error" },
  "typescript/no-unsafe-assignment": { minimum: "recommended", engine: "typed", value: "error" },
  "typescript/only-throw-error": { minimum: "recommended", engine: "typed", value: "error" },

  "typescript/no-non-null-assertion": { minimum: "strict", engine: "syntax", value: "error" },
  "typescript/no-deprecated": { minimum: "strict", engine: "typed", value: "error" },
  "typescript/no-misused-spread": { minimum: "strict", engine: "typed", value: "error" },
  "typescript/use-unknown-in-catch-callback-variable": { minimum: "strict", engine: "typed", value: "error" },

  "react/jsx-key": { minimum: "essential", domain: "react", engine: "syntax", value: "error" },
  "jsx-a11y/alt-text": { minimum: "essential", domain: "react", engine: "syntax", value: "error" },
  "node/no-exports-assign": { minimum: "essential", domain: "node", engine: "syntax", value: "error" },
  "vitest/no-focused-tests": { minimum: "essential", domain: "vitest", engine: "syntax", value: "error" },
  "jest/no-focused-tests": { minimum: "essential", domain: "jest", engine: "syntax", value: "error" },
} satisfies Record<string, Entry>;

const aiCatalog = {
  "typescript/no-unsafe-type-assertion": { engine: "typed", value: "warn" },
  "unicorn/no-abusive-eslint-disable": { engine: "syntax", value: "warn" },
} satisfies Record<string, Pick<Entry, "engine" | "value">>;

export const catalog = { ...presetCatalog, ...aiCatalog };

export type RuleId = keyof typeof catalog;
type RuleSetting<Id extends string> = NonNullable<DummyRuleMap[Id extends `eslint/${infer Name}` ? Name : Id]>;
export type RuleValues = { [Id in RuleId]: RuleSetting<Id> };
export type LocalRules = Partial<RuleValues>;

export function rulesFor(preset: Preset, domain?: Domain): LocalRules {
  const ceiling = levels[preset === "syntax" ? "recommended" : preset];
  return Object.fromEntries(Object.entries<Entry>(presetCatalog)
    .filter(([, rule]) => rule.domain === domain && levels[rule.minimum] <= ceiling
      && (preset !== "syntax" || rule.engine === "syntax"))
    .map(([id, rule]) => [id, structuredClone(rule.value)]));
}

export function aiRulesFor(preset: Preset, enabled: boolean): LocalRules {
  return Object.fromEntries(Object.entries(aiCatalog)
    .filter(([, rule]) => preset !== "syntax" || rule.engine === "syntax")
    .map(([id, rule]) => [id, enabled ? rule.value : "off"]));
}
