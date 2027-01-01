import { copyFileSync, mkdirSync } from "node:fs";

const output = new URL("./.generated/", import.meta.url);
mkdirSync(output, { recursive: true });
for (const name of ["essential", "recommended", "strict", "syntax"]) {
  const file = name + ".json";
  copyFileSync(new URL("../dist/" + file, import.meta.url), new URL(file, output));
}

const publicDir = new URL("./public/", import.meta.url);
mkdirSync(publicDir, { recursive: true });
copyFileSync(
  new URL("../docs/research/2026-12-01-preset-comparison/matrix.html", import.meta.url),
  new URL("rule-matrix.html", publicDir),
);
