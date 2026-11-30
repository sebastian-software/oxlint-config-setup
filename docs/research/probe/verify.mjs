import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const mode = process.argv[2];
assert.ok(["syntax", "go", "rust"].includes(mode));

function run(bin, args, expectedExit) {
  const result = spawnSync(bin, args, { encoding: "utf8", timeout: 60_000 });
  if (result.error) throw result.error;
  assert.equal(result.status, expectedExit, result.stdout + result.stderr);
  return result.stdout + result.stderr;
}

function check(label, args, files, expected) {
  const result = run("oxlint", [...args, "-f", "json", ...files], expected.length ? 1 : 0);
  const rows = JSON.parse(result).diagnostics.map(d => [d.filename, d.code, d.severity].join(" "));
  assert.deepEqual(rows.sort(), [...expected].sort(), label);
  console.log(mode, label, rows);
}

const examples = ["accepted.ts", "rejected.ts"];
const syntaxError = "rejected.ts eslint(no-debugger) error";
const promiseError = "rejected.ts typescript(no-floating-promises) error";
const assertionWarning = "rejected.ts typescript(no-unsafe-type-assertion) warning";
const overlay = ["--type-aware", "-c", "overlay.mts"];
check("syntax", [], examples, [syntaxError]);

if (mode === "syntax") {
  assert.match(run("oxlint", ["--type-aware", ...examples], 1), /Failed to find type-aware linter/);
} else {
  check("typed", ["--type-aware"], examples, [syntaxError, promiseError]);
  check("overlay", overlay, examples, [syntaxError, promiseError, assertionWarning]);
  check("corrected example", overlay, ["accepted.ts"], []);
  const output = run("oxlint", [...overlay, "-f", "agent", ...examples], 1);
  assert.match(output, /rejected\.ts:6:\d+: warning typescript\(no-unsafe-type-assertion\).*help:/);
  check("compiler diagnostics in linted files", ["--type-aware", "--type-check"], ["ignored.ts", "mismatch.ts"], [
    "mismatch.ts typescript(TS2322) error",
  ]);
  const compiler = run("tsc", ["--noEmit", "--pretty", "false"], 1);
  for (const name of ["ignored.ts", "mismatch.ts"]) {
    assert.ok(compiler.split("\n").some(line => line.startsWith(name + "(") && line.includes("TS2322")));
  }
}

if (mode === "go") {
  // A package export exists so a failed bare extends cannot be attributed to a missing package.
  const pkg = "node_modules/local-preset";
  mkdirSync(pkg);
  const save = (path, value) => writeFileSync(path, JSON.stringify(value));
  save(pkg + "/package.json", { name: "local-preset", exports: { "./typed": "./typed.json" } });
  save(pkg + "/typed.json", {
    categories: { correctness: "off" },
    plugins: ["typescript"],
    options: { typeAware: true },
    rules: { "typescript/no-floating-promises": "error" },
    overrides: [{ files: ["rejected.ts"], rules: { "eslint/no-debugger": "error" } }],
  });
  const config = ["-c", "consumer.json"];
  save("consumer.json", { extends: ["local-preset/typed"] });
  assert.match(run("oxlint", [...config, "rejected.ts"], 1), /Unsupported named config/);
  const relative = { extends: ["./node_modules/local-preset/typed.json"] };
  save("consumer.json", relative);
  check("relative JSON extends", config, examples, [syntaxError, promiseError]);
  save("consumer.json", { ...relative, rules: { "eslint/no-debugger": "off" } });
  check("root exception", config, examples, [syntaxError, promiseError]);
  save("consumer.json", { ...relative, overrides: [{ files: ["rejected.ts"], rules: { "eslint/no-debugger": "off" } }] });
  check("file exception", config, examples, [promiseError]);
  const inventory = JSON.parse(run("oxlint", ["--rules", "--format=json"], 0));
  console.log("CLI inventory", inventory.length, "entries,", inventory.filter(rule => rule.type_aware).length, "typed");
}
console.log(mode + " passed");
