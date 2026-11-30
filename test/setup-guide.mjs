import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkLint, run } from "./cli.mjs";

const guide = readFileSync(new URL("../site/build/client/guide/setup.md", import.meta.url), "utf8");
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

// The release-candidate job runs this example against the packed implementation.
assert.equal(snippet("Edit rules after creation", "ts"), readFileSync(new URL("./consumer/exception.mts", import.meta.url), "utf8"));

function install(dir, heading, manager) {
  mkdirSync(dir);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "setup-guide-consumer", private: true }));
  const [bin, ...args] = command(heading, manager);
  run(dir, bin, args);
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

  writeFileSync(join(dir, "oxlint.config.mts"), snippet("Customize a preset", "ts"));
  const explicitAny = "export type Boundary = any;\n";
  writeFileSync(join(dir, file), explicitAny + "export const length = (s: string | null) => s!.length;\n");
  writeFileSync(join(dir, "example.test.ts"), explicitAny);
  checkLint(dir, [file + " typescript(no-explicit-any) error", file + " typescript(no-non-null-assertion) error"],
    [file, "example.test.ts"]);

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
    console.log(`Setup guide passed with ${manager}: typed finding and repair, strict override, AI warning, syntax-only JSON`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
