import type { OxlintConfig, OxlintOverride, RuleCategories } from "oxlint";
import { compatibilityFiles, compatibilityRules } from "./upstream.generated.js";
import { aiRulesFor, rulesFor, type Domain, type LocalRules, type Preset } from "./catalog.js";
import { ruleEditor, type RuleEditor } from "./rule-editor.js";
import { enableCompatibilityPlugin, nameScope } from "./rule-helpers.js";

export type { Domain, Preset, RuleId } from "./catalog.js";
export type { RuleEditor } from "./rule-editor.js";
export { addRule, configureRule, disableAllRulesBut, disableRule, setRuleSeverity, type RuleTarget } from "./rule-helpers.js";

export interface ConfigOptions {
  preset?: Preset;
  ai?: boolean;
  scopes?: ReadonlyArray<{ id: string; files: readonly string[]; use?: Domain; ai?: boolean }>;
  customize?: (targets: { root: RuleEditor; scope(id: string): RuleEditor }) => void;
  overrides?: readonly OxlintOverride[];
}

// Validate JavaScript callers without narrowing a typed readonly array to any[].
const isArray: (value: unknown) => boolean = Array.isArray;

const domainPlugins = {
  react: ["react", "jsx-a11y"],
  node: ["node"],
  vitest: ["vitest", "jest"],
  jest: ["jest", "vitest"],
} satisfies Record<Domain, NonNullable<OxlintOverride["plugins"]>>;

const categories = {
  correctness: "off",
  suspicious: "off",
  pedantic: "off",
  perf: "off",
  style: "off",
  restriction: "off",
  nursery: "off",
} satisfies Required<RuleCategories>;

/** Build a fresh Oxlint root config. Later matching overrides have precedence. */
export function createConfig(options: ConfigOptions = {}): OxlintConfig {
  for (const key of Object.keys(options)) {
    if (!["preset", "ai", "scopes", "customize", "overrides"].includes(key)) {
      throw new Error(`Unknown config option: ${key}`);
    }
  }
  const { preset = "recommended", ai = false, scopes = [], customize, overrides = [] } = options;
  if (!["essential", "recommended", "strict", "syntax"].includes(preset)) throw new Error(`Unknown preset: ${preset}`);
  if (!isArray(overrides)) throw new TypeError("overrides must be an array");
  if (typeof ai !== "boolean") throw new TypeError("ai must be a boolean");

  const rules = rulesFor(preset);
  const compatibility: LocalRules | undefined = preset === "recommended" || preset === "strict"
    ? { ...compatibilityRules } : undefined;
  if (ai) Object.assign(rules, aiRulesFor(preset, true));
  const editors = new Map<string, RuleEditor>();
  const scopedOverrides = scopes.map(({ id, files, use, ai: scopeAi }): OxlintOverride => {
    if (typeof id !== "string" || !id.trim() || editors.has(id)) {
      throw new Error(`Expected a unique, nonempty scope ID, received: ${id}`);
    }
    if (!isArray(files) || !files.length || files.some(file => typeof file !== "string" || !file.trim())) {
      throw new Error(`Scope ${id} needs at least one nonempty file pattern`);
    }
    if (use !== undefined && !Object.hasOwn(domainPlugins, use)) {
      throw new Error(`Unknown rule domain: ${use}`);
    }
    const local = use === undefined ? {} : rulesFor(preset, use);
    if (scopeAi !== undefined) {
      if (typeof scopeAi !== "boolean") throw new TypeError(`Scope ${id}: ai must be a boolean`);
      Object.assign(local, aiRulesFor(preset, scopeAi));
    }
    // Oxlint resolves a rule edit only when that plugin is available in this block.
    // The later test-runner scope owns focused tests on intersecting globs.
    if (use === "vitest") local["jest/no-focused-tests"] = "off";
    if (use === "jest") local["vitest/no-focused-tests"] = "off";
    editors.set(id, ruleEditor(id, local, preset, use));
    const override: OxlintOverride = { files: [...files], rules: local };
    if (use !== undefined) override.plugins = [...domainPlugins[use]];
    nameScope(override, id);
    return override;
  });

  if (customize) {
    const result = customize({
      root: ruleEditor("root", rules, preset, undefined, compatibility),
      scope(id) {
        const editor = editors.get(id);
        if (!editor) throw new Error(`Unknown scope: ${id}`);
        return editor;
      },
    });
    if (result !== undefined) throw new Error("customize must finish synchronously and return nothing");
  }

  const config: OxlintConfig = {
    // JSON extends merges the consumer's default plugins with this list.
    plugins: ["eslint", "unicorn", "typescript", "oxc"],
    categories: { ...categories },
    options: { typeAware: preset !== "syntax", typeCheck: false },
    rules,
  };
  if (compatibility) {
    scopedOverrides.unshift({ files: [...compatibilityFiles], rules: compatibility });
  }
  if (scopedOverrides.length || overrides.length) {
    config.overrides = [...scopedOverrides, ...structuredClone(overrides)];
  }
  if ([config, ...(config.overrides ?? [])].some(block => block.rules?.["setup/no-octal"] !== undefined)) {
    enableCompatibilityPlugin(config);
  }
  return config;
}
