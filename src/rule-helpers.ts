import type { AllowWarnDeny, DummyRule, OxlintConfig, OxlintOverride } from "oxlint";
import { catalog, domainFor, needsTypes, type RuleId, type RuleValues } from "./catalog.js";

export type RuleTarget = { scope: string; files?: never } | { files: readonly string[]; scope?: never };
type ArgumentsOf<T> = T extends [AllowWarnDeny, ...infer Args] ? readonly [...Args] : never;
type RuleArgs<Id extends RuleId> = ArgumentsOf<RuleValues[Id]>;

const fileScopes = {
  tests: ["**/*.test.{ts,tsx}", "**/__tests__/**/*.{ts,tsx}"],
  e2e: ["**/*.spec.ts"],
  stories: ["**/*.stories.{ts,tsx}"],
  scripts: ["**/scripts/**/*.{ts,mts,js,mjs}"],
  declarations: ["**/*.d.ts"],
  configs: ["**/*.config.{ts,mts,cts,js,mjs,cjs}", "**/{vite,vitest,next,tailwind,postcss}.config.*"],
} satisfies Record<string, string[]>;

// Scope IDs belong to the editing API. Oxlint receives only its native config fields.
const scopeIds = new WeakMap<OxlintOverride, string>();
const fileBlocks = new WeakSet<OxlintOverride>();
export function nameScope(block: OxlintOverride, id: string) {
  scopeIds.set(block, id);
}

function scopedBlock(config: OxlintConfig, target: RuleTarget): OxlintOverride {
  if ("scope" in target) {
    if (typeof target.scope !== "string" || "files" in target) throw new Error("Expected a scope name or file patterns");
    const existing = config.overrides?.find(block => scopeIds.get(block) === target.scope);
    if (existing) return existing;
    if (!Object.hasOwn(fileScopes, target.scope)) throw new Error(`Unknown scope: ${target.scope}`);
    const block = { files: [...fileScopes[target.scope as keyof typeof fileScopes]] };
    nameScope(block, target.scope);
    return block;
  }
  const { files } = target;
  if (!Array.isArray(files) || !files.length || files.some(file => typeof file !== "string" || !file.trim())) {
    throw new Error("Expected at least one nonempty file pattern");
  }
  // Reuse only helper-created file blocks. Native overrides may have extra match conditions.
  const existing = config.overrides?.find(block => fileBlocks.has(block) && block.files.length === files.length
    && files.every((file, index) => file === block.files[index]));
  if (existing) return existing;
  const block = { files: [...files] };
  fileBlocks.add(block);
  return block;
}

type Block = OxlintConfig | OxlintOverride;
const compatibilityPlugin = "oxlint-config-setup/compat";
export function enableCompatibilityPlugin(config: OxlintConfig) {
  const plugins = config.jsPlugins ??= [];
  if (!plugins.some(plugin => (typeof plugin === "string" ? plugin : plugin.specifier) === compatibilityPlugin)) {
    plugins.push(compatibilityPlugin);
  }
}
function ruleKey(block: Block, id: RuleId) {
  const bare = id.replace(/^eslint\//, "");
  return block.rules && !Object.hasOwn(block.rules, id) && Object.hasOwn(block.rules, bare) ? bare : id;
}

function knownRule(id: RuleId) {
  if (!Object.hasOwn(catalog, id)) throw new Error(`Unknown catalog rule: ${id}`);
}

function change(config: OxlintConfig, id: RuleId, target: RuleTarget | undefined,
  update: (current: DummyRule | undefined) => DummyRule, add = false) {
  knownRule(id);
  const scope = target === undefined ? undefined : scopedBlock(config, target);
  const blocks = scope || add ? [scope ?? config] : [config, ...(config.overrides ?? [])];
  // Validate every affected block before mutating any of them.
  const edits = [];
  for (const block of blocks) {
    const key = ruleKey(block, id);
    const local = block.rules?.[key];
    if (local === undefined && !scope && !add) continue;
    const value = update(local ?? config.rules?.[ruleKey(config, id)]);
    const severity = Array.isArray(value) ? value[0] : value;
    if (severity !== "off" && severity !== "allow" && severity !== 0) {
      if (needsTypes(id) && !config.options?.typeAware) throw new Error(`Rule ${id} requires a type-aware preset`);
      const owner = domainFor(id);
      const plugin = id.split("/")[0];
      if (owner && !(block.plugins ?? config.plugins)?.some(name => name === plugin)) {
        throw new Error(`Rule ${id} requires a ${owner} scope`);
      }
    }
    edits.push({ block, key, value });
  }
  for (const { block, key, value } of edits) (block.rules ??= {})[key] = value;
  if (id === "setup/no-octal" && edits.length) enableCompatibilityPlugin(config);
  if (scope && !config.overrides?.includes(scope)) (config.overrides ??= []).push(scope);
}

/** Change severity across configured occurrences, keeping each occurrence's options. */
export function setRuleSeverity(config: OxlintConfig, id: RuleId, severity: AllowWarnDeny, target?: RuleTarget): void {
  change(config, id, target, current => {
    if (current === undefined) throw new Error(`Rule ${id} has no setting to edit; use addRule`);
    return Array.isArray(current) ? [severity, ...structuredClone(current.slice(1))] : severity;
  });
}

/** Replace the rule's option arguments while keeping its severity. */
export function configureRule<Id extends RuleId>(config: OxlintConfig, id: Id, options: RuleArgs<NoInfer<Id>>, target?: RuleTarget): void {
  if (!Array.isArray(options)) throw new TypeError("Rule options must be an array");
  change(config, id, target, current => {
    if (current === undefined) throw new Error(`Rule ${id} has no setting to edit; use addRule`);
    return [Array.isArray(current) ? current[0] : current, ...structuredClone(options)];
  });
}

/** Disable all configured occurrences, or add an exception to one scope. */
export function disableRule(config: OxlintConfig, id: RuleId, target?: RuleTarget): void {
  change(config, id, target, () => "off");
}

/** Write a complete rule at the root or in the selected scope. */
export function addRule<Id extends RuleId>(config: OxlintConfig, id: Id, severity: AllowWarnDeny, target?: RuleTarget): void;
export function addRule<Id extends RuleId>(config: OxlintConfig, id: Id, severity: AllowWarnDeny, options: RuleArgs<NoInfer<Id>> | undefined, target?: RuleTarget): void;
export function addRule(config: OxlintConfig, id: RuleId, severity: AllowWarnDeny, options?: readonly unknown[] | RuleTarget, target?: RuleTarget): void {
  if (options === undefined || "scope" in options || "files" in options) {
    change(config, id, options ?? target, () => severity, true);
  } else {
    if (!Array.isArray(options)) throw new TypeError("Expected rule options or a rule target");
    change(config, id, target, () => [severity, ...structuredClone(options)], true);
  }
}

/** Isolate one rule for debugging. Keep its existing settings in every block. */
export function disableAllRulesBut(config: OxlintConfig, keep: RuleId): void {
  knownRule(keep);
  for (const block of [config, ...(config.overrides ?? [])]) {
    const rules = block.rules ?? {};
    for (const key of Object.keys(rules)) {
      if (key !== keep && `eslint/${key}` !== keep) rules[key] = "off";
    }
  }
}
