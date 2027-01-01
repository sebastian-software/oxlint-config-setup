import assert from "node:assert/strict";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { ESLint } from "eslint";
import hooks from "eslint-plugin-react-hooks";

import { reactReference } from "../scripts/react-reference.mjs";
import { run } from "./cli.mjs";

async function checkOptionBoundaries(dir, cli) {
  const file = "use-title.js";
  const id = "react-hooks/exhaustive-deps";
  async function eslintWarnings(setting, settings = {}) {
    const eslint = new ESLint({ cwd: dir, overrideConfigFile: true, overrideConfig: [{
      files: [file], plugins: { "react-hooks": hooks }, rules: { [id]: setting }, settings,
    }] });
    const [result] = await eslint.lintFiles([file]);
    return result.messages.map(message => [message.ruleId, message.line]);
  }
  const settings = { "react-hooks": { additionalEffectHooks: "^useProjectEffect$" } };
  const native = { plugins: ["react"], categories: { correctness: "off" }, rules: { "react/exhaustive-deps": "warn" }, settings };
  const args = [cli, "-c", "options.json", "-f", "json", file];
  writeFileSync(join(dir, "options.json"), JSON.stringify(native));
  assert.deepEqual(await eslintWarnings("warn", settings), [[id, 4]]);
  assert.deepEqual(JSON.parse(run(dir, process.execPath, args)).diagnostics, []);

  const lookahead = { additionalHooks: "^use(?=ProjectEffect)" };
  assert.deepEqual(await eslintWarnings(["warn", lookahead]), [[id, 4]]);
  for (const [rule, options, reason] of [
    ["exhaustive-deps", lookahead, /look-around/],
    ["exhaustive-deps", { requireExplicitEffectDeps: true }, /unknown field/],
    ["exhaustive-deps", { experimental_autoDependenciesHooks: ["useMemo"] }, /unknown field/],
    ["exhaustive-deps", { enableDangerousAutofixThisMayCauseInfiniteLoops: true }, /unknown field/],
    ["rules-of-hooks", { additionalHooks: "^useTitle$" }, /does not accept configuration options/],
    ["immutability", { compilationMode: "annotation" }, /does not accept configuration options/],
  ]) {
    writeFileSync(join(dir, "options.json"), JSON.stringify({ ...native, rules: { ["react/" + rule]: ["warn", options] } }));
    assert.match(run(dir, process.execPath, args, 1), reason);
  }

  const source = [
    'import { useEffect, useState } from "react";',
    "export function Widget({ title }) {",
    "  const [state] = useState({ count: 0 });",
    "  state.count += 1;",
    "  useEffect(() => { document.title = title; });",
    "  return state.count;",
    "}",
  ].join("\n");
  const mutation = "react-hooks/immutability";
  for (const [rules, expected] of [
    [{ [id]: "warn", [mutation]: "error" }, [[mutation, 4]]],
    [{ [id]: ["warn", { requireExplicitEffectDeps: true }], [mutation]: ["error", { compilationMode: "annotation" }] }, [[id, 5]]],
  ]) {
    const eslint = new ESLint({ cwd: dir, overrideConfigFile: true, overrideConfig: [{
      files: [file], plugins: { "react-hooks": hooks }, rules,
    }] });
    const [result] = await eslint.lintText(source, { filePath: file });
    assert.deepEqual(result.messages.map(message => [message.ruleId, message.line]), expected);
  }
}

export async function checkReact(consumer) {
  const readJson = path => JSON.parse(readFileSync(path, "utf8"));
  const schema = readJson(join(consumer, "node_modules/oxlint/configuration_schema.json"));
  const { contract } = reactReference(schema);
  assert.deepEqual(contract, readJson(new URL("./snapshots/react-hooks.json", import.meta.url)),
    "Review React option schemas for this Oxlint version");
  assert.ok(!existsSync(join(consumer, "node_modules/eslint-plugin-react-hooks")));
  const dir = join(consumer, "react-probe");
  const cli = join(consumer, "node_modules/oxlint/bin/oxlint");
  cpSync(new URL("./react/", import.meta.url), dir, { recursive: true });
  const files = ["widget.jsx", "use-title.js", "valid.jsx"];
  // An identical component outside the React scope must stay clean.
  cpSync(join(dir, "widget.jsx"), join(dir, "unscoped.jsx"));
  const expected = ["widget.jsx:4 rules-of-hooks error", "widget.jsx:5 exhaustive-deps warning", "widget.jsx:11 immutability error"];
  for (const additionalHooks of [undefined, "^(useProjectEffect|useTeamEffect)$"]) {
    const rules = { ...hooks.configs.flat.recommended.rules };
    const lines = [
      'import { createConfig, configureRule } from "oxlint-config-setup";',
      'const config = createConfig({ preset: "syntax", scopes: [{ id: "ui", use: "react", files: ' + JSON.stringify(files) + ' }] });',
    ];
    if (additionalHooks) {
      rules["react-hooks/exhaustive-deps"] = ["warn", { additionalHooks }];
      lines.push('configureRule(config, "react/exhaustive-deps", ' + JSON.stringify([{ additionalHooks }]) + ', { scope: "ui" });');
      expected.push("use-title.js:4 exhaustive-deps warning", "use-title.js:5 exhaustive-deps warning");
    }
    writeFileSync(join(dir, "oxlint.config.mts"), [...lines, "export default config;"].join("\n"));
    const eslint = new ESLint({ cwd: dir, overrideConfigFile: true, overrideConfig: [{
      files, plugins: { "react-hooks": hooks }, rules, languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    }] });
    const upstream = (await eslint.lintFiles(files)).flatMap(result => result.messages.map(message =>
      basename(result.filePath) + ":" + message.line + " " + message.ruleId.replace("react-hooks/", "") +
      (message.severity === 2 ? " error" : " warning")));
    const output = run(dir, process.execPath, [cli, "-f", "json", ...files, "unscoped.jsx"], 1);
    const native = JSON.parse(output).diagnostics.map(diagnostic => {
      const match = /^(?:react|react-hooks)\(([^)]+)\)$/.exec(diagnostic.code);
      assert.ok(match, diagnostic.code);
      return diagnostic.filename + ":" + diagnostic.labels[0].span.line + " " + match[1] + " " + diagnostic.severity;
    });
    assert.deepEqual(upstream.sort(), expected.sort());
    assert.deepEqual(native.sort(), upstream);
  }
  await checkOptionBoundaries(dir, cli);
  console.log("React: Meta and the packed native scope agree on hooks, effect dependencies, state mutation and the custom-hook option.");
}
