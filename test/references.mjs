import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { measureWorkspace } from "./benchmark.mjs";
import { checkLint, effective, run } from "./cli.mjs";

const app = "packages/app/src";
const contracts = "packages/contracts/src";
const levels = ["essential", "recommended", "strict"];
// Independent expectations. Each rejected example has a compiling repair in repaired.ts.
const cases = [
  ["essential", "orders.mts", "eslint/no-debugger", "syntax", 5],
  ["essential", "keys.cjs", "eslint/no-dupe-keys", "syntax", 1],
  ["essential", "orders.mts", "typescript/no-duplicate-enum-values", "syntax", 3],
  ["essential", "orders.mts", "typescript/await-thenable", "typed", 7],
  ["essential", "orders.mts", "typescript/no-floating-promises", "typed", 6],
  ["recommended", "adapter.cts", "typescript/ban-ts-comment", "syntax", 1],
  ["recommended", "adapter.cts", "typescript/no-explicit-any", "syntax", 4],
  ["recommended", "adapter.cts", "typescript/no-array-delete", "typed", 10],
  ["recommended", "adapter.cts", "typescript/no-misused-promises", "typed", 15],
  ["recommended", "adapter.cts", "typescript/no-unsafe-assignment", "typed", 5],
  ["recommended", "adapter.cts", "typescript/only-throw-error", "typed", 11],
  ["strict", "view.tsx", "typescript/no-non-null-assertion", "syntax", 4],
  ["strict", "view.tsx", "typescript/no-deprecated", "typed", 3],
  ["strict", "view.tsx", "typescript/no-misused-spread", "typed", 5],
  ["strict", "view.tsx", "typescript/use-unknown-in-catch-callback-variable", "typed", 6],
];

function diagnostic(file, id) {
  const [plugin, rule] = id.split("/");
  return `${file} ${plugin}(${rule}) error`;
}

function config(dir, options, extra = {}) {
  const text = `import { createConfig } from "oxlint-config-setup";
export default { ...createConfig(${JSON.stringify(options)}), ...${JSON.stringify(extra)} };
`;
  writeFileSync(join(dir, "oxlint.config.mts"), text);
}

function checkPresets(dir) {
  for (const preset of [...levels, "syntax"]) {
    const ceiling = levels.indexOf(preset === "syntax" ? "recommended" : preset);
    const upstream = preset === "recommended" || preset === "strict";
    const active = cases.filter(([level, , , engine]) =>
      levels.indexOf(level) <= ceiling && (preset !== "syntax" || engine === "syntax"));
    if (upstream) active.push(["recommended", "keys.cjs", "eslint/no-undef", "syntax", 1]);
    if (preset === "strict") active.push(["strict", "orders.mts", "typescript/return-await", "typed", 7]);
    const expected = active.map(([, file, id]) => diagnostic(`${app}/${file}`, id));
    const lineByDiagnostic = new Map(active.map(([, file, id, , line]) =>
      [diagnostic(`${app}/${file}`, id), line]));
    function checkSources() {
      for (const finding of checkLint(dir, expected, [app, contracts])) {
        const key = `${finding.filename} ${finding.code} ${finding.severity}`;
        assert.equal(finding.labels[0].span.line, lineByDiagnostic.get(key), key);
      }
    }
    config(dir, { preset });
    checkSources();
    const file = app + "/orders.mts";
    const factory = effective(dir, file);
    assert.equal(factory.options.typeAware, preset !== "syntax");
    if (!upstream) assert.deepEqual(Object.keys(factory.rules).sort(), active.map(([, , id]) => id.replace(/^eslint\//, "")).sort());

    rmSync(join(dir, "oxlint.config.mts"));
    const entry = "oxlint-config-setup/" + preset + ".json";
    const exported = run(dir, process.execPath, ["--input-type=module", "-e",
      `import data from "${entry}" with { type: "json" }; console.log(JSON.stringify(data));`]);
    const installed = `./node_modules/oxlint-config-setup/dist/${preset}.json`;
    const packed = readFileSync(join(dir, installed), "utf8");
    assert.deepEqual(JSON.parse(exported), JSON.parse(packed));
    assert.equal(packed, readFileSync(new URL(`../dist/${preset}.json`, import.meta.url), "utf8"));
    writeFileSync(join(dir, ".oxlintrc.json"), JSON.stringify({ extends: [installed] }));
    checkSources();
    assert.deepEqual(effective(dir, file), factory);
    rmSync(join(dir, ".oxlintrc.json"));
    console.log(`References / ${preset}: ${expected.length} expected diagnostics, all repairs clean`);
  }
}

function checkScopes(dir) {
  const scopes = [
    { id: "ui", use: "react", files: ["scopes/*.jsx", `${app}/*.tsx`] },
    { id: "unit", use: "vitest", files: ["scopes/*.test.jsx"] },
    { id: "integration", use: "jest", files: ["scopes/*.jest.test.js"] },
    { id: "server", use: "node", files: ["scopes/*.cjs"] },
  ];
  const view = "scopes/view.test.jsx";
  const core = [
    diagnostic(view, "react/jsx-key"), diagnostic(view, "jsx-a11y/alt-text"),
    diagnostic("scopes/service.jest.test.js", "jest/no-focused-tests"),
    diagnostic("scopes/service.cjs", "node/no-exports-assign"),
  ];
  config(dir, { preset: "recommended" });
  const jsBaseline = [
    ["fixed.jest.test.js", "no-unsafe-call"], ["fixed.test.jsx", "no-unsafe-return"], ["fixed.test.jsx", "no-unsafe-call"],
    ["service.jest.test.js", "no-unsafe-call"], ["service.jest.test.js", "no-unsafe-member-access"],
    ["view.test.jsx", "no-unsafe-return"], ["view.test.jsx", "no-unsafe-call"], ["view.test.jsx", "no-unsafe-member-access"],
  ].map(([file, rule]) => diagnostic("scopes/" + file, "typescript/" + rule));
  // This fixture has no declarations for the Node and test-runner globals.
  for (const file of ["fixed.cjs", "service.cjs", "fixed.jest.test.js", "service.jest.test.js", "fixed.test.jsx", "view.test.jsx"]) {
    jsBaseline.push(diagnostic("scopes/" + file, "eslint/no-undef"));
  }
  checkLint(dir, jsBaseline, ["scopes"]);
  config(dir, { scopes });
  checkLint(dir, [...jsBaseline, ...core, diagnostic(view, "vitest/no-focused-tests")], ["scopes"]);
  config(dir, { preset: "strict", scopes });
  const strictView = cases.filter(([, file]) => file === "view.tsx")
    .map(([, file, id]) => diagnostic(`${app}/${file}`, id));
  checkLint(dir, strictView, [app + "/view.tsx"]);
  const overlap = { id: "special", use: "jest", files: [view] };
  config(dir, { scopes: [...scopes, overlap] });
  checkLint(dir, [...jsBaseline, ...core, diagnostic(view, "jest/no-focused-tests")], ["scopes"]);
  config(dir, { scopes: [overlap, ...scopes] });
  checkLint(dir, [...jsBaseline, ...core, diagnostic(view, "vitest/no-focused-tests")], ["scopes"]);
  config(dir, { scopes }, { env: { node: true } });
  checkLint(dir, [], ["--fix", "scopes/service.cjs"]);
  assert.match(readFileSync(join(dir, "scopes/service.cjs"), "utf8"), /module\.exports/);
}

function checkDiscovery(dir) {
  mkdirSync(join(dir, "nested"));
  writeFileSync(join(dir, "nested", "probe.js"), "debugger;\n");
  writeFileSync(join(dir, "nested", ".oxlintrc.json"), JSON.stringify({
    categories: { correctness: "off" }, rules: { "no-debugger": "off" },
  }));
  writeFileSync(join(dir, "ignored.js"), "debugger;\n");
  config(dir, { preset: "essential" }, { ignorePatterns: ["ignored.js"] });
  checkLint(dir, [], ["nested/probe.js", "ignored.js"]);
  writeFileSync(join(dir, "loose.ts"), "debugger;\nPromise.resolve();\n");
  checkLint(dir, [diagnostic("loose.ts", "eslint/no-debugger"),
    diagnostic("loose.ts", "typescript/no-floating-promises")], ["loose.ts"]);
  checkLint(dir, [diagnostic("nested/probe.js", "eslint/no-debugger")],
    ["-c", "oxlint.config.mts", "nested/probe.js", "ignored.js"]);
}

export function checkReferences(dir) {
  const compile = (...args) => run(dir, process.execPath, ["node_modules/tsrs/bin/tsrs", ...args]);
  const source = join(dir, contracts, "index.ts");
  const declarations = join(dir, "packages/contracts/dist/index.d.ts");
  assert.equal(existsSync(declarations), false);
  const missing = run(dir, process.execPath,
    ["node_modules/tsrs/bin/tsrs", "-p", "packages/app", "--noEmit", "--pretty", "false"], 2);
  assert.match(missing, /TS(2307|6305).*contracts/);
  const caller = app + "/orders.mts";
  const original = cases.filter(([level, file]) => level === "essential" && file === "orders.mts")
    .map(([, , id]) => diagnostic(caller, id));
  config(dir, { preset: "essential" });
  const syntaxOnly = cases.filter(([level, file, , engine]) =>
    level === "essential" && file === "orders.mts" && engine === "syntax")
    .map(([, , id]) => diagnostic(caller, id));
  checkLint(dir, syntaxOnly, [caller]);
  // The default source redirect can resolve the producer before its first build.
  const baseConfig = join(dir, "tsconfig.base.json");
  const baseline = readFileSync(baseConfig, "utf8");
  const viaSource = JSON.parse(baseline);
  delete viaSource.compilerOptions.disableSourceOfProjectReferenceRedirect;
  writeFileSync(baseConfig, JSON.stringify(viaSource));
  checkLint(dir, original, [caller]);
  writeFileSync(baseConfig, baseline);
  compile("-b", "--pretty", "false");
  assert.match(readFileSync(declarations, "utf8"), /notify: typeof persist/);
  run(dir, process.execPath, [fileURLToPath(new URL("./editor.mjs", import.meta.url))]);
  if (process.env.MEASURE_REFERENCES === "1") measureWorkspace(dir);
  checkPresets(dir);
  checkScopes(dir);
  checkDiscovery(dir);

  // Compare the unchanged consumer with stale and rebuilt declaration output.
  config(dir, { preset: "essential" });
  writeFileSync(source, readFileSync(source, "utf8").replace("const notify = persist", "const notify = count"));
  const changed = original.filter(row => row !== diagnostic(caller, "typescript/no-floating-promises"));
  assert.match(readFileSync(declarations, "utf8"), /notify: typeof persist/);
  checkLint(dir, original, [caller]);
  compile("-b", "--pretty", "false");
  assert.match(readFileSync(declarations, "utf8"), /notify: typeof count/);
  checkLint(dir, changed, [caller]);
  console.log("Project reference rebuild, scope ownership and config discovery passed");
}
