import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { ESLint } from "eslint";
import js from "@eslint/js";
import plugin from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-config-prettier/flat";
import { run } from "./cli.mjs";

const extensions = new Set(["no-array-constructor", "no-unused-expressions", "no-unused-vars", "no-useless-constructor"]);
function referenceId(id) {
  if (id === "setup/no-octal") return "no-octal";
  if (!id.startsWith("typescript/") && !extensions.has(id)) return id;
  return "@typescript-eslint/" + id.replace(/^typescript\//, "");
}

function enabled(rules) {
  return Object.fromEntries(Object.entries(rules).filter(([, value]) => !["off", "allow", 0].includes(value)));
}

function referenceSettings(native) {
  return Object.fromEntries(Object.entries(enabled(native)).map(([id, value]) => {
    const [severity, ...options] = Array.isArray(value) ? value : [value];
    assert.equal(severity, "deny", id);
    if (id === "no-unused-vars") {
      assert.deepEqual(options, [{ args: "after-used", caughtErrors: "all", vars: "all", reportVarsOnlyUsedAsTypes: true }]);
      return [referenceId(id), "error"];
    }
    return [referenceId(id), options.length ? ["error", ...options] : "error"];
  }));
}

// Oxlint's print-config omits some disabled entries. Inspect the shipped
// config as well so extending a preset retains upstream's explicit disables.
function checkDisabled(shipped, upstream) {
  const absent = new Set(["no-dupe-args", "no-new-symbol", "no-return-await"]);
  for (const [id, value] of Object.entries(upstream)) {
    if (value !== "off" || extensions.has(id) || absent.has(id)) continue;
    assert.equal(shipped["eslint/" + id], "off", id);
  }
}

function checkGaps(dir, cli, file) {
  const args = [cli, "-c", file, "-f", "json"];
  const diagnostics = (name, status) => JSON.parse(run(dir, process.execPath, [...args, "gaps/" + name], status)).diagnostics;
  for (const name of ["legacy.cjs", "legacy.ts"]) {
    const findings = diagnostics(name, 1);
    assert.deepEqual(findings.map(d => [d.code, d.labels[0].span.line]), [["setup(no-octal)", 1], ["setup(no-octal)", 2]]);
  }
  assert.deepEqual(diagnostics("modern.cjs", 0), []);
  const strictOctal = diagnostics("legacy.mjs", 1);
  assert.equal(strictOctal.length, 1);
  assert.match(strictOctal[0].message, /octal/i);
  assert.deepEqual(diagnostics("parameters.cjs", 1).map(d => d.code), ["eslint(no-redeclare)"]);
  const moduleParameters = diagnostics("parameters.mjs", 1);
  assert.equal(moduleParameters.length, 1);
  assert.match(moduleParameters[0].message, /already been declared/);
}

export async function checkParity(consumer) {
  const dir = join(consumer, "parity");
  cpSync(new URL("./parity/", import.meta.url), dir, { recursive: true });
  const files = readdirSync(dir).filter(name => /\.(?:[cm]?ts|tsx|js)$/.test(name));
  const gaps = join(dir, "gaps");
  mkdirSync(gaps);
  writeFileSync(join(gaps, "package.json"), '{"type":"commonjs"}');
  for (const ext of ["cjs", "ts"]) writeFileSync(join(gaps, "legacy." + ext), "String(010);\nString(08);\n");
  writeFileSync(join(gaps, "legacy.mjs"), "String(010);\n");
  writeFileSync(join(gaps, "modern.cjs"), 'Array.of(0, 0.1, 0e1, 0o10, 0x10, 0b10, 10n, "010", /010/); // 010\n');
  for (const ext of ["cjs", "mjs"]) {
    writeFileSync(join(gaps, "parameters." + ext), "String(function(value, value) { String(value); });\n");
  }
  // Script mode lets the original ESLint rules inspect constructs rejected by strict-mode parsers.
  const core = new ESLint({ cwd: gaps, overrideConfigFile: true, overrideConfig: [
    { ...js.configs.recommended, languageOptions: { sourceType: "script" } },
  ] });
  const [legacy, modern, parameters] = await Promise.all(["legacy.cjs", "modern.cjs", "parameters.cjs"].map(
    async name => (await core.lintFiles([name]))[0].messages,
  ));
  assert.deepEqual(legacy.map(m => [m.ruleId, m.line]), [["no-octal", 1], ["no-octal", 2]]);
  assert.deepEqual(modern, []);
  assert.deepEqual(parameters.map(m => m.ruleId).sort(), ["no-dupe-args", "no-redeclare"]);
  for (const preset of ["recommended", "strict"]) {
    const blocks = plugin.configs["flat/" + preset + "-type-checked"];
    const shipped = JSON.parse(readFileSync(join(consumer, "node_modules/oxlint-config-setup/dist/" + preset + ".json")));
    checkDisabled(shipped.rules, blocks[2].rules);
    checkDisabled(shipped.overrides[0].rules, blocks[1].rules);
    const eslint = new ESLint({ cwd: dir, overrideConfigFile: true, overrideConfig: [
      { files: ["**/*.{cts,mts,ts,tsx,js}"] },
      js.configs.recommended, ...blocks, prettier,
      // Both presets lint the same files in this process. In CI, the parser's
      // single-run optimization treats the second pass as an ESLint fix cycle.
      { languageOptions: { parserOptions: {
        project: "./tsconfig.json", tsconfigRootDir: dir, disallowAutomaticSingleRunInference: true,
      } } },
    ] });
    const upstream = (await eslint.lintFiles(files)).flatMap(report => report.messages.map(message => {
      assert.ok(message.ruleId, message.message);
      return [basename(report.filePath), message.line, message.ruleId, message.severity].join(" ");
    })).sort();
    assert.ok(upstream.some(row => row.includes("@typescript-eslint/no-floating-promises")));
    assert.ok(upstream.some(row => row.includes("bindings.ts 2 no-var")));
    assert.ok(upstream.some(row => row.includes("base.ts 2 no-debugger")));
    assert.ok(upstream.some(row => row.includes("object.js 1 no-dupe-keys")));
    assert.ok(!upstream.some(row => row.includes("base.ts") && row.includes("no-dupe-keys")));
    assert.ok(!upstream.some(row => row.startsWith("javascript.js") || row.startsWith("clean.ts")));
    assert.equal(upstream.some(row => row.includes("@typescript-eslint/return-await")), preset === "strict");

    for (const mode of ["json", "factory"]) {
      const file = mode === "factory" ? "oxlint.config.mts" : ".oxlintrc.json";
      writeFileSync(join(dir, file), mode === "factory"
        ? `import { createConfig } from "oxlint-config-setup"; export default createConfig({preset:"${preset}"});`
        : JSON.stringify({ extends: ["../node_modules/oxlint-config-setup/dist/" + preset + ".json"] }));
      // Run the consumer's binary with the fixture as its cwd so both tools receive the same project.
      const cli = join(consumer, "node_modules/oxlint/bin/oxlint");
      const config = JSON.parse(run(dir, process.execPath, [cli, "-c", file, "--print-config", "boundary.ts"]));
      const { "no-dupe-args": missing, ...base } = js.configs.recommended.rules;
      assert.equal(missing, "error");
      assert.deepEqual(referenceSettings(config.rules), enabled({ ...base, ...blocks[2].rules, ...prettier.rules }));
      assert.equal(shipped.rules["eslint/no-unexpected-multiline"], "off");
      assert.deepEqual(config.overrides.map(scope => scope.files), [blocks[1].files]);
      assert.deepEqual(referenceSettings(config.overrides[0].rules), enabled(blocks[1].rules));
      const output = JSON.parse(run(dir, process.execPath, [cli, "-c", file, "-f", "json", ...files], 1));
      const actual = output.diagnostics.map(({ filename, code, labels, severity }) => {
        const [, owner, name] = /^(\w+)\((.+)\)$/.exec(code);
        return [basename(filename), labels[0].span.line, referenceId(owner === "eslint" ? name : owner + "/" + name),
          severity === "error" ? 2 : 1].join(" ");
      }).sort();
      assert.deepEqual(actual, upstream, preset + " / " + mode);
      checkGaps(dir, cli, file);
      if (mode === "factory") {
        writeFileSync(join(dir, file), `import { createConfig, setRuleSeverity } from "oxlint-config-setup";
const config = createConfig({ preset: "${preset}" });
setRuleSeverity(config, "eslint/no-unexpected-multiline", "error");
export default config;`);
        const layout = JSON.parse(run(dir, process.execPath, [cli, "-c", file, "-f", "json", "layout.ts"], 1));
        assert.deepEqual(layout.diagnostics.map(d => d.code), ["eslint(no-unexpected-multiline)"]);
      }
      unlinkSync(join(dir, file));
    }
    console.log(`Upstream comparison / ${preset}: ${upstream.length} matching findings on ${files.length} files`);
  }
}
