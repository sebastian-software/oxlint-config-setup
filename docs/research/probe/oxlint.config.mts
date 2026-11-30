import { defineConfig } from "oxlint";

export default defineConfig({
  categories: { correctness: "off" },
  plugins: ["typescript"],
  ignorePatterns: ["ignored.ts"],
  rules: {
    "eslint/no-debugger": "error",
    "typescript/no-floating-promises": "error",
  },
});
