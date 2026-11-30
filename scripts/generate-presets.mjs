import { writeFileSync } from "node:fs";
import { aiRulesFor } from "../dist/catalog.js";
import { createConfig } from "../dist/index.js";

const ids = Object.keys(aiRulesFor("strict", true));
const reference = [
  "# Optional AI overlay", "",
  "| Preset | " + ids.map(id => `\`${id}\``).join(" | ") + " |",
  "| --- | " + ids.map(() => "---").join(" | ") + " |",
];
for (const preset of ["essential", "recommended", "strict", "syntax"]) {
  const file = new URL(`../dist/${preset}.json`, import.meta.url);
  writeFileSync(file, JSON.stringify(createConfig({ preset }), null, 2) + "\n");
  const rules = createConfig({ preset, ai: true }).rules;
  const settings = ids.map(id => rules[id] ?? "Excluded (requires types)");
  reference.push("| " + [preset, ...settings].join(" | ") + " |");
}
writeFileSync(new URL("../dist/ai-policy.md", import.meta.url), reference.join("\n") + "\n");
