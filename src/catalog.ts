import type { DummyRuleMap } from "oxlint";

export type Preset = "recommended" | "syntax";

export interface RuleValues {
  "eslint/no-debugger": NonNullable<DummyRuleMap["no-debugger"]>;
  "typescript/no-floating-promises": NonNullable<DummyRuleMap["typescript/no-floating-promises"]>;
}

export type RuleId = keyof RuleValues;
export type LocalRules = Partial<RuleValues>;

type Catalog = {
  [Id in RuleId]: {
    engine: "syntax" | "typed";
    value: RuleValues[Id];
  };
};

// The qualified ID identifies the owning domain. Both rules apply at the root.
export const catalog = {
  "eslint/no-debugger": { engine: "syntax", value: "error" },
  "typescript/no-floating-promises": {
    engine: "typed",
    value: ["error", { ignoreVoid: true }],
  },
} satisfies Catalog;
