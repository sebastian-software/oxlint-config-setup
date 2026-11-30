import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  overrides: [
    { files: ["**/*.test.ts"], rules: { "eslint/no-debugger": "off" } },
  ],
});
