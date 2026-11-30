import { writeFileSync } from "node:fs";
import { createConfig } from "../dist/index.js";

for (const preset of ["essential", "recommended", "strict", "syntax"]) {
  const file = new URL(`../dist/${preset}.json`, import.meta.url);
  writeFileSync(file, JSON.stringify(createConfig({ preset }), null, 2) + "\n");
}
