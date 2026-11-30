import essential from "../.generated/essential.json";
import recommended from "../.generated/recommended.json";
import strict from "../.generated/strict.json";
import syntax from "../.generated/syntax.json";

export const presets = {
  essential: { config: essential, description: "Start with breakpoints, duplicate keys and enum values, and two checks for async mistakes." },
  recommended: { config: recommended, description: "Catch misused async callbacks, unsafe assignments, and unchecked uses of any in everyday TypeScript." },
  strict: { config: strict, description: "Also flag deprecated APIs, non-null assertions, misused spreads, and untyped rejection handlers." },
  syntax: { config: syntax, description: "Run five project-defined syntax checks with Oxlint alone." },
};
export type Preset = keyof typeof presets;

export function activeRules(name: Preset): string[] {
  const { config } = presets[name];
  const rules = { ...config.rules, ...("overrides" in config ? config.overrides[0]?.rules : {}) };
  return Object.entries(rules).filter(([, setting]) => setting !== "off").map(([id]) => id);
}
