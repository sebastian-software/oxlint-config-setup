import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (!process.argv[2]) throw new Error("Pass the directory containing the reference XO installation.");
const install = resolve(process.argv[2]);
const requireFromReference = createRequire(join(install, "package.json"));
const { default: Xo } = await import(pathToFileURL(requireFromReference.resolve("xo")));
const html = await readFile(new URL("./matrix.html", import.meta.url), "utf8");
const { files, rows, values, presets } = JSON.parse(html.match(/<script type="application\/json" id="data">(.+?)<\/script>/s)[1]);
const column = presets.indexOf("XO default");
assert.ok(column >= 0);
const aliases = { "@typescript-eslint": "typescript", "import-x": "import", n: "node", "package-json": "eslint-package-json" };
function ruleId(id) {
  const slash = id.indexOf("/");
  if (slash < 0) return "eslint/" + id;
  return (aliases[id.slice(0, slash)] ?? id.slice(0, slash)) + id.slice(slash);
}
const fixture = await mkdtemp(join(install, "xo-sample-"));
try {
  for (const file of files) {
    await mkdir(dirname(join(fixture, file)), { recursive: true });
    await writeFile(join(fixture, file), file === "package.json" ? '{"name":"xo-sample","type":"module","private":true}' : "");
  }
  await writeFile(join(fixture, "tsconfig.json"), JSON.stringify({
    compilerOptions: { strict: true, jsx: "react-jsx" }, include: ["src", "e2e"],
  }));
  for (const [index, file] of files.entries()) {
    const config = await new Xo({ cwd: fixture }).calculateConfigForFile(join(fixture, file));
    const actual = {};
    for (const [id, [level, ...options]] of Object.entries(config?.rules ?? {})) {
      actual[ruleId(id)] = [["off", "warn", "error"][level], ...(level ? options : [])];
    }
    const expected = {};
    for (const [id, baseline, overrides] of rows) {
      const setting = values[overrides[index]?.[column] ?? baseline[column]];
      if (setting === null) continue;
      const split = setting.indexOf(" ");
      expected[id] = split < 0 ? [setting] : [setting.slice(0, split), ...JSON.parse(setting.slice(split + 1))];
    }
    // Config objects use JSON serialization in both the CLI and the matrix.
    assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, file);
  }
  console.log("Verified the XO default settings for all " + files.length + " sample files.");
} finally {
  await rm(fixture, { recursive: true, force: true });
}
