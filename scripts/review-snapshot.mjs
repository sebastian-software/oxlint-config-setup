import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

export function reviewSnapshot(path, contents, write = false) {
  if (write) {
    writeFileSync(path, contents);
    return;
  }
  if (readFileSync(path, "utf8") === contents) return;
  const diff = spawnSync("git", ["diff", "--no-index", "--no-ext-diff", "--", path, "-"], {
    input: contents, stdio: ["pipe", "inherit", "inherit"],
  });
  if (diff.error) throw diff.error;
  console.error(`Review changes to ${path} and run pnpm run sync:presets to accept them.`);
  process.exitCode = 1;
}
