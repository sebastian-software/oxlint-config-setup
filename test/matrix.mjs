import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRuleComparison } from "../docs/research/2026-12-01-preset-comparison/comparison.mjs";

const html = readFileSync(new URL("../docs/research/2026-12-01-preset-comparison/matrix.html", import.meta.url), "utf8");
const data = JSON.parse(html.match(/<script type="application\/json" id="data">(.+?)<\/script>/s)[1]);
const model = createRuleComparison(data);
assert.deepEqual(model.rows.flatMap(row => row.ids).sort(), data.rows.map(row => row[0]).sort());

function setting(id, preset, file = "src/widget.tsx") {
  const row = model.rows.find(entry => entry.ids.includes(id));
  assert.ok(row, id);
  const column = data.presets.indexOf(preset);
  const path = data.files.indexOf(file);
  assert.ok(column >= 0 && path >= 0);
  return model.cell(row, path, column);
}
const renamed = model.rows.find(row => row.base[0] === "eslint/no-throw-literal");
assert.equal(renamed.extension[0], "typescript/only-throw-error");
assert.ok(renamed.searchText.includes("@typescript-eslint/only-throw-error"));
const ts = setting(renamed.base[0], "TS-ES recommended typed");
assert.deepEqual(ts.sources.map(source => source.setting), ["off", "error"]);
assert.equal(model.exportCell(ts), "error (typescript/only-throw-error)");
assert.deepEqual(setting(renamed.base[0], "XO default", "src/widget.js").active.map(source => source.ts), [false]);

const shared = setting("eslint/no-array-constructor", "Next recommended");
const upstream = setting("eslint/no-array-constructor", "TS-ES recommended typed");
assert.equal(model.exportCell(shared), "error (eslint/no-array-constructor, TS extension)");
assert.equal(model.comparisonKey(shared), model.comparisonKey(upstream));
assert.notEqual(model.comparisonKey(setting("eslint/no-implied-eval", "XO default")),
  model.comparisonKey(setting("eslint/no-implied-eval", "Next recommended")));
const both = setting("eslint/no-implied-eval", "Ox v1 recommended");
assert.deepEqual(both.active.map(source => source.ts), [false, true]);
assert.equal(model.exportCell(both), "error (eslint/no-implied-eval) + error (typescript/no-implied-eval)");
assert.equal(model.comparisonKey(setting("eslint/no-dupe-class-members", "Next recommended")), "off");
assert.equal(model.comparisonKey(setting("eslint/no-shadow", "Next recommended")), null);

const ids = ["typescript/no-floating-promises", "eslint/no-debugger", "react/exhaustive-deps", "@eslint-react/exhaustive-deps"];
const subset = model.rows.filter(row => ids.includes(row.base[0]));
const sorted = order => model.sortRows(subset, order).map(row => row.base[0]);
assert.deepEqual(sorted("name"), ["@eslint-react/exhaustive-deps", "react/exhaustive-deps", "eslint/no-debugger", "typescript/no-floating-promises"]);
assert.deepEqual(sorted("plugin"), ["@eslint-react/exhaustive-deps", "eslint/no-debugger", "react/exhaustive-deps", "typescript/no-floating-promises"]);
console.log("Matrix extension settings, source coverage, CSV values, comparisons, and sorting verified.");
