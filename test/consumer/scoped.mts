import { createConfig } from "oxlint-config-setup-v2";

export default createConfig({
  scopes: [{ id: "tests", files: ["**/*.test.{ts,tsx}"] }],
  customize({ root, scope }) {
    root.patchOptions("typescript/no-floating-promises", { ignoreVoid: false });
    root.severity("typescript/no-floating-promises", "warn");
    scope("tests").set("eslint/no-debugger", "off");
  },
  overrides: [{ files: ["**/*.tsx"], rules: { "eslint/no-debugger": "error" } }],
});
