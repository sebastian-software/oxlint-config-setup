import type { AllowWarnDeny } from "oxlint";
import { catalog, type LocalRules, type Preset, type RuleId, type RuleValues } from "./catalog.js";

type FloatingPromises = "typescript/no-floating-promises";
type PromiseOptions = Extract<RuleValues[FloatingPromises], [AllowWarnDeny, unknown]>[1];

export interface RuleEditor {
  set<Id extends RuleId>(id: Id, value: RuleValues[Id]): void;
  severity(id: RuleId, value: AllowWarnDeny): void;
  patchOptions(id: FloatingPromises, changes: PromiseOptions): void;
}

export function ruleEditor(target: string, rules: LocalRules, preset: Preset): RuleEditor {
  function checkId(id: RuleId) {
    if (!Object.hasOwn(catalog, id)) throw new Error(`Unknown catalog rule: ${id}`);
    if (preset === "syntax" && catalog[id].engine === "typed") {
      throw new Error(`Rule ${id} requires the recommended preset`);
    }
  }

  function localValue<Id extends RuleId>(id: Id) {
    checkId(id);
    const value = rules[id];
    if (value === undefined) throw new Error(`Rule ${id} is not set in ${target}`);
    return value;
  }

  return {
    set(id, value) {
      checkId(id);
      rules[id] = structuredClone(value);
    },
    severity(id, value) {
      const current = localValue(id);
      if (Array.isArray(current)) current[0] = value;
      else rules[id] = value;
    },
    patchOptions(id, changes) {
      if (id !== "typescript/no-floating-promises") throw new Error(`Rule ${id} has no editable options`);
      const current = localValue(id);
      const [severity, options] = Array.isArray(current) ? current : [current];
      rules[id] = [severity, { ...options, ...structuredClone(changes) }];
    },
  };
}
