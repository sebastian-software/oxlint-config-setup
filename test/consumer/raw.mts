import { defineConfig } from "oxlint";
import { createConfig } from "oxlint-config-setup-v2";

export default defineConfig({
  extends: [createConfig()],
  rules: { "typescript/no-floating-promises": ["warn", { ignoreVoid: false }] },
  overrides: [
    { files: ["**/*.test.{ts,tsx}"], rules: { "eslint/no-debugger": "off" } },
    { files: ["**/*.tsx"], rules: { "eslint/no-debugger": "error" } },
  ],
});
