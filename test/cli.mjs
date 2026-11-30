import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { delimiter, join } from "node:path";

export function run(cwd, command, args, expectedExit = 0) {
  // A consumer must resolve its own tools even when pnpm test inherited a producer .bin path.
  const path = process.env.PATH.split(delimiter).filter(entry => !entry.endsWith(join("node_modules", ".bin")));
  const result = spawnSync(command, args, {
    cwd, encoding: "utf8", timeout: 120_000,
    env: { ...process.env, PATH: [join(cwd, "node_modules/.bin"), ...path].join(delimiter), NODE_PATH: "" },
  });
  if (result.error) throw result.error;
  assert.equal(result.status, expectedExit, [command, ...args, result.stderr, result.stdout].join(" "));
  return result.stdout;
}

export function checkLint(dir, expected, files) {
  const output = run(dir, process.execPath, ["node_modules/oxlint/bin/oxlint", "-f", "json", ...files],
    expected.some(row => row.endsWith(" error")) ? 1 : 0);
  const { diagnostics } = JSON.parse(output);
  const rows = diagnostics.map(d => `${d.filename} ${d.code} ${d.severity}`);
  assert.deepEqual(rows.sort(), [...expected].sort());
  return diagnostics;
}

export function effective(dir, path) {
  return JSON.parse(run(dir, process.execPath, ["node_modules/oxlint/bin/oxlint", "--print-config", path]));
}
