import assert from "node:assert/strict";
import { createConfig } from "oxlint-config-setup";

const promise = "typescript/no-floating-promises";
const original = createConfig();
const config = createConfig();
config.rules["eslint/no-unused-vars"][1].vars = "local";
config.categories.correctness = "error";
config.plugins.pop();
assert.deepEqual(createConfig(), original);

const compat = createConfig({ customize({ root }) {
  root.severity("eslint/prefer-const", "warn");
  root.set("eslint/no-dupe-keys", "error");
} });
assert.equal(compat.rules["eslint/no-dupe-keys"], "error");
assert.equal(compat.overrides[0].rules["eslint/no-dupe-keys"], undefined);
assert.equal(compat.overrides[0].rules["eslint/prefer-const"], "warn");
assert.ok(!("eslint/prefer-const" in compat.rules));
assert.deepEqual(createConfig(), original);

const shared = { files: ["**/*.ts"], rules: { [promise]: ["warn", { ignoreVoid: false }] } };
const customized = createConfig({ overrides: [shared] });
customized.overrides.at(-1).files.pop();
customized.overrides.at(-1).rules[promise][1].ignoreVoid = true;
assert.deepEqual(shared.files, ["**/*.ts"]);
assert.equal(shared.rules[promise][1].ignoreVoid, false);

const patched = createConfig({
  customize({ root }) {
    root.patchOptions(promise, { checkThenables: true });
    root.severity(promise, "warn");
  },
});
assert.deepEqual(patched.rules[promise], ["warn", { checkThenables: true }]);
assert.throws(() => createConfig({ preset: "typo" }), /Unknown preset/);
assert.throws(() => createConfig({ presets: "syntax" }), /Unknown config option/);
assert.throws(() => createConfig({ customize({ scope }) { scope("typo"); } }), /Unknown scope/);
assert.throws(() => createConfig({ scopes: [{ id: "unit", files: [] }] }), /file pattern/);
const unit = { id: "unit", files: ["**/*.test.ts"] };
assert.throws(() => createConfig({ scopes: [unit, unit] }), /unique/);
assert.throws(() => createConfig({
  scopes: [unit],
  customize({ scope }) { scope("unit").severity(promise, "error"); },
}), /not set in unit/);
assert.throws(() => createConfig({
  preset: "syntax", customize({ root }) { root.set(promise, "error"); },
}), /requires a type-aware preset/);
assert.throws(() => createConfig({ scopes: [{ ...unit, use: "typo" }] }), /Unknown rule domain/);
assert.throws(() => createConfig({
  customize({ root }) { root.set("vitest/no-focused-tests", "error"); },
}), /requires a vitest scope/);
const tests = createConfig({
  scopes: [{ ...unit, use: "vitest" }],
  customize({ scope }) { scope("unit").severity("vitest/no-focused-tests", "warn"); },
});
assert.equal(tests.overrides.at(-1).rules["vitest/no-focused-tests"], "warn");

for (const preset of ["essential", "recommended", "strict", "syntax"]) {
  const options = { preset };
  const base = createConfig(options);
  const trial = createConfig({ ...options, ai: true });
  const added = { "unicorn/no-abusive-eslint-disable": "warn" };
  if (preset !== "syntax") added["typescript/no-unsafe-type-assertion"] = "warn";
  assert.deepEqual(trial, { ...base, rules: { ...base.rules, ...added } });
  assert.deepEqual(createConfig({ ...options, ai: false }), base);
}
assert.throws(() => createConfig({ ai: "false" }), /ai must be a boolean/);
assert.throws(() => createConfig({ scopes: [{ ...unit, ai: null }] }), /ai must be a boolean/);
