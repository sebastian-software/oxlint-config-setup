import assert from "node:assert/strict";
import { cpSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { ESLint } from "eslint";
import plugin from "@typescript-eslint/eslint-plugin";
import { run } from "./cli.mjs";

const extensions = new Set(["no-array-constructor", "no-unused-expressions", "no-unused-vars", "no-useless-constructor"]);
function referenceId(id) {
  if (!id.startsWith("typescript/") && !extensions.has(id)) return id;
  return "@typescript-eslint/" + id.replace(/^typescript\//, "");
}

function enabled(rules) {
  return Object.fromEntries(Object.entries(rules).filter(([, value]) => value !== "off" && value !== "allow"));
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

export async function checkParity(consumer) {
  const dir = join(consumer, "parity");
  cpSync(new URL("./parity/", import.meta.url), dir, { recursive: true });
  const files = readdirSync(dir).filter(name => /\.(?:[cm]?ts|tsx|js)$/.test(name));
  for (const preset of ["recommended", "strict"]) {
    const blocks = plugin.configs["flat/" + preset + "-type-checked"];
    const shipped = JSON.parse(readFileSync(join(consumer, "node_modules/oxlint-config-setup/dist/" + preset + ".json")));
    checkDisabled(shipped.rules, blocks[2].rules);
    checkDisabled(shipped.overrides[0].rules, blocks[1].rules);
    const eslint = new ESLint({ cwd: dir, overrideConfigFile: true, overrideConfig: [
      { files: ["**/*.{cts,mts,ts,tsx,js}"] },
      ...blocks,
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
      assert.deepEqual(referenceSettings(config.rules), enabled(blocks[2].rules));
      assert.deepEqual(config.overrides.map(scope => scope.files), [blocks[1].files]);
      assert.deepEqual(referenceSettings(config.overrides[0].rules), enabled(blocks[1].rules));
      const output = JSON.parse(run(dir, process.execPath, [cli, "-c", file, "-f", "json", ...files], 1));
      const actual = output.diagnostics.map(({ filename, code, labels, severity }) => {
        const [, owner, name] = /^(\w+)\((.+)\)$/.exec(code);
        return [basename(filename), labels[0].span.line, referenceId(owner === "eslint" ? name : owner + "/" + name),
          severity === "error" ? 2 : 1].join(" ");
      }).sort();
      assert.deepEqual(actual, upstream, preset + " / " + mode);
      unlinkSync(join(dir, file));
    }
    console.log(`Upstream comparison / ${preset}: ${upstream.length} matching findings on ${files.length} files`);
  }
}
