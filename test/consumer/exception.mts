import { createConfig } from "oxlint-config-setup";

export default createConfig({
  overrides: [
    { files: ["**/*.test.ts"], rules: { "typescript/no-explicit-any": "off" } },
  ],
});
