import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { checkLint, run } from "./cli.mjs";

const guide = readFileSync(new URL("../site/build/client/guide/setup.md", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const { name, version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const candidate = process.argv[2] && resolve(process.argv[2]);
const firstFile = "Check a TypeScript file";
const syntax = "Use syntax-only lint";

function snippet(heading, language, prefix = "") {
  const section = guide.split("\n## ").find(text => text.startsWith(heading + "\n"));
  assert.ok(section, `Missing setup guide section: ${heading}`);
  const matches = [...section.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)]
    .filter(([, lang, code]) => lang === language && code.startsWith(prefix));
  assert.equal(matches.length, 1, `Expected one ${language} example starting with "${prefix}" in "${heading}"`);
  return matches[0][2];
}

function command(heading, program) {
  return snippet(heading, "sh", program + " ").trim().split(/\s+/);
}

function install(dir, heading, manager) {
  mkdirSync(dir);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "setup-guide-consumer", private: true }));
  const [bin, ...args] = command(heading, manager);
  const packageIndex = args.indexOf(`${name}@${version}`);
  assert.notEqual(packageIndex, -1, `Expected ${name}@${version} in the ${manager} command`);
  if (heading === "Install from npm") assert.ok(readme.includes([bin, ...args].join(" ")), "README install command differs from the guide");
  if (candidate) args[packageIndex] = candidate;
  run(dir, bin, args);
  assert.equal(JSON.parse(readFileSync(join(dir, "node_modules", name, "package.json"), "utf8")).version, version);
}

function checkTyped(dir, manager) {
  install(dir, "Install from npm", manager);
  writeFileSync(join(dir, "oxlint.config.mts"), snippet("Configure Oxlint", "ts"));
  writeFileSync(join(dir, "tsconfig.json"), snippet(firstFile, "json"));
  const file = "example.ts";
  const source = snippet(firstFile, "ts");
  writeFileSync(join(dir, file), source);
  const [bin, ...args] = command(firstFile, manager === "npm" ? "npx" : "pnpm");
  assert.match(run(dir, bin, args, 1), /typescript\(no-floating-promises\)/);
  checkLint(dir, [file + " typescript(no-floating-promises) error"], [file]);
  writeFileSync(join(dir, file), source.replace("  writeDraft();", "  return writeDraft();"));
  run(dir, bin, args);
  checkLint(dir, [], [file]);

  writeFileSync(join(dir, "oxlint.config.mts"), snippet("Edit rules after creation", "ts"));
  const explicitAny = "export type Boundary = any;\n";
  writeFileSync(join(dir, file), explicitAny);
  writeFileSync(join(dir, "example.test.ts"), explicitAny + "Promise.resolve();\n");
  checkLint(dir, [file + " typescript(no-explicit-any) error", "example.test.ts typescript(no-floating-promises) error"],
    [file, "example.test.ts"]);

  writeFileSync(join(dir, "oxlint.config.mts"), snippet("Customize a preset", "ts"));
  writeFileSync(join(dir, file), "export const length = (s: string | null) => s!.length;\nvoid Promise.resolve();\n");
  checkLint(dir, [file + " typescript(no-non-null-assertion) error", file + " typescript(no-floating-promises) warning"], [file]);

  writeFileSync(join(dir, "oxlint.config.mts"), snippet("Try the AI overlay", "ts"));
  writeFileSync(join(dir, file), "export const name = (input: unknown) => input as string;\n");
  checkLint(dir, [file + " typescript(no-unsafe-type-assertion) warning"], [file]);
}

function checkSyntax(dir, manager) {
  install(dir, syntax, manager);
  assert.ok(!existsSync(join(dir, "node_modules/tsrs")), "Syntax-only installation must work without tsrs");
  writeFileSync(join(dir, ".oxlintrc.json"), snippet(syntax, "json"));
  writeFileSync(join(dir, "example.ts"), "export type Boundary = any;\nPromise.resolve();\n");
  checkLint(dir, ["example.ts typescript(no-explicit-any) error"], ["example.ts"]);
  writeFileSync(join(dir, "example.ts"), "export type Boundary = unknown;\nPromise.resolve();\n");
  checkLint(dir, [], ["example.ts"]);
}

const scratch = mkdtempSync(join(tmpdir(), "oxlint-setup-guide-"));
try {
  for (const manager of ["npm", "pnpm"]) {
    checkTyped(join(scratch, manager + "-typed"), manager);
    checkSyntax(join(scratch, manager + "-syntax"), manager);
    console.log(`Setup guide passed with ${manager} and ${name}@${version}: typed finding and repair, file exception, strict rule settings, AI warning, syntax-only JSON`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
