import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../test/cli.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, "package.json")));
const artifacts = join(root, "artifacts");
const tarball = join(artifacts, manifest.name + "-" + manifest.version + ".tgz");
const checksum = () => createHash("sha256").update(readFileSync(tarball)).digest("hex");

mkdirSync(artifacts, { recursive: true });
run(root, process.execPath, ["scripts/sync-upstream.mjs"]);
run(root, "pnpm", ["pack", "--pack-destination", artifacts]);
const digest = checksum();
const modules = ["index", "catalog", "rule-editor", "rule-helpers", "upstream.generated"];
const entries = [
  "package.json", "README.md", "LICENSE", "dist/ai-policy.md",
  ...modules.flatMap(name => ["dist/" + name + ".js", "dist/" + name + ".d.ts"]),
  ...["essential", "recommended", "strict", "syntax"].map(name => "dist/" + name + ".json"),
];
assert.deepEqual(run(root, "tar", ["-tzf", tarball]).trim().split("\n").sort(), entries.map(name => "package/" + name).sort());
const packed = JSON.parse(run(root, "tar", ["-xOzf", tarball, "package/package.json"]));
assert.equal(packed.name, manifest.name);
assert.equal(packed.version, manifest.version);
assert.equal(packed.license, "MIT");
assert.equal(packed.dependencies, undefined);
for (const [manager, version] of [["pnpm", manifest.devDependencies.oxlint], ["npm", "1.96.0"]]) {
  execFileSync(process.execPath, ["test/packed.mjs", manager, version, tarball], { cwd: root, stdio: "inherit" });
  assert.equal(checksum(), digest);
}
console.log("SHA-256", digest, tarball);
