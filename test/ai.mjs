import assert from "node:assert/strict";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { checkLint, run } from "./cli.mjs";

const assertion = "typescript(no-unsafe-type-assertion)";
const blanket = "unicorn(no-abusive-eslint-disable)";
const comment = "typescript(ban-ts-comment)";
const source = "src/ai";
const file = name => source + "/" + name;
const finding = (name, code, severity = "warning") => [file(name), code, severity].join(" ");
const baseline = ["negative.test.ts", "suppressions.ts"].map(name => finding(name, comment, "error"));
const casts = ["service.ts", "library.ts", "ui.test.ts", "adapter.ts"].map(name => finding(name, assertion));
const broadDisable = finding("suppressions.ts", blanket);

function configure(dir, options, extra = "") {
  writeFileSync(join(dir, "oxlint.config.mts"), `import { createConfig } from "oxlint-config-setup";
const config = createConfig(${JSON.stringify(options)});
export default { ...config, ${extra} };
`);
}

export function checkAi(dir, preset) {
  cpSync(new URL("./ai/", import.meta.url), join(dir, source), { recursive: true });
  const typed = preset === "recommended";
  const lint = (rows, files = [source]) => checkLint(dir, rows, files);
  const cli = (args, status = 0) => run(dir, process.execPath, ["node_modules/oxlint/bin/oxlint", ...args], status);

  configure(dir, { preset });
  lint(baseline);
  const warnings = typed ? [...casts, broadDisable] : [broadDisable];
  configure(dir, { preset, ai: true });
  lint([...baseline, ...warnings]);
  lint([], [file("repaired.ts"), file("bypasses.ts")]);
  configure(dir, { preset, ai: false });
  lint(baseline);

  if (!typed) return;
  cpSync(new URL("./ai-runtime.mjs", import.meta.url), join(dir, "ai-runtime.mjs"));
  run(dir, process.execPath, ["node_modules/tsrs/bin/tsrs", "--noEmit"]);
  run(dir, process.execPath, ["ai-runtime.mjs"]);
  const widened = join(dir, "src/widened-signature.ts");
  const repaired = readFileSync(join(dir, file("repaired.ts")), "utf8");
  writeFileSync(widened, repaired.replace("select(id: string)", "select(id: string | number)"));
  const unused = run(dir, process.execPath, ["node_modules/tsrs/bin/tsrs", "--noEmit", "--pretty", "false"], 2);
  assert.match(unused, /widened-signature\.ts.*TS2578/);
  rmSync(widened);

  configure(dir, { preset, scopes: [
    { id: "ui", use: "vitest", files: ["**/*.test.ts"], ai: true },
    { id: "service", files: ["**/suppressions.ts"], ai: true },
  ] });
  lint([...baseline, finding("ui.test.ts", assertion), broadDisable]);

  configure(dir, { ai: true, scopes: [{ id: "validated", files: ["**/adapter.ts"], ai: false }],
    overrides: [{ files: ["**/library.ts"], rules: { "typescript/no-unsafe-type-assertion": "off" } }],
  });
  lint([...baseline, finding("service.ts", assertion), finding("ui.test.ts", assertion), broadDisable]);

  cpSync(new URL("./consumer/ai-scope.mts", import.meta.url), join(dir, "oxlint.config.mts"));
  lint([...baseline, finding("service.ts", assertion, "error"), finding("ui.test.ts", assertion, "error"),
    finding("library.ts", assertion), broadDisable]);

  configure(dir, { ai: true });
  const service = file("service.ts");
  const [detail] = lint([finding("service.ts", assertion)], [service]);
  const { line, column } = detail.labels[0].span;
  for (const format of ["default", "agent"]) {
    const report = stripVTControlCharacters(cli(["-f", format, service]));
    assert.ok(report.includes(assertion) && report.includes(`${service}:${line}:${column}`) && report.includes("help:"), report);
  }
  cli(["--deny-warnings", "-f", "agent", service], 1);

  configure(dir, { preset }, 'rules: { ...config.rules, "typescript/ban-ts-comment": ["error", { minimumDescriptionLength: 10 }] }');
  const longer = lint([...baseline, finding("negative.test.ts", comment, "error")]);
  assert.deepEqual(longer.filter(d => d.filename === file("negative.test.ts")).map(d => d.labels[0].span.line).sort(), [5, 7]);

  if (process.env.AI_COMPARATOR) {
    const jsPlugins = [{ name: "anti-slop", specifier: process.env.AI_COMPARATOR }];
    configure(dir, { preset }, `jsPlugins: [...(config.jsPlugins ?? []), ...${JSON.stringify(jsPlugins)}], rules: { ...config.rules, "anti-slop/no-chained-type-assertions": "warn" }`);
    lint([...baseline, finding("ui.test.ts", "anti-slop(no-chained-type-assertions)")]);
  }

  if (process.env.MEASURE_AI === "1") {
    const samples = { baseline: [], overlay: [] };
    for (let pair = 0; pair <= 7; pair++) {
      for (const ai of pair % 2 === 0 ? [false, true] : [true, false]) {
        configure(dir, { preset, ai });
        const start = performance.now();
        lint(ai ? [...baseline, ...warnings] : baseline, ["--threads", "1", source]);
        if (pair > 0) samples[ai ? "overlay" : "baseline"].push(Math.round(performance.now() - start));
      }
    }
    console.log("AI trial wall time (ms):", JSON.stringify(samples));
  }
  const inventory = readFileSync(join(dir, "node_modules/oxlint-config-setup/dist/ai-policy.md"), "utf8");
  assert.ok(inventory.includes("| syntax | Excluded (requires types) | warn |"));
  console.log("AI trial passed: 2 baseline errors, 5 additional warnings, runtime repairs and counterexamples verified");
}
