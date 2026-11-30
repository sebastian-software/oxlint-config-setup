import essential from "../.generated/essential.json";
import recommended from "../.generated/recommended.json";
import strict from "../.generated/strict.json";
import syntax from "../.generated/syntax.json";

export const presets = {
  essential: { config: essential, description: "Start with breakpoints, duplicate keys and enum values, and two checks for async mistakes." },
  recommended: { config: recommended, description: "Catch misused async callbacks, unsafe assignments, and unchecked uses of any in everyday TypeScript." },
  strict: { config: strict, description: "Also flag deprecated APIs, non-null assertions, misused spreads, and untyped rejection handlers." },
  syntax: { config: syntax, description: "Use the syntax rules from recommended in projects that run Oxlint without a TypeScript backend." },
};
export type Preset = keyof typeof presets;
