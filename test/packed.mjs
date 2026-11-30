import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const fixtures = join(root, "test/consumer");
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const pm = process.argv[2] ?? "pnpm";
const oxlintVersion = process.argv[3] ?? manifest.devDependencies.oxlint;
assert.ok(["pnpm", "npm"].includes(pm), "Expected pnpm or npm");
const artifacts = join(root, "artifacts");
const tarball = join(artifacts, `${manifest.name}-${manifest.version}.tgz`);
const scratch = mkdtempSync(join(tmpdir(), "oxlint-packed-"));
const sourcePaths = ["src/service.ts", "src/service.test.ts", "src/view.test.tsx"];
const clean = "src/repaired.ts";
const debuggerRule = "eslint(no-debugger)";
const promiseRule = "typescript(no-floating-promises)";

function run(cwd, command, args, expectedExit = 0) {
  // A consumer must resolve its own tools even when pnpm test inherited a producer .bin path.
  const path = process.env.PATH.split(delimiter).filter(entry => !entry.endsWith("node_modules/.bin"));
  const result = spawnSync(command, args, {
    cwd, encoding: "utf8", timeout: 120_000,
    env: { ...process.env, PATH: [join(cwd, "node_modules/.bin"), ...path].join(delimiter), NODE_PATH: "" },
  });
  if (result.error) throw result.error;
  assert.equal(result.status, expectedExit, [command, ...args, result.stderr, result.stdout].join(" "));
  return result.stdout;
}

function checkLint(dir, expected, files = [...sourcePaths, clean]) {
  const output = run(dir, process.execPath, ["node_modules/oxlint/bin/oxlint", "-f", "json", ...files],
    expected.some(row => row.endsWith(" error")) ? 1 : 0);
  const rows = JSON.parse(output).diagnostics.map(d => `${d.filename} ${d.code} ${d.severity}`);
  assert.deepEqual(rows.sort(), [...expected].sort());
}

function effective(dir, path) {
  return JSON.parse(run(dir, process.execPath, ["node_modules/oxlint/bin/oxlint", "--print-config", path]));
}

function testConsumer(preset) {
  const typed = preset === "recommended";
  const dir = join(scratch, preset);
  mkdirSync(join(dir, "src"), { recursive: true });
  const deps = { [manifest.name]: "file:" + tarball, oxlint: oxlintVersion };
  if (typed) deps.tsrs = manifest.devDependencies.tsrs;
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "packed-consumer", private: true, type: "module", devDependencies: deps }));
  run(dir, pm, ["install", "--ignore-scripts", ...(pm === "npm" ? ["--no-audit", "--no-fund"] : [])]);
  assert.equal(existsSync(join(dir, "node_modules/tsrs")), typed);
  assert.equal(existsSync(join(dir, "node_modules/oxlint-tsgolint")), false);
  for (const file of sourcePaths) {
    writeFileSync(join(dir, file), "declare function save(): Promise<void>;\ndebugger;\nsave();\nvoid save();\n");
  }
  writeFileSync(join(dir, clean), "declare function save(): Promise<void>;\nexport async function persist() { await save(); }\n");
  if (typed) {
    writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({
      compilerOptions: { strict: true, module: "NodeNext", target: "ES2022", noEmit: true },
      include: ["src/**/*", "*.mts"],
    }));
  }
  const expected = sourcePaths.flatMap(path => [
    `${path} ${debuggerRule} error`, ...(typed ? [`${path} ${promiseRule} error`] : []),
  ]);
  const json = join(dir, ".oxlintrc.json");
  const mts = join(dir, "oxlint.config.mts");
  const relative = `node_modules/${manifest.name}/dist/${preset}.json`;
  assert.deepEqual(readFileSync(join(dir, relative)), readFileSync(join(root, "dist", preset + ".json")));
  writeFileSync(json, JSON.stringify({ extends: ["./" + relative] }));
  checkLint(dir, expected);
  const baseline = effective(dir, sourcePaths[0]);
  assert.deepEqual(Object.keys(baseline.rules).sort(), typed ? ["no-debugger", "typescript/no-floating-promises"] : ["no-debugger"]);
  rmSync(json);
  const options = typed ? "" : '{ preset: "syntax" }';
  writeFileSync(mts, `import { createConfig } from "${manifest.name}";\nexport default createConfig(${options});\n`);
  checkLint(dir, expected);
  checkLint(dir, [], [clean]);
  assert.deepEqual(effective(dir, sourcePaths[0]), baseline);

  if (typed) {
    cpSync(join(fixtures, "exception.mts"), mts);
    const exception = "src/service.test.ts " + debuggerRule + " error";
    checkLint(dir, expected.filter(row => row !== exception));

    cpSync(join(fixtures, "api.mjs"), join(dir, "api.mjs"));
    run(dir, process.execPath, ["api.mjs"]);
    cpSync(join(fixtures, "types.mts"), join(dir, "types.mts"));
    const customized = sourcePaths.flatMap(path => [
      ...(path.endsWith(".test.ts") ? [] : [`${path} ${debuggerRule} error`]),
      `${path} ${promiseRule} warning`, `${path} ${promiseRule} warning`,
    ]);
    for (const config of ["scoped.mts", "raw.mts"]) {
      cpSync(join(fixtures, config), mts);
      run(dir, process.execPath, ["node_modules/tsrs/bin/tsrs", "--noEmit"]);
      checkLint(dir, customized);
    }
  }
  console.log(`${pm} / Oxlint ${oxlintVersion}: ${preset} passed (factory and JSON)`);
}

mkdirSync(artifacts, { recursive: true });
run(root, "pnpm", ["pack", "--pack-destination", artifacts]);
// Compare the packaged JSON with a second build in the producer.
run(root, "pnpm", ["run", "build"]);
for (const preset of ["recommended", "syntax"]) testConsumer(preset);
rmSync(scratch, { recursive: true });
console.log("Verified tarball:", tarball);
