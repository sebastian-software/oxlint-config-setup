import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkLint, effective, run } from "./cli.mjs";
import { checkParity } from "./parity.mjs";
import { checkReact } from "./react.mjs";
import { checkAi } from "./ai.mjs";
import { checkReferences } from "./references.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const fixtures = join(root, "test/consumer");
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const pm = process.argv[2] ?? "pnpm";
const oxlintVersion = process.argv[3] ?? manifest.devDependencies.oxlint;
assert.ok(["pnpm", "npm"].includes(pm), "Expected pnpm or npm");
const artifacts = join(root, "artifacts");
const tarball = process.argv[4] ? resolve(process.argv[4]) : join(artifacts, `${manifest.name}-${manifest.version}.tgz`);
const scratch = mkdtempSync(join(tmpdir(), "oxlint-packed-"));
const sourcePaths = ["src/service.ts", "src/service.test.ts", "src/view.test.tsx"];
const clean = "src/repaired.ts";
const anyRule = "typescript(no-explicit-any)";
const promiseRule = "typescript(no-floating-promises)";

function install(dir) {
  run(dir, pm, ["install", "--ignore-scripts", ...(pm === "npm" ? ["--no-audit", "--no-fund"] : [])]);
}

async function testConsumer(preset) {
  const typed = preset === "recommended";
  const dir = join(scratch, preset);
  mkdirSync(join(dir, "src"), { recursive: true });
  const deps = { [manifest.name]: "file:" + tarball, oxlint: oxlintVersion };
  if (typed) deps.tsrs = manifest.devDependencies.tsrs;
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "packed-consumer", private: true, type: "module", devDependencies: deps }));
  install(dir);
  assert.equal(existsSync(join(dir, "node_modules/tsrs")), typed);
  assert.equal(existsSync(join(dir, "node_modules/oxlint-tsgolint")), false);
  for (const file of sourcePaths) {
    writeFileSync(join(dir, file), "declare function save(): Promise<void>;\nexport type Boundary = any;\nsave();\nvoid save();\n");
  }
  writeFileSync(join(dir, clean), "declare function save(): Promise<void>;\nexport async function persist() { await save(); }\n");
  if (typed) {
    writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({
      compilerOptions: { strict: true, module: "NodeNext", target: "ES2022", noEmit: true },
      include: ["src/**/*", "*.mts"],
    }));
  }
  const expected = sourcePaths.flatMap(path => [
    `${path} ${anyRule} error`, ...(typed ? [`${path} ${promiseRule} error`] : []),
  ]);
  const json = join(dir, ".oxlintrc.json");
  const mts = join(dir, "oxlint.config.mts");
  const relative = `node_modules/${manifest.name}/dist/${preset}.json`;
  assert.deepEqual(readFileSync(join(dir, relative)), readFileSync(join(root, "dist", preset + ".json")));
  writeFileSync(json, JSON.stringify({ extends: ["./" + relative] }));
  checkLint(dir, expected, [...sourcePaths, clean]);
  const baseline = effective(dir, sourcePaths[0]);
  assert.equal(baseline.options.typeAware, typed);
  rmSync(json);
  const options = typed ? "" : '{ preset: "syntax" }';
  writeFileSync(mts, `import { createConfig } from "${manifest.name}";\nexport default createConfig(${options});\n`);
  checkLint(dir, expected, [...sourcePaths, clean]);
  checkLint(dir, [], [clean]);
  assert.deepEqual(effective(dir, sourcePaths[0]), baseline);

  if (!typed) {
    writeFileSync(mts, `import { createConfig } from "${manifest.name}";\nexport default createConfig();\n`);
    const missing = run(dir, process.execPath, ["node_modules/oxlint/bin/oxlint", clean], 1);
    assert.match(missing, /Failed to find type-aware linter/);
  } else {
    cpSync(join(fixtures, "exception.mts"), mts);
    checkLint(dir, expected.filter(row => !row.includes(".test.") || !row.endsWith(anyRule + " error")), [...sourcePaths, clean]);

    cpSync(join(fixtures, "api.mjs"), join(dir, "api.mjs"));
    run(dir, process.execPath, ["api.mjs"]);
    cpSync(join(fixtures, "types.mts"), join(dir, "types.mts"));
    const customized = sourcePaths.flatMap(path => [
      ...(path.endsWith(".test.ts") ? [] : [`${path} ${anyRule} error`]),
      `${path} ${promiseRule} warning`, `${path} ${promiseRule} warning`,
    ]);
    for (const config of ["helpers.mts", "scoped.mts", "raw.mts"]) {
      cpSync(join(fixtures, config), mts);
      run(dir, process.execPath, ["node_modules/tsrs/bin/tsrs", "--noEmit"]);
      checkLint(dir, customized, [...sourcePaths, clean]);
    }
  }
  checkAi(dir, preset);
  if (typed) await checkParity(dir);
  else await checkReact(dir);
  console.log(`${pm} / Oxlint ${oxlintVersion}: ${preset} passed (factory and JSON)`);
}

mkdirSync(artifacts, { recursive: true });
if (!process.argv[4]) run(root, "pnpm", ["pack", "--pack-destination", artifacts]);
// Compare the packaged JSON with a second build in the producer.
run(root, "pnpm", ["run", "build"]);
for (const preset of ["recommended", "syntax"]) await testConsumer(preset);
const workspace = join(scratch, "workspace");
cpSync(join(root, "test/references"), workspace, { recursive: true });
const workspaceManifest = JSON.parse(readFileSync(join(workspace, "package.json"), "utf8"));
workspaceManifest.devDependencies = {
  [manifest.name]: "file:" + tarball, oxlint: oxlintVersion, tsrs: manifest.devDependencies.tsrs,
};
writeFileSync(join(workspace, "package.json"), JSON.stringify(workspaceManifest));
install(workspace);
checkReferences(workspace);
rmSync(scratch, { recursive: true });
console.log("Verified tarball:", tarball);
