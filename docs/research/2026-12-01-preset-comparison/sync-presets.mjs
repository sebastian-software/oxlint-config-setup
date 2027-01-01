import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { matchesGlob } from "node:path";
import js from "@eslint/js";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import { createConfig } from "../../../dist/index.js";
import { sharedExtensions } from "../../../scripts/shared-extensions.mjs";
import { createRuleComparison } from "./comparison.mjs";

const html = new URL("./matrix.html", import.meta.url);
const csv = new URL("./component.csv", import.meta.url);
const source = readFileSync(html, "utf8");
const tag = /(<script type="application\/json" id="data">)(.+?)(<\/script>)/s;
const data = JSON.parse(source.match(tag)[2]);
data.eslintBaseVersion = createRequire(import.meta.url)("@eslint/js/package.json").version;
data.extensions = {};
for (const [id, rule] of Object.entries(tsPlugin.rules)) {
  const base = rule.meta.docs.extendsBaseRule;
  if (!base) continue;
  const coreId = "eslint/" + (base === true ? id : base);
  assert.ok(!Object.hasOwn(data.extensions, coreId), "Review additional extension for " + coreId);
  data.extensions[coreId] = "typescript/" + id;
}
data.sharedOwners = {};
for (const [i, name] of data.presets.entries()) {
  const tier = /^(?:Next|0\.4) (recommended|strict)\b/.exec(name)?.[1];
  if (!tier) continue;
  const rules = Object.assign({}, ...tsPlugin.configs["flat/" + tier + "-type-checked"].map(block => block.rules));
  const historicalColumn = data.presets.indexOf("TS-ES " + tier + " typed");
  assert.ok(historicalColumn >= 0);
  data.sharedOwners[i] = [...sharedExtensions].filter(id => {
    // The historical package used the typescript-eslint version captured in this survey.
    const snapshot = data.rows.find(row => row[0] === "typescript/" + id);
    const setting = name.startsWith("0.4 ") ? data.values[snapshot[1][historicalColumn]] : rules["@typescript-eslint/" + id];
    return setting && setting !== "off";
  }).map(id => "eslint/" + id);
}
const ids = new Set(data.rows.map(row => row[0]));
const profiles = {
  "Next recommended": createConfig({ preset: "recommended" }),
  "Next strict": createConfig({ preset: "strict" }),
  "ESLint recommended": { rules: Object.fromEntries(Object.entries(js.configs.recommended.rules).map(([id, value]) => ["eslint/" + id, value])) },
};

for (const [name, config] of Object.entries(profiles)) {
  const column = data.presets.indexOf(name);
  assert.ok(column >= 0, name);
  const settings = data.files.map(file => {
    if (!/\.[cm]?[jt]sx?$/.test(file)) return {};
    const rules = { ...config.rules };
    for (const block of config.overrides ?? []) {
      if (block.files.some(pattern => matchesGlob(file, pattern))) Object.assign(rules, block.rules);
    }
    for (const id of Object.keys(rules)) assert.ok(ids.has(id), "Add a matrix description for " + id);
    return rules;
  });
  for (const [id, baseline, changes] of data.rows) {
    for (const [index, rules] of settings.entries()) {
      const setting = rules[id];
      const text = Array.isArray(setting) ? setting[0] + " " + JSON.stringify(setting.slice(1)) : setting ?? null;
      let value = data.values.indexOf(text);
      if (value === -1) value = data.values.push(text) - 1;
      if (index === 0) baseline[column] = value;
      else if (value !== baseline[column]) (changes[index] ??= {})[column] = value;
      else if (changes[index]) {
        delete changes[index][column];
        if (!Object.keys(changes[index]).length) delete changes[index];
      }
    }
  }
}

function update(url, content) {
  if (readFileSync(url, "utf8") === content) return;
  if (!process.argv.includes("--write")) throw new Error(url.pathname + " is stale. Run pnpm run sync:presets.");
  writeFileSync(url, content);
}
const modelTag = /(<script id="rule-comparison">)[\s\S]*?(<\/script>)/;
assert.ok(modelTag.test(source), "Missing standalone rule comparison script");
update(html, source
  .replace(tag, (_, start, _json, end) => start + JSON.stringify(data).replaceAll("<", "\\u003c") + end)
  .replace(modelTag, (_, start, end) => start + "\n" + createRuleComparison.toString() + "\n" + end));
function line(fields) {
  return fields.map(field => {
    const text = field ?? "";
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
  }).join(",");
}
const lines = [line(["Rule", "Description", ...data.presets])];
for (const [id, baseline, , description] of data.rows) {
  if (baseline.some(Boolean)) lines.push(line([id, description, ...baseline.map(index => data.values[index])]));
}
update(csv, lines.join("\n") + "\n");
