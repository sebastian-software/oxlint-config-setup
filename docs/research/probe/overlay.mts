import { defineConfig } from "oxlint";
import baseline from "./oxlint.config.mts";

export default defineConfig({
  extends: [baseline],
  rules: { "typescript/no-unsafe-type-assertion": "warn" },
});
