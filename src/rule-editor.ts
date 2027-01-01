import type { AllowWarnDeny } from "oxlint";
import { catalog, domainFor, needsTypes, type Domain, type LocalRules, type Preset, type RuleId, type RuleValues } from "./catalog.js";

type FloatingPromises = "typescript/no-floating-promises";
type PromiseOptions = Extract<RuleValues[FloatingPromises], [AllowWarnDeny, unknown]>[1];

export interface RuleEditor {
  set<Id extends RuleId>(id: Id, value: RuleValues[Id]): void;
  severity(id: RuleId, value: AllowWarnDeny): void;
  patchOptions(id: FloatingPromises, changes: PromiseOptions): void;
}

export function ruleEditor(target: string, rules: LocalRules, preset: Preset, domain?: Domain, compatibility?: LocalRules): RuleEditor {
  function checkId(id: RuleId) {
    if (!Object.hasOwn(catalog, id)) throw new Error(`Unknown catalog rule: ${id}`);
    const owner = domainFor(id);
    if (owner && owner !== domain) {
      throw new Error(`Rule ${id} requires a ${owner} scope`);
    }
    if (preset === "syntax" && needsTypes(id)) {
      throw new Error(`Rule ${id} requires a type-aware preset`);
    }
  }

  function localValue<Id extends RuleId>(id: Id) {
    checkId(id);
    const value = rules[id] ?? compatibility?.[id];
    if (value === undefined) throw new Error(`Rule ${id} is not set in ${target}`);
    return value;
  }

  return {
    set(id, value) {
      checkId(id);
      rules[id] = structuredClone(value);
      if (compatibility) delete compatibility[id];
    },
    severity(id, value) {
      const current = localValue(id);
      if (compatibility && rules[id] !== undefined) delete compatibility[id];
      if (Array.isArray(current)) current[0] = value;
      else Object.assign(rules[id] === undefined && compatibility ? compatibility : rules, { [id]: value });
    },
    patchOptions(id, changes) {
      if (id !== "typescript/no-floating-promises") throw new Error(`Rule ${id} has no editable options`);
      const current = localValue(id);
      const [severity, options] = Array.isArray(current) ? current : [current];
      rules[id] = [severity, { ...options, ...structuredClone(changes) }];
    },
  };
}
