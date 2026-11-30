import type { OxlintConfig, OxlintOverride, RuleCategories } from "oxlint";
import { catalog, type LocalRules, type Preset } from "./catalog.js";
import { ruleEditor, type RuleEditor } from "./rule-editor.js";

export type { Preset, RuleId } from "./catalog.js";
export type { RuleEditor } from "./rule-editor.js";

export interface ConfigOptions {
  preset?: Preset;
  scopes?: ReadonlyArray<{ id: string; files: readonly string[] }>;
  customize?: (targets: { root: RuleEditor; scope(id: string): RuleEditor }) => void;
  overrides?: readonly OxlintOverride[];
}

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
    if (!["preset", "scopes", "customize", "overrides"].includes(key)) {
      throw new Error(`Unknown config option: ${key}`);
    }
  }
  const { preset = "recommended", scopes = [], customize, overrides = [] } = options;
  if (preset !== "recommended" && preset !== "syntax") throw new Error(`Unknown preset: ${preset}`);
  if (!Array.isArray(overrides)) throw new TypeError("overrides must be an array");

  const rules: LocalRules = Object.fromEntries(
    Object.entries(catalog)
      .filter(([, rule]) => preset === "recommended" || rule.engine === "syntax")
      .map(([id, rule]) => [id, structuredClone(rule.value)]),
  );

  const editors = new Map<string, RuleEditor>();
  const scopedOverrides = scopes.map(({ id, files }) => {
    if (typeof id !== "string" || !id.trim() || editors.has(id)) {
      throw new Error(`Expected a unique, nonempty scope ID, received: ${id}`);
    }
    if (!Array.isArray(files) || !files.length || files.some(file => typeof file !== "string" || !file.trim())) {
      throw new Error(`Scope ${id} needs at least one nonempty file pattern`);
    }
    const local: LocalRules = {};
    editors.set(id, ruleEditor(id, local, preset));
    return { files: [...files], rules: local };
  });

  if (customize) {
    const result = customize({
      root: ruleEditor("root", rules, preset),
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
    options: { typeAware: preset === "recommended", typeCheck: false },
    rules,
  };
  if (scopedOverrides.length || overrides.length) {
    config.overrides = [...scopedOverrides, ...structuredClone(overrides)];
  }
  return config;
}
