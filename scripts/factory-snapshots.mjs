import { createConfig } from "../dist/index.js";
import { reviewSnapshot } from "./review-snapshot.mjs";

const write = process.argv.includes("--write");
const presets = {};
for (const preset of ["syntax", "essential", "recommended", "strict"]) {
  presets[preset] = createConfig({ preset });
  presets[preset + "+ai"] = createConfig({ preset, ai: true });
}

const scopes = [
  { id: "ui", use: "react", files: ["src/**/*.{js,jsx,ts,tsx}"] },
  { id: "node", use: "node", files: ["server/**/*.ts"] },
  { id: "unit", use: "vitest", files: ["**/*.test.ts"], ai: true },
  { id: "jest", use: "jest", files: ["**/*.spec.ts"] },
];
const domains = createConfig({ preset: "syntax", scopes }).overrides;
// Rule map order is immaterial. File patterns, option arrays and overrides retain their order.
const contents = JSON.stringify({ presets, domains }, (key, value) =>
  key === "rules" ? Object.fromEntries(Object.keys(value).sort().map(id => [id, value[id]])) : value, 2);
reviewSnapshot("test/snapshots/factory.json", contents + "\n", write);
