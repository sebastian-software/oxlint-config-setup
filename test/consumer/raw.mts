import { defineConfig } from "oxlint";
import { createConfig } from "oxlint-config-setup";

export default defineConfig({
  extends: [createConfig()],
  rules: { "typescript/no-floating-promises": ["warn", { ignoreVoid: false }] },
  overrides: [
    { files: ["**/*.test.{ts,tsx}"], rules: { "typescript/no-explicit-any": "off" } },
    { files: ["**/*.tsx"], rules: { "typescript/no-explicit-any": "error" } },
  ],
});
