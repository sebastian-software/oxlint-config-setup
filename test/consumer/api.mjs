import assert from "node:assert/strict";
import { createConfig } from "oxlint-config-setup-v2";

const promise = "typescript/no-floating-promises";
const original = createConfig();
const config = createConfig();
config.rules[promise][1].ignoreVoid = false;
config.categories.correctness = "error";
config.plugins.pop();
assert.deepEqual(createConfig(), original);

const shared = { files: ["**/*.ts"], rules: { [promise]: ["warn", { ignoreVoid: false }] } };
const customized = createConfig({ overrides: [shared] });
customized.overrides[0].files.pop();
customized.overrides[0].rules[promise][1].ignoreVoid = true;
assert.deepEqual(shared.files, ["**/*.ts"]);
assert.equal(shared.rules[promise][1].ignoreVoid, false);

const patched = createConfig({
  customize({ root }) {
    root.patchOptions(promise, { checkThenables: true });
    root.severity(promise, "warn");
  },
});
assert.deepEqual(patched.rules[promise], ["warn", { ignoreVoid: true, checkThenables: true }]);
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
}), /requires the recommended preset/);
