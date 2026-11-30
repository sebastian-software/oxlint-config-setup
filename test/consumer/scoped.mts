import { createConfig } from "oxlint-config-setup";

export default createConfig({
  scopes: [{ id: "tests", files: ["**/*.test.{ts,tsx}"] }],
  customize({ root, scope }) {
    root.patchOptions("typescript/no-floating-promises", { ignoreVoid: false });
    root.severity("typescript/no-floating-promises", "warn");
    scope("tests").set("typescript/no-explicit-any", "off");
  },
  overrides: [{ files: ["**/*.tsx"], rules: { "typescript/no-explicit-any": "error" } }],
});
