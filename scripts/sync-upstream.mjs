import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import js from "@eslint/js";
import plugin from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-config-prettier/flat";
import { reactReference } from "./react-reference.mjs";
import { reviewSnapshot } from "./review-snapshot.mjs";
import { sharedExtensions as shared } from "./shared-extensions.mjs";

const native = JSON.parse(execFileSync(process.execPath, ["node_modules/oxlint/bin/oxlint", "--rules", "--format=json"]));
const engines = new Map(native.map(rule => [rule.scope + "/" + rule.value, rule.type_aware ? "typed" : "syntax"]));
const typed = new Set();
const coreRules = { ...js.configs.recommended.rules };
for (const id of ["no-dupe-args", "no-octal"]) {
  assert.equal(coreRules[id], "error", "Review the ESLint base exception " + id);
  assert.ok(!engines.has("eslint/" + id), "Review the new native implementation of " + id);
  delete coreRules[id];
}
const baseline = { ...translate(coreRules), "setup/no-octal": "error" };
const formatter = {};
for (const [id, value] of Object.entries(prettier.rules)) {
  assert.ok(value === 0 || value === "off", "Review formatter setting " + id);
  const nativeId = id.includes("/") ? id.replace(/^@typescript-eslint\//, "typescript/") : "eslint/" + id;
  if (engines.has(nativeId)) formatter[nativeId] = "off";
}

function translate(rules) {
  const result = {};
  for (const [id, setting] of Object.entries(rules)) {
    // A shared owner must remain enabled for the TS extension. These other
    // disabled upstream core rules have no native implementation on the pin.
    if (setting === "off" && (shared.has(id) || ["no-dupe-args", "no-new-symbol", "no-return-await"].includes(id))) continue;
    const name = id.replace(/^@typescript-eslint\//, "");
    const scope = name === id || shared.has(name) ? "eslint" : "typescript";
    const target = scope + "/" + name;
    assert.ok(engines.has(target), "Missing native implementation for " + id);
    assert.ok(!Object.hasOwn(result, target), "Duplicate native owner for " + id);
    if (engines.get(target) === "typed") typed.add(target);
    result[target] = id === "@typescript-eslint/no-unused-vars" && setting !== "off"
      ? [setting, { args: "after-used", caughtErrors: "all", vars: "all", reportVarsOnlyUsedAsTypes: true }]
      : setting;
  }
  return result;
}

function readPreset(name) {
  const [base, compatibility, preset, ...extra] = plugin.configs["flat/" + name];
  assert.ok(!base.rules && !preset.files && !extra.length, "Review the upstream flat config structure");
  const final = { ...translate(preset.rules), ...formatter };
  // The TS-only layer overrides the JS base. The last two layers win on every file.
  const scoped = Object.fromEntries(Object.entries(translate(compatibility.rules)).filter(([id]) => !Object.hasOwn(final, id)));
  return { rules: { ...baseline, ...final }, files: compatibility.files, compatibility: scoped };
}

const recommended = readPreset("recommended-type-checked");
const strict = readPreset("strict-type-checked");
assert.deepEqual(strict.files, recommended.files);
assert.deepEqual(strict.compatibility, recommended.compatibility);
for (const rule of Object.keys(recommended.rules)) assert.ok(rule in strict.rules, "Review strict removal: " + rule);

function ruleMap(name, rules) {
  const rows = Object.entries(rules).map(([id, value]) => "  " + JSON.stringify(id) + ": " + JSON.stringify(value, null, 2).replaceAll("\n", "\n  ") +
    (Array.isArray(value) ? " satisfies NonNullable<DummyRuleMap[" + JSON.stringify(id.replace(/^eslint\//, "")) + "]>" : "") + ",");
  return "export const " + name + " = {\n" + rows.join("\n") + "\n} satisfies Record<string, DummyRule>;\n";
}
const changes = Object.fromEntries(Object.entries(strict.rules).filter(([id, value]) =>
  JSON.stringify(recommended.rules[id]) !== JSON.stringify(value)));
const react = reactReference(JSON.parse(readFileSync("node_modules/oxlint/configuration_schema.json", "utf8")));
for (const id of Object.keys(react.rules)) assert.equal(engines.get(id), "syntax", id);
const source = [
  "// Generated from the pinned ESLint, typescript-eslint, formatter and React Hooks references.",
  'import type { DummyRule, DummyRuleMap } from "oxlint";\n',
  ruleMap("recommendedRules", recommended.rules), ruleMap("strictChanges", changes),
  ruleMap("compatibilityRules", recommended.compatibility),
  ruleMap("reactHooksRules", react.rules),
  "export const compatibilityFiles = " + JSON.stringify(recommended.files) + ";\n",
  "export const typedRules = new Set<string>(" + JSON.stringify([...typed].sort(), null, 2) + ");\n",
].join("\n");
const write = process.argv.includes("--write");
reviewSnapshot("test/snapshots/eslint-base.json", JSON.stringify({
  recommended: js.configs.recommended.rules,
  exceptions: { "no-dupe-args": "parser / no-redeclare", "no-octal": "setup/no-octal" },
  formatterDisables: formatter,
}, null, 2) + "\n", write);
reviewSnapshot("src/upstream.generated.ts", source, write);
reviewSnapshot("test/snapshots/react-hooks.json", JSON.stringify(react.contract, null, 2) + "\n", write);
