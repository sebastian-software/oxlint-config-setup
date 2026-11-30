// Optional macOS measurements on the already-built, installed reference workspace.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";

export function measureWorkspace(dir) {
  assert.equal(process.platform, "darwin", "Reference measurements use macOS /usr/bin/time -l");
  const preset = "recommended";
  writeFileSync(join(dir, "measure.mts"), `import { createConfig } from "oxlint-config-setup-v2"; export default createConfig();`);
  writeFileSync(join(dir, "measure.json"), JSON.stringify({
    extends: [`./node_modules/oxlint-config-setup-v2/dist/${preset}.json`],
  }));
  for (const entry of ["startup", "measure.mts", "measure.json"]) {
    const startup = entry === "startup";
    const args = startup ? ["--version"] : [
      "--threads", "1", "-f", "json", "-c", entry, "packages/app/src", "packages/contracts/src",
    ];
    const samples = [];
    for (let i = 0; i < 6; i++) {
      const start = performance.now();
      const result = spawnSync("/usr/bin/time", ["-l", process.execPath, "node_modules/oxlint/bin/oxlint", ...args],
        { cwd: dir, encoding: "utf8", timeout: 60_000 });
      const ms = performance.now() - start;
      if (result.error) throw result.error;
      assert.equal(result.status, startup ? 0 : 1, result.stderr);
      if (!startup) assert.equal(JSON.parse(result.stdout).diagnostics.length, 11);
      const bytes = Number(/(\d+)\s+maximum resident set size/.exec(result.stderr)[1]);
      samples.push({ ms: Math.round(ms), mib: Math.round(bytes / 2 ** 20) });
    }
    const repeats = samples.slice(1);
    const median = key => repeats.map(s => s[key]).sort((a, b) => a - b)[2];
    console.log(`BENCH ${entry}: first ${samples[0].ms} ms, repeat median ${median("ms")} ms, median peak ${median("mib")} MiB`);
  }
}
