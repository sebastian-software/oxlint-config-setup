import { copyFileSync, mkdirSync } from "node:fs";

const output = new URL("./.generated/", import.meta.url);
mkdirSync(output, { recursive: true });
for (const name of ["essential", "recommended", "strict", "syntax"]) {
  const file = name + ".json";
  copyFileSync(new URL("../dist/" + file, import.meta.url), new URL(file, output));
}
